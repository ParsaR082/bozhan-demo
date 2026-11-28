"use client";

import React from "react";
import Link from "next/link";
import { Clock, Minus, Plus, ShoppingBag, Trash2, Truck, ArrowLeft } from "lucide-react";
import { useStore } from "@/components/providers/StoreProviders";
import { formatCountdown, formatPriceToman, resolveMediaUrl, toPersianDigits } from "@/lib/format";

export default function CartPage() {
  const { cart, cartLoading, remainingSeconds, updateCartItem, removeCartItem } = useStore();
  const items = cart?.items || [];
  const isExpiringSoon = remainingSeconds > 0 && remainingSeconds <= 300;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1C1917]">سبد خرید شما</h1>
        {items.length > 0 && remainingSeconds > 0 && (
          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold tabular-nums ${
              isExpiringSoon
                ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                : "bg-[#FBF3E4] text-[#8A5A12] border-[#EFE0C2]"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>مهلت باقیمانده رزرو موجودی:</span>
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E5DDD0] p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#F2ECE1] text-[#1F3A2E] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-[#1C1917]">سبد خرید شما در حال حاضر خالی است</h2>
          <p className="text-sm text-[#57534E] max-w-md mx-auto">
            اگر قبلاً محصولی اضافه کرده بودید و مهلت رزرو به پایان رسیده، موجودی آن به انبار بازگشته است.
          </p>
          <Link
            href="/shop"
            className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#1F3A2E] text-white px-6 py-3 text-sm font-bold"
          >
            رفتن به فروشگاه
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#E5DDD0] p-4 flex flex-col sm:flex-row gap-4 sm:items-center"
              >
                <Link
                  href={`/products/${encodeURIComponent(item.product_slug)}`}
                  className="w-24 h-24 rounded-xl bg-[#F2ECE1] overflow-hidden shrink-0"
                >
                  {item.image && (
                    <img
                      src={resolveMediaUrl(item.image) || ""}
                      alt={item.product_name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </Link>
                <div className="flex-1 min-w-0 space-y-1">
                  <Link
                    href={`/products/${encodeURIComponent(item.product_slug)}`}
                    className="font-bold text-base text-[#1C1917] hover:text-[#1F3A2E]"
                  >
                    {item.product_name}
                  </Link>
                  <p className="text-xs text-[#57534E]">
                    تنوع: {item.variant_title} | قیمت واحد: {formatPriceToman(item.unit_price)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]">
                    <button
                      type="button"
                      disabled={cartLoading || item.quantity >= item.max_available}
                      onClick={() => updateCartItem(item.id, item.quantity + 1)}
                      className="p-2 text-[#1C1917] disabled:opacity-40 cursor-pointer"
                      aria-label="افزایش"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-bold tabular-nums">
                      {toPersianDigits(item.quantity)}
                    </span>
                    <button
                      type="button"
                      disabled={cartLoading}
                      onClick={() => updateCartItem(item.id, item.quantity - 1)}
                      className="p-2 text-[#1C1917] disabled:opacity-40 cursor-pointer"
                      aria-label="کاهش"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-left min-w-[115px]">
                    <p className="font-extrabold text-[#1F3A2E] tabular-nums">
                      {formatPriceToman(item.line_total)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={cartLoading}
                    onClick={() => removeCartItem(item.id)}
                    className="p-2 rounded-xl text-[#57534E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                    aria-label="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-[#E5DDD0] p-6 space-y-4 sticky top-28">
              <h2 className="font-bold text-base text-[#1C1917]">خلاصه سبد خرید</h2>
              <div className="space-y-2.5 text-sm border-b border-[#F2ECE1] pb-4">
                <div className="flex justify-between">
                  <span className="text-[#57534E]">جمع اقلام ({toPersianDigits(cart?.items_count || 0)})</span>
                  <span className="font-bold tabular-nums">{formatPriceToman(cart?.subtotal_amount || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534E]">هزینه ارسال ({cart?.shipping_info.method || "پست پیشتاز"})</span>
                  <span className="font-bold text-[#8A5A12]">پس‌کرایه (هنگام تحویل)</span>
                </div>
              </div>

              <div className="rounded-xl bg-[#F2ECE1] p-3.5 flex items-start gap-2.5 text-xs text-[#1C1917] leading-relaxed">
                <Truck className="w-4 h-4 text-[#1F3A2E] shrink-0 mt-0.5" />
                <p>
                  هزینه ارسال پست پیشتاز به مبلغ پرداخت آنلاین اضافه <strong>نمی‌شود</strong> و هنگام تحویل سفارش به مأمور پست پرداخت خواهد شد.
                </p>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="font-bold text-sm">مبلغ قابل پرداخت آنلاین:</span>
                <span className="text-xl font-extrabold text-[#1F3A2E] tabular-nums">
                  {formatPriceToman(cart?.subtotal_amount || 0)}
                </span>
              </div>

              <Link
                href="/checkout"
                className="btn-press w-full py-3.5 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#172C23]"
              >
                ادامه جهت ثبت سفارش
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
