import type { Metadata } from "next";
import { Suspense } from "react";
import { apiFetch } from "@/lib/api";
import type { Category, PaginatedResponse, ProductSummary } from "@/types/api";
import { ShopClient } from "@/features/catalog/ShopClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "فروشگاه محصولات",
  description: "مشاهده، جستجو و خرید آنلاین محصولات و خوراکی‌های فروشگاه بوژان با ارسال پست پیشتاز پس‌کرایه.",
};

export default async function ShopPage() {
  let products: PaginatedResponse<ProductSummary> = { count: 0, next: null, previous: null, results: [] };
  let categories: Category[] = [];

  try {
    [products, categories] = await Promise.all([
      apiFetch<PaginatedResponse<ProductSummary>>("/catalog/products/", { cache: "no-store" }),
      apiFetch<Category[]>("/catalog/categories/", { cache: "no-store" }),
    ]);
  } catch {
    // fallback empty
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1C1917]">فروشگاه بوژان</h1>
        <p className="text-sm text-[#57534E] mt-1">
          همه محصولات موجود در انبار به‌صورت زنده از دیتابیس فروشگاه نمایش داده می‌شوند.
        </p>
      </div>
      <Suspense fallback={<div className="py-12 text-center text-sm text-[#57534E]">در حال بارگذاری...</div>}>
        <ShopClient initialProducts={products} categories={categories} />
      </Suspense>
    </div>
  );
}
