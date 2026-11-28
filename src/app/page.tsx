import Link from "next/link";
import { Truck, ShieldCheck, PackageCheck, Phone, MessageCircle, AtSign, ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { HomepageData, StoreBootstrap } from "@/types/api";
import { formatReservationDuration, resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { ProductCard } from "@/components/shared/ProductCard";
import { HeroBannerSlider } from "@/features/home/HeroBannerSlider";
import { RevealOnScroll } from "@/components/ui/RevealOnScroll";

export const dynamic = "force-dynamic";

const STAGGER_DELAYS = [0, 50, 95, 135, 170, 200, 225, 245];

export default async function HomePage() {
  let home: HomepageData | null = null;
  let bootstrap: StoreBootstrap | null = null;

  try {
    [home, bootstrap] = await Promise.all([
      apiFetch<HomepageData>("/store/homepage/", { cache: "no-store" }),
      apiFetch<StoreBootstrap>("/store/bootstrap/", { cache: "no-store" }),
    ]);
  } catch {
    home = null;
  }

  if (!home) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#1F3A2E] mb-3">فروشگاه بوژان</h1>
        <p className="text-sm text-[#57534E]">
          در حال حاضر ارتباط با سرور فروشگاه برقرار نیست. لطفاً چند لحظه دیگر صفحه را بارگذاری مجدد کنید.
        </p>
      </div>
    );
  }

  const settings = bootstrap?.settings;
  const heroBanners = home.banners.filter((b) => b.position === "HERO");
  const activeHeroBanners = heroBanners.length > 0 ? heroBanners : home.banners;

  const marqueeItems = [
    "ارسال پست پیشتاز پس‌کرایه به سراسر ایران",
    "بسته‌بندی بهداشتی و پلمپ‌شده",
    `رزرو ${formatReservationDuration(settings?.cart_reservation_minutes)} موجودی سبد خرید`,
    "طعم اصیل خوراکی‌های دست‌چین بوژان مهاباد",
    "پشتیبانی مستقیم تلفنی و واتساپ",
  ];

  return (
    <div className="w-full max-w-full overflow-x-clip space-y-12 md:space-y-16">
      {home.sections.map((section) => {
        switch (section.section_type) {
          case "HERO": {
            return (
              <div key={section.id} className="w-full">
                <HeroBannerSlider banners={activeHeroBanners} />

                {/* Editorial GPU Marquee Strip */}
                <div className="bozhan-marquee w-full overflow-hidden bg-[#1F3A2E] text-[#FAF7F2] border-y border-white/10 py-2.5 text-xs sm:text-[13px] font-medium">
                  <div className="bozhan-marquee-track">
                    {[0, 1].map((dup) => (
                      <div key={dup} className="flex items-center gap-8 px-4 shrink-0" aria-hidden={dup === 1}>
                        {marqueeItems.map((text, i) => (
                          <span key={i} className="inline-flex items-center gap-8 whitespace-nowrap">
                            <span>{text}</span>
                            <span className="text-[#E0A44B]" aria-hidden="true">✦</span>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          }

          case "FEATURED_CATEGORIES": {
            if (!home.featured_categories.length) return null;
            return (
              <section key={section.id} className="max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
                <RevealOnScroll>
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div>
                      <h2 className="heading-accent font-display text-[clamp(1.35rem,4.5vw,1.95rem)] text-[#1C1917] leading-tight">
                        {section.title}
                      </h2>
                      {section.subtitle && (
                        <p className="text-xs sm:text-sm text-[#57534E] mt-1">{section.subtitle}</p>
                      )}
                    </div>
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1F3A2E] hover:underline whitespace-nowrap"
                    >
                      همه دسته‌ها
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </RevealOnScroll>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
                  {home.featured_categories.map((cat, idx) => {
                    const img = resolveMediaUrl(cat.image);
                    return (
                      <RevealOnScroll key={cat.id} delayMs={STAGGER_DELAYS[idx] ?? 0}>
                        <Link
                          href={`/categories/${encodeURIComponent(cat.slug)}`}
                          className="group bg-white rounded-2xl border border-[#E5DDD0] p-3 flex flex-col items-center text-center card-hover h-full"
                        >
                          <div className="w-full aspect-square rounded-xl bg-[#F2ECE1] overflow-hidden mb-3">
                            {img && (
                              <img
                                src={img}
                                alt={cat.name}
                                loading="lazy"
                                className="w-full h-full object-cover card-img-zoom"
                              />
                            )}
                          </div>
                          <span className="font-bold text-xs sm:text-sm text-[#1C1917] group-hover:text-[#1F3A2E] line-clamp-1">
                            {cat.name}
                          </span>
                          <span className="text-[11px] text-[#57534E] mt-0.5 tabular-nums">
                            {toPersianDigits(cat.product_count)} محصول
                          </span>
                        </Link>
                      </RevealOnScroll>
                    );
                  })}
                </div>
              </section>
            );
          }

          case "BESTSELLERS": {
            if (!home.bestsellers.length) return null;
            return (
              <section key={section.id} className="max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
                <RevealOnScroll>
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div>
                      <h2 className="heading-accent font-display text-[clamp(1.35rem,4.5vw,1.95rem)] text-[#1C1917] leading-tight">
                        {section.title}
                      </h2>
                      {section.subtitle && (
                        <p className="text-xs sm:text-sm text-[#57534E] mt-1">{section.subtitle}</p>
                      )}
                    </div>
                    <Link
                      href="/shop?sort=bestseller"
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1F3A2E] hover:underline whitespace-nowrap"
                    >
                      مشاهده بیشتر
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </RevealOnScroll>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
                  {home.bestsellers.map((p, idx) => (
                    <RevealOnScroll key={p.id} delayMs={STAGGER_DELAYS[idx] ?? 0}>
                      <ProductCard product={p} />
                    </RevealOnScroll>
                  ))}
                </div>
              </section>
            );
          }

          case "NEW_ARRIVALS": {
            if (!home.new_arrivals.length) return null;
            return (
              <section key={section.id} className="max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
                <RevealOnScroll>
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div>
                      <h2 className="heading-accent font-display text-[clamp(1.35rem,4.5vw,1.95rem)] text-[#1C1917] leading-tight">
                        {section.title}
                      </h2>
                      {section.subtitle && (
                        <p className="text-xs sm:text-sm text-[#57534E] mt-1">{section.subtitle}</p>
                      )}
                    </div>
                    <Link
                      href="/shop?sort=newest"
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1F3A2E] hover:underline whitespace-nowrap"
                    >
                      مشاهده همه
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </RevealOnScroll>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
                  {home.new_arrivals.map((p, idx) => (
                    <RevealOnScroll key={p.id} delayMs={STAGGER_DELAYS[idx] ?? 0}>
                      <ProductCard product={p} />
                    </RevealOnScroll>
                  ))}
                </div>
              </section>
            );
          }

          case "SPECIAL_OFFERS": {
            if (!home.special_offers.length) return null;
            return (
              <section key={section.id} className="bg-[#F2ECE1] py-12 md:py-16 border-y border-[#E5DDD0]">
                <div className="max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
                  <RevealOnScroll>
                    <div className="flex items-end justify-between gap-4 mb-6">
                      <div>
                        <h2 className="heading-accent font-display text-[clamp(1.35rem,4.5vw,1.95rem)] text-[#1F3A2E] leading-tight">
                          {section.title}
                        </h2>
                        {section.subtitle && (
                          <p className="text-xs sm:text-sm text-[#57534E] mt-1">{section.subtitle}</p>
                        )}
                      </div>
                      <Link
                        href="/shop?featured=true"
                        className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1F3A2E] hover:underline whitespace-nowrap"
                      >
                        مشاهده ویژه
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </RevealOnScroll>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
                    {home.special_offers.map((p, idx) => (
                      <RevealOnScroll key={p.id} delayMs={STAGGER_DELAYS[idx] ?? 0}>
                        <ProductCard product={p} />
                      </RevealOnScroll>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "BRAND_STORY": {
            return (
              <section key={section.id} className="max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
                <RevealOnScroll>
                  <div className="text-center max-w-2xl mx-auto mb-8">
                    <h2 className="font-display text-[clamp(1.45rem,4.8vw,2.1rem)] text-[#1C1917]">
                      {section.title}
                    </h2>
                    {section.subtitle && (
                      <p className="text-xs sm:text-sm text-[#57534E] mt-1.5">{section.subtitle}</p>
                    )}
                  </div>
                </RevealOnScroll>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <RevealOnScroll delayMs={0}>
                    <div className="bg-white rounded-2xl border border-[#E5DDD0] p-6 space-y-2.5 card-hover h-full">
                      <div className="w-11 h-11 rounded-xl bg-[#E8F0EC] text-[#1F3A2E] flex items-center justify-center">
                        <PackageCheck className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-base text-[#1C1917]">تازگی و بسته‌بندی بهداشتی</h3>
                      <p className="text-sm text-[#57534E] leading-relaxed">
                        تمامی خوراکی‌ها پیش از ارسال کنترل کیفیت شده و در بسته‌بندی ایمن و استاندارد آماده می‌شوند.
                      </p>
                    </div>
                  </RevealOnScroll>
                  <RevealOnScroll delayMs={70}>
                    <div className="bg-white rounded-2xl border border-[#E5DDD0] p-6 space-y-2.5 card-hover h-full">
                      <div className="w-11 h-11 rounded-xl bg-[#FBF3E4] text-[#8A5A12] flex items-center justify-center">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-base text-[#1C1917]">رزرو واقعی موجودی هنگام خرید</h3>
                      <p className="text-sm text-[#57534E] leading-relaxed">
                        با افزودن کالا به سبد خرید، موجودی آن به مدت{" "}
                        {formatReservationDuration(settings?.cart_reservation_minutes)} برای شما محفوظ می‌ماند.
                      </p>
                    </div>
                  </RevealOnScroll>
                  <RevealOnScroll delayMs={135}>
                    <div className="bg-white rounded-2xl border border-[#E5DDD0] p-6 space-y-2.5 card-hover h-full">
                      <div className="w-11 h-11 rounded-xl bg-[#E8F0EC] text-[#1F3A2E] flex items-center justify-center">
                        <Truck className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-base text-[#1C1917]">ارسال سریع پست پیشتاز</h3>
                      <p className="text-sm text-[#57534E] leading-relaxed">
                        ارسال منظم از مهاباد به داخل شهر و سراسر ایران همراه با ثبت کد رهگیری پستی در حساب کاربری.
                      </p>
                    </div>
                  </RevealOnScroll>
                </div>
              </section>
            );
          }

          case "SHIPPING_INFO": {
            return (
              <section key={section.id} className="max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
                <RevealOnScroll>
                  <div className="rounded-3xl bg-[#1F3A2E] text-[#FAF7F2] p-7 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border border-white/10">
                    <div className="lg:col-span-8 space-y-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E2B86B]">
                        <Truck className="w-4 h-4" />
                        {settings?.shipping_method_title || "پست پیشتاز"} — پرداخت هزینه ارسال به‌صورت پس‌کرایه
                      </span>
                      <h2 className="font-display text-[clamp(1.35rem,4.5vw,2rem)]">{section.title}</h2>
                      <p className="text-sm text-[#FAF7F2]/85 leading-relaxed">
                        {settings?.shipping_description}
                      </p>
                    </div>
                    <div className="lg:col-span-4 bg-white/10 border border-white/15 rounded-2xl p-5 space-y-2 text-sm">
                      <p className="font-bold text-[#E2B86B]">نکته مهم برای مشتریان:</p>
                      <p className="text-xs text-[#FAF7F2]/90 leading-relaxed">
                        مبلغی که در سایت پرداخت می‌کنید صرفاً جمع قیمت محصولات است. هزینه ارسال پستی جداگانه و هنگام تحویل بسته به مأمور پست پرداخت می‌شود.
                      </p>
                    </div>
                  </div>
                </RevealOnScroll>
              </section>
            );
          }

          case "CONTACT_CHANNELS": {
            return (
              <section key={section.id} className="max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
                <RevealOnScroll>
                  <div className="bg-white rounded-3xl border border-[#E5DDD0] p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl text-[#1C1917]">{section.title}</h2>
                      <p className="text-sm text-[#57534E] mt-1">{settings?.address}</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <a
                        href={`tel:${settings?.phone || "09309717300"}`}
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#1F3A2E] text-white px-4 py-2.5 text-sm font-semibold"
                      >
                        <Phone className="w-4 h-4" />
                        {toPersianDigits(settings?.phone || "09309717300")}
                      </a>
                      <a
                        href={`https://wa.me/98${(settings?.whatsapp || "09309717141").replace(/^0/, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#E8F0EC] text-[#1F3A2E] px-4 py-2.5 text-sm font-semibold"
                      >
                        <MessageCircle className="w-4 h-4" />
                        واتساپ
                      </a>
                      <a
                        href={`https://instagram.com/${(settings?.instagram_handle || "_khoraki_buzhan").replace(/^@/, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#FBF3E4] text-[#8A5A12] px-4 py-2.5 text-sm font-semibold"
                      >
                        <AtSign className="w-4 h-4" />
                        {settings?.instagram_handle || "@_khoraki_buzhan"}
                      </a>
                    </div>
                  </div>
                </RevealOnScroll>
              </section>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}
