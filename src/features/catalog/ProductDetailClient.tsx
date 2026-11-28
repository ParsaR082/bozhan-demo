"use client";

import React, { useState } from "react";
import { ShoppingBag, Truck, Clock, CheckCircle2, AlertCircle, Plus, Minus } from "lucide-react";
import type { ProductDetail, ProductVariant } from "@/types/api";
import { formatPriceToman, formatReservationDuration, resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProviders";

export function ProductDetailClient({ product }: { product: ProductDetail }) {
  const { addToCart, bootstrap } = useStore();
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.variants.find((v) => v.is_default && v.in_stock) ||
      product.variants.find((v) => v.in_stock) ||
      product.variants[0] ||
      null
  );
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const images = product.images.length
    ? product.images
    : product.primary_image
    ? [{ id: 0, image: product.primary_image, alt_text: product.name, is_primary: true, sort_order: 0 }]
    : [];

  const mainImageUrl = resolveMediaUrl(images[activeImgIdx]?.image);
  const reservationMins = bootstrap?.settings.cart_reservation_minutes || 1440;

  async function handleAdd() {
    if (!selectedVariant || !selectedVariant.in_stock || submitting) return;
    setSubmitting(true);
    try {
      await addToCart(selectedVariant.id, qty, true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      {/* Gallery */}
      <div className="lg:col-span-6 space-y-3">
        <div className="aspect-square rounded-3xl bg-white border border-[#E5DDD0] overflow-hidden">
          {mainImageUrl ? (
            <img
              src={mainImageUrl}
              alt={images[activeImgIdx]?.alt_text || product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#57534E]">
              تصویر محصول ثبت نشده است
            </div>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImgIdx(idx)}
                className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                  idx === activeImgIdx ? "border-[#1F3A2E]" : "border-[#E5DDD0]"
                }`}
              >
                <img
                  src={resolveMediaUrl(img.image) || ""}
                  alt={img.alt_text || product.name}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Purchase Box */}
      <div className="lg:col-span-6 space-y-6">
        <div className="space-y-2">
          <span className="inline-block text-xs font-semibold text-[#1F3A2E] bg-[#E8F0EC] px-3 py-1 rounded-full">
            {product.category_name}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] leading-snug">
            {product.name}
          </h1>
          {product.short_description && (
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {product.short_description}
            </p>
          )}
        </div>

        {/* Variant Selection */}
        {product.variants.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#57534E]">انتخاب تنوع / بسته‌بندی:</p>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((v) => {
                const isSelected = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariant(v);
                      setQty(1);
                    }}
                    className={`btn-press px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
                      isSelected
                        ? "border-[#1F3A2E] bg-[#1F3A2E] text-white"
                        : "border-[#E5DDD0] bg-white text-[#1C1917] hover:border-[#1F3A2E]"
                    } ${!v.in_stock ? "opacity-55" : ""}`}
                  >
                    <span>{v.title}</span>
                    {!v.in_stock && <span className="mr-1.5 text-xs">(ناموجود)</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Price & Stock Status */}
        <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              {selectedVariant?.compare_at_price &&
                selectedVariant.compare_at_price > selectedVariant.price && (
                  <p className="text-sm text-[#57534E] line-through tabular-nums">
                    {formatPriceToman(selectedVariant.compare_at_price)}
                  </p>
                )}
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1F3A2E] tabular-nums">
                {formatPriceToman(selectedVariant?.price ?? product.min_price)}
              </p>
            </div>

            {selectedVariant?.in_stock ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E6B4B] bg-[#E8F0EC] px-3 py-1.5 rounded-xl tabular-nums">
                <CheckCircle2 className="w-4 h-4" />
                موجود در انبار ({toPersianDigits(selectedVariant.available_quantity)} عدد)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B91C1C] bg-[#FEF2F2] px-3 py-1.5 rounded-xl">
                <AlertCircle className="w-4 h-4" />
                ناموجود
              </span>
            )}
          </div>

          {selectedVariant?.in_stock && (
            <div className="flex items-center gap-3 pt-2">
              <div className="inline-flex items-center rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] h-12">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(selectedVariant.available_quantity, q + 1))}
                  className="px-3.5 h-full text-[#1C1917] cursor-pointer"
                  aria-label="افزایش تعداد"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <span className="px-3 font-bold text-sm tabular-nums">{toPersianDigits(qty)}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3.5 h-full text-[#1C1917] cursor-pointer"
                  aria-label="کاهش تعداد"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={submitting}
                className="btn-press flex-1 h-12 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-[#172C23] disabled:opacity-60 cursor-pointer"
              >
                <ShoppingBag className="w-5 h-5" />
                {submitting ? "در حال رزرو موجودی..." : "افزودن به سبد خرید"}
              </button>
            </div>
          )}

          {/* Timed Reservation & Post Pishtaz COD Info */}
          <div className="pt-3 border-t border-[#F2ECE1] space-y-2 text-xs text-[#57534E]">
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C88A2E] shrink-0" />
              با افزودن به سبد خرید، موجودی کالا به مدت {formatReservationDuration(reservationMins)} از اولین آیتم برای شما رزرو می‌شود.
            </p>
            <p className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#1F3A2E] shrink-0" />
              ارسال با <strong>پست پیشتاز (پس‌کرایه)</strong> به سراسر ایران — هزینه پست هنگام تحویل پرداخت می‌شود.
            </p>
          </div>
        </div>

        {/* Attributes & Description */}
        {product.attributes.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5">
            <h2 className="font-bold text-sm text-[#1C1917] mb-3">مشخصات محصول</h2>
            <dl className="divide-y divide-[#F2ECE1] text-sm">
              {selectedVariant?.sku && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#57534E]">کد کالا (SKU)</dt>
                  <dd className="font-mono text-xs text-[#1C1917]">{selectedVariant.sku}</dd>
                </div>
              )}
              {product.attributes.map((attr) => (
                <div key={attr.id} className="py-2 flex justify-between gap-4">
                  <dt className="text-[#57534E]">{attr.attribute_name}</dt>
                  <dd className="font-medium text-[#1C1917]">{attr.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {product.description && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-2">
            <h2 className="font-bold text-sm text-[#1C1917]">توضیحات محصول</h2>
            <p className="text-sm text-[#57534E] leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
