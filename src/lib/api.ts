import type { Cart, CartItem } from "@/types/api";
import {
  DEMO_ADDRESSES,
  DEMO_BANNERS,
  DEMO_CATEGORIES,
  DEMO_FOOTER_NAV,
  DEMO_HEADER_NAV,
  DEMO_PRODUCTS,
  DEMO_PROVIDERS,
  DEMO_SECTIONS,
  DEMO_SETTINGS,
  DEMO_SOCIAL_LINKS,
  DEMO_STATIC_PAGES,
  DEMO_USER,
  toProductSummary,
} from "./mockData";

const ACCESS_KEY = "bozhan_demo_access";
const REFRESH_KEY = "bozhan_demo_refresh";
const CART_TOKEN_KEY = "bozhan_demo_cart_token";
const CART_STORAGE_KEY = "bozhan_demo_cart_state";

export function getApiBase(): string {
  return "/demo-api";
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_KEY);
}

export function setAuthTokens(access: string, refresh: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_KEY, access);
  window.localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearAuthTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function getCartToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CART_TOKEN_KEY);
}

export function setCartToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CART_TOKEN_KEY, token);
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function normalizeFa(s: string): string {
  return (s || "")
    .replace(/[يی]/g, "ی")
    .replace(/[كک]/g, "ک")
    .replace(/\u200c/g, " ")
    .toLowerCase()
    .trim();
}

function buildEmptyCart(): Cart {
  return {
    id: 1,
    token: "demo-cart-token",
    status: "ACTIVE",
    expires_at: null,
    remaining_seconds: 0,
    reservation_minutes_setting: DEMO_SETTINGS.cart_reservation_minutes,
    items: [],
    items_count: 0,
    subtotal_amount: 0,
    shipping_info: {
      method: DEMO_SETTINGS.shipping_method_title,
      is_postpaid: true,
      shipping_cost_added_to_online_total: 0,
      note: "هزینه ارسال پست پیشتاز به‌صورت پس‌کرایه هنگام تحویل سفارش پرداخت می‌شود و به مبلغ پرداخت آنلاین اضافه نمی‌گردد.",
    },
  };
}

function loadDemoCart(): Cart {
  if (typeof window === "undefined") return buildEmptyCart();
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return buildEmptyCart();
    const parsed = JSON.parse(raw) as Cart;
    if (parsed.expires_at) {
      const rem = Math.max(0, Math.floor((new Date(parsed.expires_at).getTime() - Date.now()) / 1000));
      parsed.remaining_seconds = rem;
      if (rem === 0 && parsed.items.length > 0) {
        const empty = buildEmptyCart();
        saveDemoCart(empty);
        return empty;
      }
    }
    return parsed;
  } catch {
    return buildEmptyCart();
  }
}

function saveDemoCart(cart: Cart): Cart {
  cart.items_count = cart.items.reduce((acc, i) => acc + i.quantity, 0);
  cart.subtotal_amount = cart.items.reduce((acc, i) => acc + i.line_total, 0);
  if (cart.items.length === 0) {
    cart.expires_at = null;
    cart.remaining_seconds = 0;
  } else {
    if (!cart.expires_at) {
      const exp = new Date(Date.now() + DEMO_SETTINGS.cart_reservation_minutes * 60 * 1000);
      cart.expires_at = exp.toISOString();
    }
    cart.remaining_seconds = Math.max(
      0,
      Math.floor((new Date(cart.expires_at).getTime() - Date.now()) / 1000)
    );
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }
  return cart;
}

