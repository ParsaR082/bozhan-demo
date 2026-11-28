"use client";

import React from "react";
import Link from "next/link";
import { X, Trash2, Plus, Minus, Clock, Truck, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/providers/StoreProviders";
import { formatCountdown, formatPriceToman, resolveMediaUrl, toPersianDigits } from "@/lib/format";

export function CartDrawer() {
  const {
    cart,
    cartLoading,
    remainingSeconds,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartItem,
    removeCartItem,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const isExpiringSoon = remainingSeconds > 0 && remainingSeconds <= 300;
  const items = cart?.items || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="سبد خرید">
      {/* Backdrop */}
      <div
        className="bozhan-drawer-backdrop fixed inset-0 bg-[#1C1917]/50 backdrop-blur-[3px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      {/* Drawer Panel */}
      <aside className="bozhan-drawer-panel relative z-10 w-[min(100vw,28rem)] h-dvh bg-[#FAF7F2] shadow-2xl flex flex-col border-r border-[#E5DDD0]">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#E5DDD0] flex items-center justify-between safe-top">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1F3A2E]" />
            <h2 className="font-bold text-base text-[#1C1917]">
              سبد خرید ({toPersianDigits(cart?.items_count || 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="btn-press p-2 rounded-xl text-[#57534E] hover:bg-[#F2ECE1] cursor-pointer"
            aria-label="بستن سبد خرید"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Timed Cart Reservation Countdown Banner */}
        {items.length > 0 && remainingSeconds > 0 && (
          <div
            className={`px-5 py-3 text-xs font-medium flex items-center justify-between border-b ${
              isExpiringSoon
                ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                : "bg-[#FBF3E4] text-[#8A5A12] border-[#EFE0C2]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 shrink-0" />
              {isExpiringSoon
                ? "مهلت رزرو موجودی رو به اتمام است:"
                : "موجودی کالاهای سبد شما موقتاً رزرو شده است:"}
            </span>
            <span className="font-bold text-sm tabular-nums bg-white/80 px-2.5 py-0.5 rounded-lg">
              {formatCountdown(remainingSeconds)}
            </span>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F2ECE1] flex items-center justify-center mb-4 text-[#1F3A2E]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="font-bold text-[#1C1917] mb-1">سبد خرید شما خالی است</p>
              <p className="text-sm text-[#57534E] mb-6 max-w-xs">
                خوراکی‌های تازه و دست‌چین بوژان را ببینید و با رزرو آنی موجودی سفارش خود را ثبت کنید.
              </p>
              <Link
                href="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-press inline-flex items-center justify-center rounded-xl bg-[#1F3A2E] text-white px-5 py-2.5 text-sm font-semibold"
              >
                مشاهده فروشگاه
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const imgUrl = resolveMediaUrl(item.image);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-3.5 border border-[#E5DDD0] flex gap-3"
                >
                  <Link
                    href={`/products/${encodeURIComponent(item.product_slug)}`}
                    onClick={() => setCartDrawerOpen(false)}
                    className="w-20 h-20 rounded-xl bg-[#F2ECE1] overflow-hidden shrink-0"
                  >
                    {imgUrl && (
                      <img
                        src={imgUrl}
                        alt={item.product_name}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${encodeURIComponent(item.product_slug)}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="font-semibold text-sm text-[#1C1917] line-clamp-1 hover:text-[#1F3A2E]"
                      >
                        {item.product_name}
                      </Link>
                      <button
                        type="button"
                        disabled={cartLoading}
                        onClick={() => removeCartItem(item.id)}
                        className="text-[#57534E] hover:text-[#B91C1C] p-1 cursor-pointer"
                        aria-label="حذف از سبد"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="text-xs text-[#57534E] mt-0.5">{item.variant_title}</span>

                    <div className="mt-auto pt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]">
                        <button
                          type="button"
                          disabled={cartLoading || item.quantity >= item.max_available}
                          onClick={() => updateCartItem(item.id, item.quantity + 1)}
                          className="p-1.5 text-[#1C1917] disabled:opacity-40 cursor-pointer"
                          aria-label="افزایش تعداد"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">
                          {toPersianDigits(item.quantity)}
                        </span>
                        <button
                          type="button"
                          disabled={cartLoading}
                          onClick={() => updateCartItem(item.id, item.quantity - 1)}
                          className="p-1.5 text-[#1C1917] disabled:opacity-40 cursor-pointer"
                          aria-label="کاهش تعداد"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-[#1F3A2E] tabular-nums">
                        {formatPriceToman(item.line_total)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Summary + Postpaid COD Notice */}
        {items.length > 0 && (
          <div className="bg-white border-t border-[#E5DDD0] p-5 space-y-3 safe-bottom">
            <div className="rounded-xl bg-[#F2ECE1] p-3 flex items-start gap-2.5 text-xs text-[#1C1917]">
              <Truck className="w-4 h-4 text-[#1F3A2E] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>ارسال پست پیشتاز (پس‌کرایه):</strong> هزینه پست به مبلغ پرداخت آنلاین اضافه{" "}
                <strong>نمی‌شود</strong> و هنگام تحویل بسته پرداخت می‌گردد.
              </p>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[#57534E]">جمع اقلام قابل پرداخت:</span>
              <span className="text-lg font-extrabold text-[#1F3A2E] tabular-nums">
                {formatPriceToman(cart?.subtotal_amount || 0)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-press py-3 rounded-xl border border-[#E5DDD0] text-center text-sm font-semibold text-[#1C1917] hover:bg-[#FAF7F2]"
              >
                مشاهده سبد
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-press py-3 rounded-xl bg-[#1F3A2E] text-white text-center text-sm font-semibold hover:bg-[#172C23]"
              >
                ادامه و ثبت سفارش
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
