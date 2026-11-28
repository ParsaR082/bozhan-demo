"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  MapPin,
  Plus,
  Truck,
  CreditCard,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/components/providers/StoreProviders";
import { formatCountdown, formatPriceToman, toPersianDigits } from "@/lib/format";
import type { Address, OrderDetail, Payment, PaymentProvider } from "@/types/api";

interface ProvidersResponse {
  providers: PaymentProvider[];
  card_to_card_info: {
    card_number: string;
    holder_name: string;
    bank_name: string;
    shaba: string;
    instructions: string;
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, authLoading, cart, remainingSeconds, refreshCart, toast } = useStore();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    title: "منزل",
    recipient_name: "",
    recipient_phone: "",
    province: "آذربایجان غربی",
    city: "مهاباد",
    full_address: "",
    postal_code: "",
    is_default: true,
  });

  const [providersData, setProvidersData] = useState<ProvidersResponse | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>("CARD_TO_CARD");
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Post-order state (for Card-to-Card receipt upload right in Checkout)
  const [createdOrder, setCreatedOrder] = useState<OrderDetail | null>(null);
  const [createdPayment, setCreatedPayment] = useState<Payment | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [payerNote, setPayerNote] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  useEffect(() => {
    apiFetch<ProvidersResponse>("/payments/providers/", { cache: "no-store" })
      .then((res) => {
        setProvidersData(res);
        const firstAvail = res.providers.find((p) => p.is_available_for_checkout);
        if (firstAvail) setSelectedMethod(firstAvail.provider);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch<Address[]>("/auth/addresses/", { auth: true, cache: "no-store" })
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) setSelectedAddressId(def.id);
        else setShowNewAddress(true);
      })
      .catch(() => {});
  }, [user]);

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    try {
      const saved = await apiFetch<Address>("/auth/addresses/", {
        method: "POST",
        auth: true,
        body: JSON.stringify(newAddr),
      });
      setAddresses((prev) => [saved, ...prev]);
      setSelectedAddressId(saved.id);
      setShowNewAddress(false);
      toast("آدرس جدید ذخیره شد.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ذخیره آدرس", "error");
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAddressId) {
      toast("لطفاً ابتدا یک آدرس پستی انتخاب یا ثبت کنید.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: OrderDetail; payment: Payment }>("/orders/checkout/", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          address_id: selectedAddressId,
          payment_method: selectedMethod,
          customer_note: customerNote,
        }),
      });
      setCreatedOrder(res.order);
      setCreatedPayment(res.payment);
      await refreshCart();
      toast(`سفارش ${res.order.order_number} با موفقیت ثبت شد.`, "success");

      if (res.payment.method !== "CARD_TO_CARD") {
        const initRes = await apiFetch<{ success: boolean; redirect_url?: string; message?: string }>(
          `/payments/${res.payment.id}/initiate/`,
          { method: "POST", auth: true }
        );
        if (initRes.success && initRes.redirect_url) {
          window.location.href = initRes.redirect_url;
        } else {
          toast(initRes.message || "خطا در اتصال به درگاه پرداخت", "error");
        }
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ثبت سفارش", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUploadReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (!createdPayment || !receiptFile) {
      toast("لطفاً تصویر رسید واریز را انتخاب کنید.", "error");
      return;
    }
    setUploadingReceipt(true);
    try {
      const fd = new FormData();
      fd.append("receipt_image", receiptFile);
      fd.append("tracking_code", trackingCode);
      fd.append("payer_note", payerNote);
      await apiFetch(`/payments/${createdPayment.id}/receipt/`, {
        method: "POST",
        auth: true,
        body: fd,
      });
      toast("رسید شما ثبت شد و در انتظار بررسی همکاران ما قرار گرفت.", "success");
      router.push(`/account/orders/${encodeURIComponent(createdOrder!.order_number)}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در آپلود رسید", "error");
    } finally {
      setUploadingReceipt(false);
    }
  }

  if (authLoading) {
    return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-[#57534E]">در حال بررسی حساب کاربری...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-[#E5DDD0] p-8 space-y-4">
          <h1 className="text-xl font-extrabold text-[#1C1917]">ورود به حساب برای تکمیل سفارش</h1>
          <p className="text-sm text-[#57534E]">
            برای ثبت آدرس پستی، پیگیری سفارش و حفظ رزرو سبد خرید، لطفاً وارد حساب کاربری خود شوید یا ثبت‌نام کنید.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login?next=/checkout"
              className="btn-press rounded-xl bg-[#1F3A2E] text-white px-6 py-3 text-sm font-bold"
            >
              ورود به حساب
            </Link>
            <Link
              href="/register?next=/checkout"
              className="btn-press rounded-xl border border-[#E5DDD0] px-6 py-3 text-sm font-bold text-[#1C1917]"
            >
              ثبت‌نام سریع
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Order Created -> Card-to-Card Receipt Submission Screen
  if (createdOrder && createdPayment) {
    const c2c = providersData?.card_to_card_info;
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
        <div className="bg-white rounded-3xl border border-[#E5DDD0] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3 text-[#1E6B4B]">
            <CheckCircle2 className="w-7 h-7 shrink-0" />
            <div>
              <h1 className="text-xl font-extrabold text-[#1C1917]">
                سفارش شما ثبت شد ({createdOrder.order_number})
              </h1>
              <p className="text-xs text-[#57534E] mt-0.5">
                وضعیت فعلی: {createdOrder.status_display}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F2ECE1] p-5 space-y-2.5 text-sm">
            <p className="font-bold text-[#1F3A2E]">اطلاعات واریز کارت‌به‌کارت:</p>
            <div className="flex justify-between">
              <span className="text-[#57534E]">مبلغ دقیق قابل واریز:</span>
              <span className="font-extrabold text-[#1F3A2E] tabular-nums">
                {formatPriceToman(createdPayment.amount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#57534E]">شماره کارت:</span>
              <span className="font-mono font-bold text-[#1C1917]" dir="ltr">
                {c2c?.card_number}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#57534E]">به نام:</span>
              <span className="font-bold">{c2c?.holder_name}</span>
            </div>
            {c2c?.bank_name && (
              <div className="flex justify-between">
                <span className="text-[#57534E]">بانک:</span>
                <span>{c2c.bank_name}</span>
              </div>
            )}
            <p className="text-xs text-[#57534E] pt-2 border-t border-[#E5DDD0]">
              {c2c?.instructions}
            </p>
          </div>

          <div className="rounded-xl bg-[#FBF3E4] border border-[#EFE0C2] p-3.5 text-xs text-[#8A5A12]">
            توجه: هزینه ارسال پست پیشتاز در مبلغ بالا لحاظ نشده و به‌صورت پس‌کرایه هنگام تحویل پرداخت می‌شود.
          </div>

          <form onSubmit={handleUploadReceipt} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                تصویر رسید واریز (JPG / PNG / WebP — حداکثر ۵ مگابایت) *
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                شماره پیگیری / ارجاع بانکی (اختیاری)
              </label>
              <input
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="مثلاً 1234567890"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                توضیحات تکمیلی (اختیاری)
              </label>
              <input
                type="text"
                value={payerNote}
                onChange={(e) => setPayerNote(e.target.value)}
                placeholder="نام واریزکننده یا زمان واریز"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={uploadingReceipt}
                className="btn-press flex-1 py-3.5 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                {uploadingReceipt ? "در حال ارسال رسید..." : "ثبت و ارسال رسید برای بررسی"}
              </button>
              <Link
                href={`/account/orders/${encodeURIComponent(createdOrder.order_number)}`}
                className="py-3.5 px-5 rounded-xl border border-[#E5DDD0] text-sm font-semibold text-[#57534E]"
              >
                ارسال بعدی در حساب کاربری
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  if (!items.length) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-[#E5DDD0] p-8 space-y-3">
          <h1 className="text-xl font-extrabold">سبد خرید شما خالی است</h1>
          <p className="text-sm text-[#57534E]">
            برای ثبت سفارش ابتدا محصولات موردنظر را به سبد خرید اضافه کنید.
          </p>
          <Link
            href="/shop"
            className="btn-press inline-flex rounded-xl bg-[#1F3A2E] text-white px-6 py-3 text-sm font-bold"
          >
            بازگشت به فروشگاه
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1C1917]">تکمیل و ثبت سفارش</h1>
        {remainingSeconds > 0 && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FBF3E4] border border-[#EFE0C2] text-sm font-bold text-[#8A5A12] tabular-nums">
            <Clock className="w-4 h-4" />
            مهلت رزرو سبد: {formatCountdown(remainingSeconds)}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Address Selection */}
          <section className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#1F3A2E]" />
                ۱. انتخاب آدرس تحویل
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddress((s) => !s)}
                className="text-xs font-bold text-[#1F3A2E] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                آدرس جدید
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                      selectedAddressId === addr.id
                        ? "border-[#1F3A2E] bg-[#E8F0EC]/40"
                        : "border-[#E5DDD0] bg-[#FAF7F2]/50"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="accent-[#1F3A2E]"
                      />
                      <span className="font-bold text-sm">{addr.title}</span>
                      <span className="text-xs text-[#57534E]">({addr.city})</span>
                    </div>
                    <p className="text-xs text-[#1C1917]">{addr.recipient_name} — {toPersianDigits(addr.recipient_phone)}</p>
                    <p className="text-xs text-[#57534E] mt-1 leading-relaxed">{addr.province}، {addr.city}، {addr.full_address}</p>
                    <p className="text-xs text-[#57534E] mt-0.5 tabular-nums">کد پستی: {toPersianDigits(addr.postal_code)}</p>
                  </label>
                ))}
              </div>
            )}

            {showNewAddress && (
              <form onSubmit={handleSaveAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#F2ECE1]">
                <input
                  required
                  placeholder="عنوان آدرس (مثلاً منزل)"
                  value={newAddr.title}
                  onChange={(e) => setNewAddr({ ...newAddr, title: e.target.value })}
                  className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <input
                  required
                  placeholder="نام و نام خانوادگی گیرنده"
                  value={newAddr.recipient_name}
                  onChange={(e) => setNewAddr({ ...newAddr, recipient_name: e.target.value })}
                  className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <input
                  required
                  type="tel"
                  placeholder="موبایل گیرنده (09...)"
                  value={newAddr.recipient_phone}
                  onChange={(e) => setNewAddr({ ...newAddr, recipient_phone: e.target.value })}
                  className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <input
                  required
                  placeholder="کد پستی ۱۰ رقمی"
                  value={newAddr.postal_code}
                  onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })}
                  className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <input
                  required
                  placeholder="استان"
                  value={newAddr.province}
                  onChange={(e) => setNewAddr({ ...newAddr, province: e.target.value })}
                  className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <input
                  required
                  placeholder="شهر"
                  value={newAddr.city}
                  onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                  className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="آدرس کامل پستی (خیابان، کوچه، پلاک، واحد)"
                  value={newAddr.full_address}
                  onChange={(e) => setNewAddr({ ...newAddr, full_address: e.target.value })}
                  className="sm:col-span-2 p-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 btn-press py-3 rounded-xl bg-[#1F3A2E] text-white text-sm font-bold cursor-pointer"
                >
                  ذخیره و انتخاب این آدرس
                </button>
              </form>
            )}
          </section>

          {/* 2. Shipping Method (Post Pishtaz COD) */}
          <section className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-3">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#1F3A2E]" />
              ۲. روش ارسال
            </h2>
            <div className="rounded-xl bg-[#F2ECE1] border border-[#E5DDD0] p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#1F3A2E]">پست پیشتاز (داخل شهر مهاباد و سراسر کشور)</span>
                <span className="text-xs font-bold bg-[#FBF3E4] text-[#8A5A12] px-2.5 py-1 rounded-lg">
                  پس‌کرایه
                </span>
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                هزینه ارسال پست پیشتاز هنگام تحویل سفارش به مأمور پست پرداخت می‌شود و هیچ مبلغی بابت ارسال به پرداخت آنلاین اضافه نمی‌گردد.
              </p>
            </div>
          </section>

          {/* 3. Payment Method (4 Required Options from Backend) */}
          <section className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-4">
            <h2 className="font-bold text-base flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#1F3A2E]" />
              ۳. انتخاب روش پرداخت
            </h2>
            <div className="space-y-2.5">
              {(providersData?.providers || []).map((p) => {
                const selectable = p.is_available_for_checkout;
                return (
                  <label
                    key={p.id}
                    className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                      !selectable
                        ? "opacity-65 bg-[#FAF7F2] border-[#E5DDD0] cursor-not-allowed"
                        : selectedMethod === p.provider
                        ? "border-[#1F3A2E] bg-[#E8F0EC]/45 cursor-pointer"
                        : "border-[#E5DDD0] bg-white cursor-pointer"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      disabled={!selectable}
                      checked={selectedMethod === p.provider}
                      onChange={() => setSelectedMethod(p.provider)}
                      className="mt-1 accent-[#1F3A2E]"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#1C1917]">{p.display_name}</span>
                        {!selectable && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8A5A12] bg-[#FBF3E4] px-2.5 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3" />
                            {p.approval_status_display}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#57534E] mt-1">{p.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#57534E] mb-1.5">
                یادداشت سفارش (اختیاری)
              </label>
              <textarea
                rows={2}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="توضیح یا هماهنگی خاص برای بسته‌بندی و ارسال..."
                className="w-full p-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
              />
            </div>
          </section>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-4">
          <form onSubmit={handlePlaceOrder} className="bg-white rounded-2xl border border-[#E5DDD0] p-6 space-y-4 sticky top-28">
            <h2 className="font-bold text-base text-[#1C1917]">خلاصه سفارش</h2>
            <ul className="divide-y divide-[#F2ECE1] text-sm max-h-64 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id} className="py-2.5 flex justify-between gap-2">
                  <span className="text-[#1C1917]">
                    {item.product_name} ({item.variant_title}) × {toPersianDigits(item.quantity)}
                  </span>
                  <span className="font-semibold tabular-nums shrink-0">
                    {formatPriceToman(item.line_total)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-[#E5DDD0] pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#57534E]">جمع کالاها:</span>
                <span className="font-bold tabular-nums">{formatPriceToman(cart?.subtotal_amount || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">هزینه ارسال پست پیشتاز:</span>
                <span className="font-bold text-[#8A5A12]">پس‌کرایه (۰ تومان آنلاین)</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#F2ECE1]">
                <span className="font-bold">مبلغ نهایی قابل پرداخت:</span>
                <span className="text-xl font-extrabold text-[#1F3A2E] tabular-nums">
                  {formatPriceToman(cart?.subtotal_amount || 0)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedAddressId}
              className="btn-press w-full py-3.5 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm hover:bg-[#172C23] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "در حال ثبت سفارش..." : "ثبت نهایی سفارش"}
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
