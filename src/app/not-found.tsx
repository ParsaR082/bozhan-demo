import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <p className="text-6xl font-extrabold text-[#1F3A2E] tabular-nums">۴۰۴</p>
      <h1 className="text-2xl font-extrabold text-[#1C1917]">صفحه موردنظر یافت نشد</h1>
      <p className="text-sm text-[#57534E]">
        ممکن است آدرس تغییر کرده باشد یا محصول موردنظر از فروشگاه برداشته شده باشد.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/" className="btn-press rounded-xl bg-[#1F3A2E] text-white px-5 py-3 text-sm font-bold">
          بازگشت به خانه
        </Link>
        <Link href="/shop" className="btn-press rounded-xl border border-[#E5DDD0] bg-white px-5 py-3 text-sm font-bold">
          مشاهده فروشگاه
        </Link>
      </div>
    </div>
  );
}
