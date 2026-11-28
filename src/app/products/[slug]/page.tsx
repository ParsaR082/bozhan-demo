import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { ProductDetail } from "@/types/api";
import { resolveMediaUrl } from "@/lib/format";
import { ProductDetailClient } from "@/features/catalog/ProductDetailClient";

export const dynamic = "force-dynamic";

async function getProduct(slug: string): Promise<ProductDetail | null> {
  try {
    return await apiFetch<ProductDetail>(`/catalog/products/${encodeURIComponent(slug)}/`, {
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
  const product = await getProduct(decodeURIComponent(slug));
  if (!product) return { title: "محصول یافت نشد" };
  const img = resolveMediaUrl(product.primary_image);
  return {
    title: product.meta_title || product.name,
    description: product.meta_description || product.short_description || product.name,
    openGraph: {
      title: product.meta_title || product.name,
      description: product.meta_description || product.short_description,
      images: img ? [img] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(decodeURIComponent(slug));
  if (!product) notFound();

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.short_description || product.description,
    image: resolveMediaUrl(product.primary_image) || undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "IRR",
      price: product.min_price * 10,
      availability: product.in_stock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: "/" },
      { "@type": "ListItem", position: 2, name: product.category_name, item: `/categories/${product.category_slug}` },
      { "@type": "ListItem", position: 3, name: product.name, item: `/products/${product.slug}` },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="مسیر صفحه" className="text-xs text-[#57534E] flex flex-wrap items-center gap-2">
        <Link href="/" className="hover:text-[#1F3A2E]">خانه</Link>
        <span>/</span>
        <Link href={`/categories/${encodeURIComponent(product.category_slug)}`} className="hover:text-[#1F3A2E]">
          {product.category_name}
        </Link>
        <span>/</span>
        <span className="text-[#1C1917] font-semibold">{product.name}</span>
      </nav>

      <ProductDetailClient product={product} />
    </div>
  );
}
