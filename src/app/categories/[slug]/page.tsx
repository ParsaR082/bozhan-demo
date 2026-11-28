import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiFetch } from "@/lib/api";
import type { Category, PaginatedResponse, ProductSummary } from "@/types/api";
import { ShopClient } from "@/features/catalog/ShopClient";

export const dynamic = "force-dynamic";

async function getCategory(slug: string): Promise<Category | null> {
  try {
    return await apiFetch<Category>(`/catalog/categories/${encodeURIComponent(slug)}/`, {
      cache: "no-store",
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategory(decodeURIComponent(slug));
  if (!cat) return { title: "دسته‌بندی یافت نشد" };
  return {
    title: cat.meta_title || cat.name,
    description: cat.meta_description || cat.description || `خرید آنلاین محصولات دسته ${cat.name} از فروشگاه بوژان`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const category = await getCategory(decodedSlug);
  if (!category) notFound();

  const [products, allCategories] = await Promise.all([
    apiFetch<PaginatedResponse<ProductSummary>>(
      `/catalog/products/?category=${encodeURIComponent(category.slug)}`,
      { cache: "no-store" }
    ),
    apiFetch<Category[]>("/catalog/categories/", { cache: "no-store" }),
  ]);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: "/" },
      { "@type": "ListItem", position: 2, name: "فروشگاه", item: "/shop" },
      { "@type": "ListItem", position: 3, name: category.name, item: `/categories/${category.slug}` },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <nav aria-label="مسیر صفحه" className="text-xs text-[#57534E] flex items-center gap-2">
        <Link href="/" className="hover:text-[#1F3A2E]">خانه</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#1F3A2E]">فروشگاه</Link>
        <span>/</span>
        <span className="text-[#1C1917] font-semibold">{category.name}</span>
      </nav>

      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1C1917]">{category.name}</h1>
        {category.description && (
          <p className="text-sm text-[#57534E] mt-1.5 max-w-2xl">{category.description}</p>
        )}
      </div>

      <Suspense fallback={<div className="py-12 text-center text-sm text-[#57534E]">در حال بارگذاری...</div>}>
        <ShopClient
          initialProducts={products}
          categories={allCategories}
          fixedCategorySlug={category.slug}
        />
      </Suspense>
    </div>
  );
}
