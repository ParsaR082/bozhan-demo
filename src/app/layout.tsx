import type { Metadata, Viewport } from "next";
import { Lalezar, Vazirmatn } from "next/font/google";
import "./globals.css";
import { apiFetch } from "@/lib/api";
import type { StoreBootstrap } from "@/types/api";
import { StoreProviders } from "@/components/providers/StoreProviders";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { SiteShell } from "@/components/layout/SiteShell";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-vazirmatn",
  display: "swap",
});

const lalezar = Lalezar({
  subsets: ["arabic", "latin"],
  weight: ["400"],
  variable: "--font-lalezar",
  display: "swap",
});

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('bozhan-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

async function fetchBootstrap(): Promise<StoreBootstrap | null> {
  try {
    return await apiFetch<StoreBootstrap>("/store/bootstrap/", { revalidate: 30 });
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const data = await fetchBootstrap();
  const title = data?.settings.default_meta_title || "فروشگاه بوژان | خوراکی‌های اصیل مهاباد";
  const description =
    data?.settings.default_meta_description ||
    "خرید آنلاین خوراکی‌ها و محصولات باکیفیت فروشگاه بوژان مهاباد با ارسال پست پیشتاز پس‌کرایه به سراسر ایران.";

  return {
    title: {
      default: title,
      template: `%s | ${data?.settings.store_name || "فروشگاه بوژان"}`,
    },
    description,
    openGraph: {
      type: "website",
      locale: "fa_IR",
      title,
      description,
      siteName: data?.settings.store_name || "فروشگاه بوژان",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F5F2" },
    { media: "(prefers-color-scheme: dark)", color: "#1A2018" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const bootstrap = await fetchBootstrap();

  return (
    <html
      lang="fa"
      dir="rtl"
      suppressHydrationWarning
      className={`${vazirmatn.variable} ${lalezar.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased min-h-dvh flex flex-col">
        <ThemeProvider>
          <StoreProviders initialBootstrap={bootstrap}>
            <SiteShell>{children}</SiteShell>
          </StoreProviders>
        </ThemeProvider>
      </body>
    </html>
  );
}
