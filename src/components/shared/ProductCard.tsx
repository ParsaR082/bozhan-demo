"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Check, PackageX } from "lucide-react";
import type { ProductSummary } from "@/types/api";
import { formatPriceToman, resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProviders";

export function ProductCard({ product }: { product: ProductSummary }) {
  const { addToCart } = useStore();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const imgUrl = resolveMediaUrl(product.primary_image);
  const hasDiscount =
    product.compare_at_price && product.compare_at_price > product.min_price;
  const discountPercent = hasDiscount
    ? Math.round(((product.compare_at_price! - product.min_price) / product.compare_at_price!) * 100)
    : 0;

  async function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!product.default_variant_id || !product.in_stock || adding) return;
    setAdding(true);
    try {
      await addToCart(product.default_variant_id, 1, true);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1400);
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="group min-w-0 w-full bg-white rounded-2xl border border-[#E5DDD0] overflow-hidden flex flex-col card-hover">
      <Link href={`/products/${encodeURIComponent(product.slug)}`} className="relative block aspect-square w-full bg-[#F2ECE1] overflow-hidden">
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover card-img-zoom"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#57534E] text-sm">
            بدون تصویر
          </div>
        )}

        {/* Top badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          {!product.in_stock && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1C1917]/85 text-white px-2.5 py-1 text-xs font-medium backdrop-blur-sm">
              <PackageX className="w-3.5 h-3.5" />
              ناموجود
            </span>
          )}
          {product.in_stock && hasDiscount && discountPercent > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#C88A2E] text-white px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {toPersianDigits(discountPercent)}٪ تخفیف
            </span>
          )}
          {product.in_stock && product.is_bestseller && (
            <span className="inline-flex items-center rounded-full bg-[#1F3A2E] text-white px-2.5 py-0.5 text-xs font-medium">
              پرفروش
            </span>
          )}
        </div>
      </Link>

      <div className="p-2.5 sm:p-4 flex flex-col flex-1 gap-1.5 sm:gap-2 min-w-0">
        <Link
          href={`/categories/${encodeURIComponent(product.category_slug)}`}
          className="text-[11px] sm:text-xs text-[#57534E] hover:text-[#1F3A2E] transition-colors truncate"
        >
          {product.category_name}
        </Link>

        <Link
          href={`/products/${encodeURIComponent(product.slug)}`}
          className="font-semibold text-[clamp(0.8rem,3.3vw,0.95rem)] leading-snug text-[#1C1917] hover:text-[#1F3A2E] transition-colors line-clamp-2 min-h-[2.4rem] break-words"
        >
          {product.name}
        </Link>

        {product.variants_count > 1 && (
          <p className="text-[11px] text-[#57534E] truncate">
            در {toPersianDigits(product.variants_count)} تنوع / وزن
          </p>
        )}

        <div className="mt-auto pt-2.5 sm:pt-3 border-t border-[#F2ECE1] flex items-end justify-between gap-1.5 min-w-0">
          <div className="flex flex-col min-w-0">
            {hasDiscount && (
              <span className="text-[10px] sm:text-xs text-[#57534E] line-through tabular-nums truncate">
                {formatPriceToman(product.compare_at_price)}
              </span>
            )}
            <span className="text-[clamp(0.75rem,3.2vw,0.95rem)] font-bold text-[#1F3A2E] tabular-nums truncate">
              {formatPriceToman(product.min_price)}
            </span>
          </div>

          {product.in_stock ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={adding}
              aria-label={`افزودن ${product.name} به سبد خرید`}
              className={`btn-press h-8 w-8 sm:h-10 sm:w-auto sm:px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0 ${
                justAdded
                  ? "bg-[#1E6B4B] text-white"
                  : "bg-[#1F3A2E] text-white hover:bg-[#172C23]"
              } disabled:opacity-60`}
            >
              {justAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span className="hidden sm:inline">{adding ? "..." : justAdded ? "رزرو شد" : "افزودن"}</span>
            </button>
          ) : (
            <span className="text-[10px] sm:text-xs font-medium text-[#57534E] bg-[#F2ECE1] px-2 py-1 rounded-lg shrink-0">
              ناموجود
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
