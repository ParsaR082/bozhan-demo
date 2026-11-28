import { apiFetch } from "@/lib/api";
import type { StaticPage } from "@/types/api";

export async function StaticContentView({ slug, fallbackTitle }: { slug: string; fallbackTitle: string }) {
  let page: StaticPage | null = null;
  try {
    page = await apiFetch<StaticPage>(`/store/pages/${encodeURIComponent(slug)}/`, { cache: "no-store" });
  } catch {
    page = null;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <article className="bg-white rounded-3xl border border-[#E5DDD0] p-6 sm:p-10 space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F3A2E]">
          {page?.title || fallbackTitle}
        </h1>
        <div className="text-sm sm:text-base text-[#1C1917] leading-loose whitespace-pre-line">
          {page?.content || "محتوای این صفحه از پنل مدیریت فروشگاه قابل ویرایش است."}
        </div>
      </article>
    </div>
  );
}
