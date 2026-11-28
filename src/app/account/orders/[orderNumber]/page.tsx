"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Truck, Upload, CheckCircle2, Clock, AlertCircle, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/components/providers/StoreProviders";
import { formatJalaliDate, formatPriceToman, resolveMediaUrl, toPersianDigits } from "@/lib/format";
import type { OrderDetail } from "@/types/api";

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = decodeURIComponent(params.orderNumber || "");
  const { bootstrap, toast } = useStore();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [uploading, setUploading] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const data = await apiFetch<OrderDetail>(`/orders/${encodeURIComponent(orderNumber)}/`, {
        auth: true,
        cache: "no-store",
      });
      setOrder(data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleReceiptSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payment = order?.latest_payment;
    if (!payment || !receiptFile) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("receipt_image", receiptFile);
      fd.append("tracking_code", trackingCode);
      await apiFetch(`/payments/${payment.id}/receipt/`, {
        method: "POST",
        auth: true,
        body: fd,
      });
      toast("رسید واریز با موفقیت ثبت شد.", "success");
      setReceiptFile(null);
      setTrackingCode("");
      await loadOrder();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ارسال رسید", "error");
    } finally {
      setUploading(false);
    }
  }

  if (loading) return <div className="py-16 text-center text-sm text-[#57534E]">در حال بارگذاری جزئیات سفارش...</div>;
  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="font-bold">سفارش موردنظر یافت نشد یا دسترسی ندارید.</p>
        <Link href="/account" className="text-sm font-bold text-[#1F3A2E] underline">
          بازگشت به حساب کاربری
        </Link>
      </div>
    );
  }

  const latestPayment = order.latest_payment;
  const canUploadReceipt =
    latestPayment &&
    latestPayment.method === "CARD_TO_CARD" &&
    (latestPayment.status === "AWAITING_RECEIPT" || latestPayment.status === "REJECTED");

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
      <Link href="/account" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F3A2E]">
        <ArrowRight className="w-4 h-4" />
        بازگشت به سفارش‌های من
      </Link>

      <div className="bg-white rounded-3xl border border-[#E5DDD0] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F2ECE1]">
          <div>
            <h1 className="text-xl font-extrabold font-mono text-[#1F3A2E]">{order.order_number}</h1>
            <p className="text-xs text-[#57534E] mt-0.5">تاریخ ثبت: {formatJalaliDate(order.created_at)}</p>
          </div>
          <span className="px-4 py-1.5 rounded-full bg-[#E8F0EC] text-[#1F3A2E] text-xs font-bold">
            {order.status_display}
          </span>
        </div>

        {/* Shipping & Tracking */}
        <div className="rounded-2xl bg-[#F2ECE1] p-4 space-y-1.5 text-sm">
          <p className="font-bold text-[#1F3A2E] flex items-center gap-2">
            <Truck className="w-4 h-4" />
            {order.shipping_method_title} (پس‌کرایه)
          </p>
          <p className="text-xs text-[#57534E]">{order.shipping_note}</p>
          <p className="text-xs text-[#1C1917] pt-1">
            گیرنده: {order.recipient_name} ({toPersianDigits(order.recipient_phone)}) — {order.province}، {order.city}، {order.full_address} (کد پستی: {toPersianDigits(order.postal_code)})
          </p>
          {order.postal_tracking_code && (
            <p className="text-xs font-bold text-[#1E6B4B] pt-1">
              کد رهگیری پست پیشتاز: <span className="font-mono text-sm">{order.postal_tracking_code}</span>
            </p>
          )}
        </div>

        {/* Card-to-Card Receipt Status or Upload */}
        {latestPayment && (
          <div className="rounded-2xl border border-[#E5DDD0] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-bold">پرداخت ({latestPayment.method_display})</span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#FAF7F2]">
                {latestPayment.status_display}
              </span>
            </div>

            {latestPayment.receipt && (
              <div className="text-xs space-y-1.5 bg-[#FAF7F2] p-3.5 rounded-xl">
                <p>وضعیت بررسی رسید: <strong>{latestPayment.receipt.review_status_display}</strong></p>
                {latestPayment.receipt.tracking_code && <p>شماره پیگیری: {latestPayment.receipt.tracking_code}</p>}
                {latestPayment.receipt.rejection_reason && (
                  <p className="text-[#B91C1C] font-bold flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    دلیل رد: {latestPayment.receipt.rejection_reason}
                  </p>
                )}
                {latestPayment.receipt.receipt_image && (
                  <a
                    href={resolveMediaUrl(latestPayment.receipt.receipt_image) || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-[#1F3A2E] underline font-semibold"
                  >
                    مشاهده تصویر رسید ارسالی
                  </a>
                )}
              </div>
            )}

            {canUploadReceipt && (
              <form onSubmit={handleReceiptSubmit} className="space-y-3 pt-2 border-t border-[#F2ECE1]">
                <p className="text-xs text-[#57534E]">
                  شماره کارت: <strong className="font-mono">{bootstrap?.settings.card_to_card_number}</strong> (به نام {bootstrap?.settings.card_to_card_holder}) — مبلغ: <strong>{formatPriceToman(order.payable_amount)}</strong>
                </p>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-2 text-xs"
                />
                <input
                  type="text"
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="شماره پیگیری بانکی (اختیاری)"
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
                />
                <button
                  type="submit"
                  disabled={uploading}
                  className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#1F3A2E] text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {uploading ? "در حال ارسال..." : "ارسال تصویر رسید"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Order Items Snapshot */}
        <div>
          <h2 className="font-bold text-sm mb-3">اقلام سفارش</h2>
          <div className="divide-y divide-[#F2ECE1] border border-[#E5DDD0] rounded-2xl px-4">
            {order.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-semibold text-[#1C1917]">{item.product_name_snapshot}</p>
                  <p className="text-xs text-[#57534E]">
                    {item.variant_title_snapshot} | تعداد: {toPersianDigits(item.quantity)} × {formatPriceToman(item.unit_price_snapshot)}
                  </p>
                </div>
                <span className="font-bold tabular-nums">{formatPriceToman(item.line_total)}</span>
              </div>
            ))}
            <div className="py-3 flex justify-between font-extrabold text-[#1F3A2E]">
              <span>جمع کل قابل پرداخت (بدون هزینه پست پس‌کرایه):</span>
              <span className="tabular-nums">{formatPriceToman(order.payable_amount)}</span>
            </div>
          </div>
        </div>

        {/* Status History Timeline */}
        <div>
          <h2 className="font-bold text-sm mb-3">تاریخچه وضعیت سفارش</h2>
          <ol className="space-y-2.5 border-r-2 border-[#E5DDD0] pr-4">
            {order.status_history.map((h) => (
              <li key={h.id} className="relative text-xs space-y-0.5">
                <span className="absolute -right-[21px] top-1 w-2.5 h-2.5 rounded-full bg-[#1F3A2E]" />
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1E6B4B]" />
                  <strong className="text-sm text-[#1C1917]">{h.to_status_display}</strong>
                  <span className="text-[#57534E] flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatJalaliDate(h.created_at)}
                  </span>
                </div>
                {h.note && <p className="text-[#57534E]">{h.note}</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
