"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Category, PaginatedResponse, ProductSummary } from "@/types/api";
import { ProductCard } from "@/components/shared/ProductCard";
import { toPersianDigits } from "@/lib/format";

export function ShopClient({
  initialProducts,
  categories,
  fixedCategorySlug,
}: {
  initialProducts: PaginatedResponse<ProductSummary>;
  categories: Category[];
  fixedCategorySlug?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<PaginatedResponse<ProductSummary>>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(fixedCategorySlug || searchParams.get("category") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "");
  const [inStock, setInStock] = useState(searchParams.get("in_stock") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page") || "1"));

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (q.trim()) sp.set("q", q.trim());
        if (category) sp.set("category", category);
        if (minPrice) sp.set("min_price", minPrice);
        if (maxPrice) sp.set("max_price", maxPrice);
        if (inStock) sp.set("in_stock", "true");
        if (sort && sort !== "newest") sp.set("sort", sort);
        if (page > 1) sp.set("page", String(page));

        const res = await apiFetch<PaginatedResponse<ProductSummary>>(
          `/catalog/products/?${sp.toString()}`,
          { cache: "no-store" }
        );
        if (active) setData(res);

        // Sync URL query params for shareable filters
        if (!fixedCategorySlug) {
          const qs = sp.toString();
          router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [q, category, minPrice, maxPrice, inStock, sort, page, fixedCategorySlug, router]);

  function resetFilters() {
    setQ("");
    if (!fixedCategorySlug) setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setSort("newest");
    setPage(1);
  }

  const filterForm = (
    <div className="space-y-5">
      <div>
        <label className="block text-xs font-bold text-[#57534E] mb-2">جستجو در نام و توضیحات</label>
        <div className="relative">
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="مثلاً: شکلات، عسل، قهوه..."
            className="w-full h-10 pr-3 pl-9 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-sm"
          />
          <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-3" />
        </div>
      </div>

      {!fixedCategorySlug && (
        <div>
          <label className="block text-xs font-bold text-[#57534E] mb-2">دسته‌بندی</label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-sm"
          >
            <option value="">همه دسته‌بندی‌ها</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({toPersianDigits(c.product_count)})
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-[#57534E] mb-2">محدوده قیمت (تومان)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="numeric"
            placeholder="از قیمت"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-sm"
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder="تا قیمت"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-sm"
          />
        </div>
      </div>

      <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] cursor-pointer">
        <span className="text-sm font-medium text-[#1C1917]">فقط کالاهای موجود</span>
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => {
            setInStock(e.target.checked);
            setPage(1);
          }}
          className="w-4 h-4 accent-[#1F3A2E]"
        />
      </label>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2.5 rounded-xl border border-[#E5DDD0] text-xs font-semibold text-[#57534E] hover:bg-[#F2ECE1] cursor-pointer"
      >
        پاک کردن فیلترها
      </button>
    </div>
  );

  const totalPages = Math.max(1, Math.ceil((data.count || 0) / 12));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Desktop Filters Sidebar */}
      <aside className="hidden lg:block lg:col-span-3">
        <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 sticky top-32">
          <h2 className="font-bold text-base text-[#1C1917] mb-4">فیلتر محصولات</h2>
          {filterForm}
        </div>
      </aside>

      {/* Main Listing */}
      <div className="lg:col-span-9 space-y-5">
        <div className="bg-white rounded-2xl border border-[#E5DDD0] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2ECE1] text-[#1F3A2E] text-xs font-bold"
            >
              <SlidersHorizontal className="w-4 h-4" />
              فیلترها
            </button>
            <span className="text-xs sm:text-sm text-[#57534E] tabular-nums">
              {toPersianDigits(data.count)} محصول یافت شد
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-[#57534E] hidden sm:inline">
              مرتب‌سازی:
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-xs sm:text-sm font-medium"
            >
              <option value="newest">جدیدترین</option>
              <option value="bestseller">پرفروش‌ترین</option>
              <option value="cheapest">ارزان‌ترین</option>
              <option value="expensive">گران‌ترین</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-[#E5DDD0] p-4 animate-pulse space-y-3">
                <div className="aspect-square rounded-xl bg-[#F2ECE1]" />
                <div className="h-4 bg-[#F2ECE1] rounded w-3/4" />
                <div className="h-4 bg-[#F2ECE1] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : data.results.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-12 text-center space-y-3">
            <p className="font-bold text-[#1C1917]">محصولی با این فیلترها پیدا نشد</p>
            <p className="text-sm text-[#57534E]">
              فیلترها را تغییر دهید یا جستجوی دیگری امتحان کنید.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="btn-press inline-flex items-center justify-center rounded-xl bg-[#1F3A2E] text-white px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              نمایش همه محصولات
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
              {data.results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl border border-[#E5DDD0] bg-white text-sm disabled:opacity-40 cursor-pointer"
                >
                  قبلی
                </button>
                <span className="text-sm text-[#57534E] px-3 tabular-nums">
                  صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-4 py-2 rounded-xl border border-[#E5DDD0] bg-white text-sm disabled:opacity-40 cursor-pointer"
                >
                  بعدی
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end">
          <div
            className="fixed inset-0 bg-[#1C1917]/45 backdrop-blur-[2px]"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative z-10 w-full max-h-[85dvh] bg-white rounded-t-3xl p-5 overflow-y-auto safe-bottom">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E5DDD0]">
              <h2 className="font-bold text-base">فیلتر محصولات</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-2 rounded-xl bg-[#F2ECE1]"
                aria-label="بستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterForm}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-4 w-full py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm"
            >
              اعمال و مشاهده نتایج
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