function findVariantById(variantId: number) {
  for (const p of DEMO_PRODUCTS) {
    const v = p.variants.find((x) => x.id === variantId);
    if (v) return { product: p, variant: v };
  }
  return null;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean; revalidate?: number | false } = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const [cleanPath, queryStr] = path.split("?");
  const params = new URLSearchParams(queryStr || "");
  const bodyObj =
    typeof options.body === "string"
      ? (() => {
          try {
            return JSON.parse(options.body);
          } catch {
            return {};
          }
        })()
      : {};

  // 1. Store bootstrap & homepage & static pages
  if (cleanPath === "/store/bootstrap/") {
    return {
      settings: DEMO_SETTINGS,
      header_navigation: DEMO_HEADER_NAV,
      footer_navigation: DEMO_FOOTER_NAV,
      social_links: DEMO_SOCIAL_LINKS,
      categories: DEMO_CATEGORIES,
    } as T;
  }

  if (cleanPath === "/store/homepage/") {
    const summaries = DEMO_PRODUCTS.map(toProductSummary);
    return {
      sections: DEMO_SECTIONS,
      banners: DEMO_BANNERS,
      featured_categories: DEMO_CATEGORIES.filter((c) => c.is_featured),
      bestsellers: summaries.filter((p) => p.is_bestseller),
      new_arrivals: summaries,
      special_offers: summaries.filter((p) => p.is_featured),
    } as T;
  }

  if (cleanPath.startsWith("/store/pages/")) {
    const slug = decodeURIComponent(cleanPath.replace("/store/pages/", "").replace(/\/$/, ""));
    const page = DEMO_STATIC_PAGES[slug];
    if (!page) throw new ApiError("صفحه یافت نشد.", 404);
    return page as T;
  }

  // 2. Catalog categories & products
  if (cleanPath === "/catalog/categories/") {
    return DEMO_CATEGORIES as T;
  }

  if (cleanPath.startsWith("/catalog/categories/")) {
    const slug = decodeURIComponent(cleanPath.replace("/catalog/categories/", "").replace(/\/$/, ""));
    const cat = DEMO_CATEGORIES.find((c) => c.slug === slug);
    if (!cat) throw new ApiError("دسته‌بندی یافت نشد.", 404);
    return cat as T;
  }

  if (cleanPath === "/catalog/products/") {
    let list = [...DEMO_PRODUCTS];
    const q = normalizeFa(params.get("q") || "");
    if (q) {
      list = list.filter((p) =>
        normalizeFa(`${p.name} ${p.short_description} ${p.description} ${p.category_name}`).includes(q)
      );
    }
    const category = params.get("category");
    if (category) {
      list = list.filter((p) => p.category_slug === category);
    }
    const minPrice = Number(params.get("min_price") || "0");
    if (minPrice > 0) list = list.filter((p) => p.min_price >= minPrice);
    const maxPrice = Number(params.get("max_price") || "0");
    if (maxPrice > 0) list = list.filter((p) => p.min_price <= maxPrice);
    if (params.get("in_stock") === "true") list = list.filter((p) => p.in_stock);
    if (params.get("featured") === "true") list = list.filter((p) => p.is_featured);

    const sort = params.get("sort") || "newest";
    if (sort === "cheapest") list.sort((a, b) => a.min_price - b.min_price);
    else if (sort === "expensive") list.sort((a, b) => b.min_price - a.min_price);
    else if (sort === "bestseller") list.sort((a, b) => b.sales_count - a.sales_count);

    const summaries = list.map(toProductSummary);
    return {
      count: summaries.length,
      next: null,
      previous: null,
      results: summaries,
    } as T;
  }

  if (cleanPath.startsWith("/catalog/products/")) {
    const slug = decodeURIComponent(cleanPath.replace("/catalog/products/", "").replace(/\/$/, ""));
    const prod = DEMO_PRODUCTS.find((p) => p.slug === slug);
    if (!prod) throw new ApiError("محصول یافت نشد.", 404);
    return prod as T;
  }

  // 3. Timed Cart (fully interactive in browser localStorage!)
  if (cleanPath === "/cart/") {
    if (method === "DELETE") {
      return saveDemoCart(buildEmptyCart()) as T;
    }
    return loadDemoCart() as T;
  }

  if (cleanPath === "/cart/items/" && method === "POST") {
    const cart = loadDemoCart();
    const found = findVariantById(Number(bodyObj.variant_id));
    if (!found) throw new ApiError("محصول موردنظر یافت نشد.", 404);
    const qty = Math.max(1, Number(bodyObj.quantity || 1));
    const existing = cart.items.find((i) => i.variant_id === found.variant.id);
    if (existing) {
      existing.quantity = Math.min(found.variant.available_quantity, existing.quantity + qty);
      existing.line_total = existing.quantity * existing.unit_price;
    } else {
      const newItem: CartItem = {
        id: Date.now(),
        variant_id: found.variant.id,
        variant_title: found.variant.title,
        sku: found.variant.sku,
        product_id: found.product.id,
        product_name: found.product.name,
        product_slug: found.product.slug,
        unit_price: found.variant.price,
        quantity: Math.min(found.variant.available_quantity, qty),
        line_total: Math.min(found.variant.available_quantity, qty) * found.variant.price,
        max_available: found.variant.available_quantity,
        image: found.product.primary_image,
      };
      cart.items.push(newItem);
    }
    return saveDemoCart(cart) as T;
  }

  if (cleanPath.startsWith("/cart/items/")) {
    const itemId = Number(cleanPath.replace("/cart/items/", "").replace(/\/$/, ""));
    const cart = loadDemoCart();
    if (method === "DELETE") {
      cart.items = cart.items.filter((i) => i.id !== itemId);
      return saveDemoCart(cart) as T;
    }
    if (method === "PATCH") {
      const qty = Number(bodyObj.quantity || 0);
      if (qty <= 0) {
        cart.items = cart.items.filter((i) => i.id !== itemId);
      } else {
        const target = cart.items.find((i) => i.id === itemId);
        if (target) {
          target.quantity = Math.min(target.max_available, qty);
          target.line_total = target.quantity * target.unit_price;
        }
      }
      return saveDemoCart(cart) as T;
    }
  }

  // 4. Payments & Demo Auth & Demo Checkout
  if (cleanPath === "/payments/providers/") {
    return {
      providers: DEMO_PROVIDERS,
      card_to_card_info: {
        card_number: DEMO_SETTINGS.card_to_card_number,
        holder_name: DEMO_SETTINGS.card_to_card_holder,
        bank_name: DEMO_SETTINGS.card_to_card_bank_name,
        shaba: DEMO_SETTINGS.card_to_card_shaba,
        instructions: DEMO_SETTINGS.card_to_card_instructions,
      },
    } as T;
  }

  if (cleanPath === "/auth/login/" || cleanPath === "/auth/register/" || cleanPath === "/auth/otp/verify/") {
    return {
      access: "demo-access-token",
      refresh: "demo-refresh-token",
      user: DEMO_USER,
    } as T;
  }

  if (cleanPath === "/auth/otp/request/") {
    return { message: "کد نمایشی ارسال شد (نسخه پیش‌نمایش).", dev_code: "123456" } as T;
  }

  if (cleanPath === "/auth/me/") {
    return DEMO_USER as T;
  }

  if (cleanPath === "/auth/addresses/") {
    return DEMO_ADDRESSES as T;
  }

  if (cleanPath === "/orders/checkout/" && method === "POST") {
    const cart = loadDemoCart();
    const orderNum = `BZH-DEMO-${Math.floor(1000 + Math.random() * 9000)}`;
    const subtotal = cart.subtotal_amount;
    saveDemoCart(buildEmptyCart());
    const payment = {
      id: "demo-payment-1",
      method: "CARD_TO_CARD",
      method_display: "کارت‌به‌کارت",
      amount: subtotal,
      status: "AWAITING_RECEIPT",
      status_display: "در انتظار ارسال رسید کارت‌به‌کارت",
      verified_at: null,
      receipt: null,
      created_at: new Date().toISOString(),
    };
    return {
      order: {
        id: 1,
        order_number: orderNum,
        status: "PENDING_PAYMENT",
        status_display: "در انتظار پرداخت (نسخه نمایشی)",
        recipient_name: DEMO_ADDRESSES[0].recipient_name,
        recipient_phone: DEMO_ADDRESSES[0].recipient_phone,
        province: DEMO_ADDRESSES[0].province,
        city: DEMO_ADDRESSES[0].city,
        full_address: DEMO_ADDRESSES[0].full_address,
        postal_code: DEMO_ADDRESSES[0].postal_code,
        shipping_method: "POST_PISHTAZ",
        shipping_method_title: "پست پیشتاز",
        shipping_payment_type: "COD_POSTPAID",
        shipping_note: "هزینه ارسال پست پیشتاز به‌صورت پس‌کرایه هنگام تحویل سفارش پرداخت می‌شود.",
        postal_tracking_code: "",
        subtotal_amount: subtotal,
        payable_amount: subtotal,
        items_count: cart.items_count,
        latest_payment: payment,
        items: [],
        status_history: [],
        payments: [payment],
        customer_note: "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      payment,
    } as T;
  }

  if (cleanPath.startsWith("/orders/")) {
    return { count: 0, next: null, previous: null, results: [] } as T;
  }

  if (cleanPath.startsWith("/notifications/")) {
    return { count: 0, next: null, previous: null, results: [] } as T;
  }

  // 5. Demo Admin Dashboard preview
  if (cleanPath === "/admin/dashboard/") {
    return {
      kpis: {
        new_orders: 4,
        pending_payment_orders: 2,
        pending_receipts: 1,
        today_sales: 2840000,
        month_sales: 46500000,
        active_products: DEMO_PRODUCTS.length,
        out_of_stock_variants: 0,
        low_stock_variants: 1,
      },
      sales_chart: Array.from({ length: 14 }).map((_, idx) => ({
        date: `2026-11-${String(14 + idx).padStart(2, "0")}`,
        sales: (idx % 4 + 1) * 1250000,
        orders: (idx % 3) + 1,
      })),
      latest_orders: [],
    } as T;
  }

  if (cleanPath === "/admin/products/") {
    return {
      count: DEMO_PRODUCTS.length,
      next: null,
      previous: null,
      results: DEMO_PRODUCTS.map((p) => ({
        ...p,
        is_archived: false,
        sort_order: p.id,
        variants: p.variants.map((v) => ({ ...v, current_stock: v.stock_quantity })),
      })),
    } as T;
  }

  if (cleanPath === "/admin/categories/") {
    return DEMO_CATEGORIES as T;
  }

  if (cleanPath === "/admin/settings/") {
    return DEMO_SETTINGS as T;
  }

  if (cleanPath === "/admin/homepage-sections/") {
    return DEMO_SECTIONS as T;
  }

  return { count: 0, next: null, previous: null, results: [] } as T;
}
