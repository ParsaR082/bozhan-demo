"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User as UserIcon, MapPin, Package, LogOut, Trash2, Plus, Bell } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/components/providers/StoreProviders";
import { formatJalaliDate, formatPriceToman, toPersianDigits } from "@/lib/format";
import type { Address, OrderSummary, PaginatedResponse } from "@/types/api";

interface InAppNotif {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  related_url: string;
  created_at: string;
}

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, refreshUser, logout, toast } = useStore();

  const [tab, setTab] = useState<"orders" | "addresses" | "profile" | "notifications">("orders");
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [notifs, setNotifs] = useState<InAppNotif[]>([]);
  const [profileForm, setProfileForm] = useState({ full_name: "", email: "", national_code: "" });
  const [showAddrForm, setShowAddrForm] = useState(false);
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

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      full_name: user.full_name || "",
      email: user.email || "",
      national_code: user.national_code || "",
    });
    apiFetch<PaginatedResponse<OrderSummary>>("/orders/", { auth: true, cache: "no-store" })
      .then((res) => setOrders(res.results || []))
      .catch(() => {});
    apiFetch<Address[]>("/auth/addresses/", { auth: true, cache: "no-store" })
      .then(setAddresses)
      .catch(() => {});
    apiFetch<PaginatedResponse<InAppNotif>>("/notifications/", { auth: true, cache: "no-store" })
      .then((res) => setNotifs(res.results || []))
      .catch(() => {});
  }, [user]);

  if (authLoading) {
    return <div className="py-16 text-center text-sm text-[#57534E]">در حال بارگذاری حساب کاربری...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-[#E5DDD0] p-8 space-y-4">
          <h1 className="text-xl font-extrabold">برای مشاهده حساب کاربری وارد شوید</h1>
          <Link href="/login" className="btn-press inline-flex rounded-xl bg-[#1F3A2E] text-white px-6 py-3 text-sm font-bold">
            ورود / ثبت‌نام
          </Link>
        </div>
      </div>
    );
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/auth/me/", {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(profileForm),
      });
      await refreshUser();
      toast("اطلاعات پروفایل ذخیره شد.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ذخیره پروفایل", "error");
    }
  }

  async function createAddress(e: React.FormEvent) {
    e.preventDefault();
    try {
      const saved = await apiFetch<Address>("/auth/addresses/", {
        method: "POST",
        auth: true,
        body: JSON.stringify(newAddr),
      });
      setAddresses((prev) => [saved, ...prev]);
      setShowAddrForm(false);
      toast("آدرس جدید اضافه شد.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ثبت آدرس", "error");
    }
  }

  async function deleteAddress(id: number) {
    try {
      await apiFetch(`/auth/addresses/${id}/`, { method: "DELETE", auth: true });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      toast("آدرس حذف شد.", "info");
    } catch {
      toast("خطا در حذف آدرس", "error");
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <aside className="lg:col-span-3 space-y-3">
        <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-1">
          <p className="font-extrabold text-base text-[#1C1917]">{user.full_name || "کاربر بوژان"}</p>
          <p className="text-xs text-[#57534E] tabular-nums">{toPersianDigits(user.phone)}</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5DDD0] p-2 space-y-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl cursor-pointer ${
              tab === "orders" ? "bg-[#1F3A2E] text-white" : "text-[#1C1917] hover:bg-[#F2ECE1]"
            }`}
          >
            <Package className="w-4 h-4" />
            سفارش‌های من ({toPersianDigits(orders.length)})
          </button>
          <button
            type="button"
            onClick={() => setTab("addresses")}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl cursor-pointer ${
              tab === "addresses" ? "bg-[#1F3A2E] text-white" : "text-[#1C1917] hover:bg-[#F2ECE1]"
            }`}
          >
            <MapPin className="w-4 h-4" />
            آدرس‌های من ({toPersianDigits(addresses.length)})
          </button>
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl cursor-pointer ${
              tab === "profile" ? "bg-[#1F3A2E] text-white" : "text-[#1C1917] hover:bg-[#F2ECE1]"
            }`}
          >
            <UserIcon className="w-4 h-4" />
            مشخصات حساب
          </button>
          <button
            type="button"
            onClick={() => setTab("notifications")}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl cursor-pointer ${
              tab === "notifications" ? "bg-[#1F3A2E] text-white" : "text-[#1C1917] hover:bg-[#F2ECE1]"
            }`}
          >
            <Bell className="w-4 h-4" />
            اعلان‌ها ({toPersianDigits(notifs.length)})
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            خروج از حساب
          </button>
        </div>
      </aside>

      <section className="lg:col-span-9">
        {tab === "orders" && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-4">
            <h1 className="font-extrabold text-lg">سفارش‌های من</h1>
            {orders.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#57534E] space-y-3">
                <p>هنوز سفارشی ثبت نکرده‌اید.</p>
                <Link href="/shop" className="btn-press inline-flex rounded-xl bg-[#1F3A2E] text-white px-5 py-2.5 text-xs font-bold">
                  مشاهده محصولات فروشگاه
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <Link
                    key={order.id}
                    href={`/account/orders/${encodeURIComponent(order.order_number)}`}
                    className="block rounded-2xl border border-[#E5DDD0] p-4 hover:border-[#1F3A2E] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-sm text-[#1F3A2E]">{order.order_number}</span>
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F2ECE1] text-[#1C1917]">
                        {order.status_display}
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                      <span>{formatJalaliDate(order.created_at)} | {toPersianDigits(order.items_count)} قلم</span>
                      <span className="font-extrabold text-sm text-[#1C1917] tabular-nums">
                        {formatPriceToman(order.payable_amount)}
                      </span>
                    </div>
                    {order.postal_tracking_code && (
                      <p className="mt-2 text-xs text-[#1E6B4B] font-semibold">
                        کد رهگیری پستی: <span className="font-mono">{order.postal_tracking_code}</span>
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "addresses" && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-extrabold text-lg">آدرس‌های من</h1>
              <button
                type="button"
                onClick={() => setShowAddrForm((v) => !v)}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1F3A2E] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                افزودن آدرس
              </button>
            </div>

            {showAddrForm && (
              <form onSubmit={createAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0]">
                <input required placeholder="عنوان آدرس" value={newAddr.title} onChange={(e) => setNewAddr({ ...newAddr, title: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-white text-sm" />
                <input required placeholder="نام گیرنده" value={newAddr.recipient_name} onChange={(e) => setNewAddr({ ...newAddr, recipient_name: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-white text-sm" />
                <input required placeholder="موبایل گیرنده" value={newAddr.recipient_phone} onChange={(e) => setNewAddr({ ...newAddr, recipient_phone: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-white text-sm" />
                <input required placeholder="کد پستی ۱۰ رقمی" value={newAddr.postal_code} onChange={(e) => setNewAddr({ ...newAddr, postal_code: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-white text-sm" />
                <input required placeholder="استان" value={newAddr.province} onChange={(e) => setNewAddr({ ...newAddr, province: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-white text-sm" />
                <input required placeholder="شهر" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-white text-sm" />
                <textarea required rows={2} placeholder="آدرس کامل" value={newAddr.full_address} onChange={(e) => setNewAddr({ ...newAddr, full_address: e.target.value })} className="sm:col-span-2 p-3 rounded-xl border border-[#E5DDD0] bg-white text-sm" />
                <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl bg-[#1F3A2E] text-white text-sm font-bold cursor-pointer">
                  ذخیره آدرس
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((a) => (
                <div key={a.id} className="rounded-2xl border border-[#E5DDD0] p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">{a.title} {a.is_default && <span className="text-[11px] text-[#1E6B4B]">(پیش‌فرض)</span>}</span>
                    <button type="button" onClick={() => deleteAddress(a.id)} className="text-[#57534E] hover:text-[#B91C1C] cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#1C1917]">{a.recipient_name} — {toPersianDigits(a.recipient_phone)}</p>
                  <p className="text-xs text-[#57534E]">{a.province}، {a.city}، {a.full_address}</p>
                  <p className="text-xs text-[#57534E] tabular-nums">کد پستی: {toPersianDigits(a.postal_code)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "profile" && (
          <form onSubmit={saveProfile} className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-4 max-w-xl">
            <h1 className="font-extrabold text-lg">مشخصات حساب کاربری</h1>
            <div>
              <label className="block text-xs font-bold mb-1.5">نام و نام خانوادگی</label>
              <input value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">ایمیل</label>
              <input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">کد ملی (اختیاری)</label>
              <input value={profileForm.national_code} onChange={(e) => setProfileForm({ ...profileForm, national_code: e.target.value })} className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
            </div>
            <button type="submit" className="btn-press px-6 py-3 rounded-xl bg-[#1F3A2E] text-white text-sm font-bold cursor-pointer">
              ذخیره تغییرات
            </button>
          </form>
        )}

        {tab === "notifications" && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sm:p-6 space-y-3">
            <h1 className="font-extrabold text-lg">اعلان‌های من</h1>
            {notifs.length === 0 ? (
              <p className="text-sm text-[#57534E] py-6 text-center">اعلانی وجود ندارد.</p>
            ) : (
              notifs.map((n) => (
                <div key={n.id} className="rounded-xl border border-[#E5DDD0] p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#1F3A2E]">{n.title}</span>
                    <span className="text-[11px] text-[#57534E]">{formatJalaliDate(n.created_at)}</span>
                  </div>
                  <p className="text-xs text-[#1C1917] leading-relaxed">{n.message}</p>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
