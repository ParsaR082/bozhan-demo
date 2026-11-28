import type { MetadataRoute } from "next";
import { apiFetch } from "@/lib/api";
import type { Category, PaginatedResponse, ProductSummary } from "@/types/api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/terms`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/privacy`, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const [cats, prods] = await Promise.all([
      apiFetch<Category[]>("/catalog/categories/", { cache: "no-store" }),
      apiFetch<PaginatedResponse<ProductSummary>>("/catalog/products/?page_size=60", { cache: "no-store" }),
    ]);
    for (const c of cats) {
      entries.push({
        url: `${siteUrl}/categories/${encodeURIComponent(c.slug)}`,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
    for (const p of prods.results || []) {
      entries.push({
        url: `${siteUrl}/products/${encodeURIComponent(p.slug)}`,
        lastModified: p.created_at,
        changeFrequency: "daily",
        priority: 0.85,
      });
    }
  } catch {
    // fallback to static entries
  }
  return entries;
}
