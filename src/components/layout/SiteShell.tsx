"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User as UserIcon,
  Menu,
  X,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  Home,
  Store,
  PackageSearch,
  LayoutGrid,
  ChevronDown,
  ArrowLeft,
  Sparkles,
  Flame,
  Sun,
  Moon,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProviders";
import { useTheme } from "@/components/providers/ThemeProvider";
import { formatCountdown, resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { CartDrawer } from "@/components/shared/CartDrawer";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { bootstrap, user, cart, remainingSeconds, setCartDrawerOpen } = useStore();
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const catMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCatMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (catMenuRef.current && !catMenuRef.current.contains(e.target as Node)) {
        setCatMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setCatMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  // Admin panel has its own dedicated shell
  if (pathname?.startsWith("/admin")) {
    return <>{children}</>;
  }

  const settings = bootstrap?.settings;
  const categories = bootstrap?.categories || [];
  const headerNav = (bootstrap?.header_navigation || []).filter((n) => n.url !== "/about");
  const footerNav = (bootstrap?.footer_navigation || []).filter((n) => n.url !== "/about");
  const socialLinks = bootstrap?.social_links || [];

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/shop?q=${encodeURIComponent(q)}`);
      setMobileMenuOpen(false);
    } else {
      router.push("/shop");
    }
  }

  return (
    <>
      {/* 1. Announcement Bar (from DB StoreSettings) */}
      {settings?.announcement_enabled && settings.announcement_text && (
        <div className="w-full bg-[#1F3A2E] text-[#FAF7F2] text-[clamp(0.7rem,2.8vw,0.825rem)] py-2 px-[4vw] sm:px-6 text-center safe-top">
          <div className="max-w-7xl mx-auto break-words">
            <span>{settings.announcement_text}</span>
          </div>
        </div>
      )}

      {/* 2. Main Sticky Header */}
      <header className="sticky top-0 z-40 w-full bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E5DDD0]">
        <div className="w-full max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8">
          {/* Top Row: Logo, Search, Actions */}
          <div className="min-h-[3.75rem] md:min-h-[4.5rem] py-2 flex items-center justify-between gap-2 md:gap-6 min-w-0">
            {/* Mobile Menu Trigger + Brand */}
            <div className="flex items-center gap-2 min-w-0 shrink">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden btn-press p-2 rounded-xl text-[#1C1917] hover:bg-[#F2ECE1] cursor-pointer shrink-0"
                aria-label="منو"
              >
                <Menu className="w-5 h-5" />
              </button>

              <Link href="/" className="flex items-center gap-2 min-w-0 group">
                <span className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#1F3A2E] text-[#FAF7F2] flex items-center justify-center font-display text-xl md:text-2xl shadow-xs shrink-0 transition-transform duration-200 group-hover:scale-105">
                  ب
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="font-display text-[clamp(1.05rem,4.2vw,1.45rem)] text-[#1F3A2E] leading-none truncate">
                    {settings?.store_name || "فروشگاه بوژان"}
                  </span>
                  <span className="hidden sm:block text-[11px] text-[#57534E] truncate mt-0.5">
                    خوراکی‌های اصیل مهاباد
                  </span>
                </div>
              </Link>
            </div>

            {/* Desktop Search */}
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl">
              <div className="relative w-full">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در محصولات بوژان (شکلات، قهوه قزوان، عسل، آجیل...)"
                  enterKeyHint="search"
                  className="w-full h-11 pr-4 pl-12 rounded-xl bg-white border border-[#E5DDD0] text-sm text-[#1C1917] placeholder:text-[#57534E]/75 focus:outline-none focus:border-[#1F3A2E] transition-colors"
                />
                <button
                  type="submit"
                  aria-label="جستجو"
                  className="absolute left-1.5 top-1.5 h-8 w-9 rounded-lg bg-[#F2ECE1] text-[#1F3A2E] hover:bg-[#1F3A2E] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Right Actions: Theme Toggle, Admin, Account, Timed Cart */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
                title={theme === "dark" ? "حالت روشن" : "حالت تاریک"}
                className="btn-press inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-[#E5DDD0] text-[#1C1917] hover:border-[#C88A2E] cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="w-4 h-4 text-[#E0A44B]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#1F3A2E]" />
                )}
              </button>

              {user?.is_admin_panel_user && (
                <Link
                  href="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#FBF3E4] text-[#8A5A12] border border-[#EFE0C2] text-xs font-bold hover:bg-[#F5E6C8]"
                >
                  <ShieldCheck className="w-4 h-4" />
                  پنل مدیریت
                </Link>
              )}

              <Link
                href={user ? "/account" : "/login"}
                className="btn-press inline-flex items-center gap-2 h-10 px-3 rounded-xl bg-white border border-[#E5DDD0] text-sm font-medium text-[#1C1917] hover:border-[#1F3A2E]"
              >
                <UserIcon className="w-4 h-4 text-[#1F3A2E]" />
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {user ? user.full_name || "حساب من" : "ورود / ثبت‌نام"}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setCartDrawerOpen(true)}
                className="btn-press relative inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-[#1F3A2E] text-white text-sm font-semibold hover:bg-[#172C23] cursor-pointer"
                aria-label="باز کردن سبد خرید"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="tabular-nums font-bold">
                  {toPersianDigits(cart?.items_count || 0)}
                </span>
                {remainingSeconds > 0 && (cart?.items_count || 0) > 0 && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] bg-[#C88A2E] text-white px-2 py-0.5 rounded-lg tabular-nums">
                    <Clock className="w-3 h-3" />
                    {formatCountdown(remainingSeconds)}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* 3. Clean E-Commerce Desktop Navigation Bar (Mega-Menu Dropdown — ZERO Scrollbar) */}
          <nav
            aria-label="منوی اصلی و دسته‌بندی‌ها"
            className="hidden md:flex items-center justify-between h-12 border-t border-[#E5DDD0]/80 text-sm"
          >
            <div className="flex items-center gap-6">
              {/* Categories Mega-Menu Trigger */}
              <div
                ref={catMenuRef}
                className="relative"
                onMouseEnter={() => setCatMenuOpen(true)}
                onMouseLeave={() => setCatMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setCatMenuOpen((o) => !o)}
                  aria-expanded={catMenuOpen}
                  className={`btn-press inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    catMenuOpen
                      ? "bg-[#1F3A2E] text-white"
                      : "bg-[#F2ECE1] text-[#1F3A2E] hover:bg-[#E8F0EC]"
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span>دسته‌بندی محصولات</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      catMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Mega-Menu Dropdown Panel */}
                {catMenuOpen && (
                  <div className="bozhan-popover absolute right-0 top-full pt-2 z-50 w-[min(90vw,42rem)]">
                    <div className="bg-white rounded-2xl border border-[#E5DDD0] shadow-2xl p-4 space-y-4">
                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {categories.map((cat) => {
                          const img = resolveMediaUrl(cat.image);
                          return (
                            <Link
                              key={cat.id}
                              href={`/categories/${encodeURIComponent(cat.slug)}`}
                              onClick={() => setCatMenuOpen(false)}
                              className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#FAF7F2] border border-transparent hover:border-[#E5DDD0] transition-colors"
                            >
                              <div className="w-11 h-11 rounded-lg bg-[#F2ECE1] overflow-hidden shrink-0">
                                {img && (
                                  <img
                                    src={img}
                                    alt={cat.name}
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-xs text-[#1C1917] group-hover:text-[#1F3A2E] line-clamp-1">
                                  {cat.name}
                                </p>
                                <p className="text-[11px] text-[#57534E] tabular-nums mt-0.5">
                                  {toPersianDigits(cat.product_count)} محصول
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>

                      <div className="pt-3 border-t border-[#F2ECE1] flex items-center justify-between">
                        <span className="text-xs text-[#57534E]">
                          ارسال به سراسر ایران با پست پیشتاز (پس‌کرایه)
                        </span>
                        <Link
                          href="/shop"
                          onClick={() => setCatMenuOpen(false)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#1F3A2E] hover:underline"
                        >
                          مشاهده همه محصولات
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <span className="h-5 w-px bg-[#E5DDD0]" aria-hidden="true" />

              {/* Clean Top-Level Links */}
              <div className="flex items-center gap-5 text-[13px] font-semibold">
                <Link
                  href="/shop"
                  className={`nav-link-underline transition-colors ${
                    pathname === "/shop" ? "text-[#1F3A2E]" : "text-[#1C1917] hover:text-[#1F3A2E]"
                  }`}
                >
                  فروشگاه
                </Link>
                <Link
                  href="/shop?sort=bestseller"
                  className="nav-link-underline inline-flex items-center gap-1 text-[#57534E] hover:text-[#1F3A2E] transition-colors"
                >
                  <Flame className="w-3.5 h-3.5 text-[#C88A2E]" />
                  پرفروش‌ترین‌ها
                </Link>
                <Link
                  href="/shop?featured=true"
                  className="nav-link-underline inline-flex items-center gap-1 text-[#57534E] hover:text-[#1F3A2E] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C88A2E]" />
                  پیشنهادهای ویژه
                </Link>
                <Link
                  href="/track-order"
                  className={`nav-link-underline transition-colors ${
                    pathname === "/track-order" ? "text-[#1F3A2E]" : "text-[#57534E] hover:text-[#1F3A2E]"
                  }`}
                >
                  پیگیری سفارش
                </Link>
                <Link
                  href="/contact"
                  className={`nav-link-underline transition-colors ${
                    pathname === "/contact" ? "text-[#1F3A2E]" : "text-[#57534E] hover:text-[#1F3A2E]"
                  }`}
                >
                  تماس با ما
                </Link>
              </div>
            </div>

            {/* Far-left Phone Shortcut */}
            <a
              href={`tel:${settings?.phone || "09309717300"}`}
              className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1F3A2E] transition-colors tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#C88A2E]" />
              <span>پشتیبانی: {toPersianDigits(settings?.phone || "09309717300")}</span>
            </a>
          </nav>
        </div>
      </header>

      {/* Mobile Slide-over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#1C1917]/45 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-[min(85vw,20rem)] h-dvh bg-[#FAF7F2] shadow-2xl flex flex-col safe-top safe-bottom">
            <div className="px-5 py-4 bg-white border-b border-[#E5DDD0] flex items-center justify-between">
              <span className="font-extrabold text-[#1F3A2E]">
                {settings?.store_name || "فروشگاه بوژان"}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F2ECE1]"
                aria-label="بستن منو"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-[#E5DDD0]">
              <form onSubmit={handleSearch} className="relative">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی محصول..."
                  enterKeyHint="search"
                  className="w-full h-11 pr-3.5 pl-10 rounded-xl bg-white border border-[#E5DDD0] text-sm"
                />
                <button
                  type="submit"
                  className="absolute left-2 top-2.5 text-[#1F3A2E]"
                  aria-label="جستجو"
                >
                  <Search className="w-5 h-5" />
                </button>
              </form>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div>
                <p className="text-xs font-bold text-[#57534E] mb-2">دسته‌بندی محصولات</p>
                <div className="space-y-1">
                  <Link
                    href="/shop"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-xl font-semibold text-sm text-[#1F3A2E] bg-[#E8F0EC]"
                  >
                    مشاهده همه محصولات
                  </Link>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${encodeURIComponent(cat.slug)}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2.5 rounded-xl text-sm text-[#1C1917] hover:bg-[#F2ECE1]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="pt-3 border-t border-[#E5DDD0] space-y-1">
                {headerNav.map((item) => (
                  <Link
                    key={item.id}
                    href={item.url}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm text-[#57534E] hover:bg-[#F2ECE1]"
                  >
                    {item.label}
                  </Link>
                ))}
                {user?.is_admin_panel_user && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-xl text-sm font-bold text-[#8A5A12] bg-[#FBF3E4]"
                  >
                    ورود به پنل مدیریت
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-full overflow-x-clip pb-20 md:pb-0">{children}</main>

      {/* Footer (100% DB-backed contact info & links) */}
      <footer className="w-full max-w-full overflow-x-clip bg-[#1F3A2E] text-[#FAF7F2] mt-16 pb-24 md:pb-10">
        <div className="w-full max-w-7xl mx-auto px-[4vw] sm:px-6 lg:px-8 pt-12 pb-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#FAF7F2] text-[#1F3A2E] flex items-center justify-center font-extrabold text-lg">
                ب
              </span>
              <span className="font-extrabold text-lg">
                {settings?.store_name || "فروشگاه بوژان"}
              </span>
            </div>
            <p className="text-sm text-[#FAF7F2]/80 max-w-md leading-relaxed">
              {settings?.store_tagline}
            </p>
            <div className="pt-2 space-y-1.5 text-xs text-[#FAF7F2]/85">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#C88A2E] shrink-0 mt-0.5" />
                <span>{settings?.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#C88A2E] shrink-0" />
                <span>
                  تلفن: {toPersianDigits(settings?.phone || "09309717300")} | واتساپ:{" "}
                  {toPersianDigits(settings?.whatsapp || "09309717141")}
                </span>
              </p>
              <p className="text-[#FAF7F2]/70">
                مدیریت فروشگاه: {settings?.owner_name || "گلسان کاری"}
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-sm text-[#E2B86B] mb-3">دسترسی سریع</h3>
            <ul className="space-y-2 text-sm text-[#FAF7F2]/85">
              {footerNav.map((item) => (
                <li key={item.id}>
                  <Link href={item.url} className="hover:text-white transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-sm text-[#E2B86B] mb-3">راه‌های ارتباطی</h3>
            <ul className="space-y-2 text-sm text-[#FAF7F2]/85">
              {socialLinks.map((s) => (
                <li key={s.id}>
                  <a
                    href={s.url}
                    target={s.url.startsWith("http") ? "_blank" : undefined}
                    rel="noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl bg-white/10 p-3 text-xs text-[#FAF7F2]/90 leading-relaxed">
              ارسال با <strong>{settings?.shipping_method_title || "پست پیشتاز"}</strong> به سراسر
              ایران (هزینه ارسال به‌صورت پس‌کرایه هنگام تحویل).
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#FAF7F2]/70">
          <p>© {toPersianDigits(1405)} {settings?.store_name || "فروشگاه بوژان"} — تمامی حقوق محفوظ است.</p>
          <p>مهاباد و ارسال به سراسر ایران</p>
        </div>
      </footer>

      {/* Mobile Native-Feel Bottom Navigation Bar */}
      <nav
        aria-label="ناوبری موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5DDD0] safe-bottom"
      >
        <div className="grid grid-cols-4 h-14 text-[11px] font-medium">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-0.5 ${
              pathname === "/" ? "text-[#1F3A2E] font-bold" : "text-[#57534E]"
            }`}
          >
            <Home className="w-5 h-5" />
            <span>خانه</span>
          </Link>
          <Link
            href="/shop"
            className={`flex flex-col items-center justify-center gap-0.5 ${
              pathname?.startsWith("/shop") || pathname?.startsWith("/categories")
                ? "text-[#1F3A2E] font-bold"
                : "text-[#57534E]"
            }`}
          >
            <Store className="w-5 h-5" />
            <span>فروشگاه</span>
          </Link>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="relative flex flex-col items-center justify-center gap-0.5 text-[#57534E]"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" />
              {(cart?.items_count || 0) > 0 && (
                <span className="absolute -top-1.5 -left-2 min-w-[18px] h-[18px] rounded-full bg-[#C88A2E] text-white text-[10px] font-bold flex items-center justify-center px-1 tabular-nums">
                  {toPersianDigits(cart?.items_count || 0)}
                </span>
              )}
            </div>
            <span>سبد خرید</span>
          </button>
          <Link
            href={user ? "/account" : "/track-order"}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              pathname?.startsWith("/account") || pathname?.startsWith("/track-order")
                ? "text-[#1F3A2E] font-bold"
                : "text-[#57534E]"
            }`}
          >
            {user ? <UserIcon className="w-5 h-5" /> : <PackageSearch className="w-5 h-5" />}
            <span>{user ? "حساب من" : "پیگیری"}</span>
          </Link>
        </div>
      </nav>

      {/* Slide-Over Timed Cart Drawer */}
      <CartDrawer />
    </>
  );
}
