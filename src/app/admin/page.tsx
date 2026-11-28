"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Receipt,
  Settings,
  Users,
  ShieldAlert,
  ArrowRight,
  Plus,
  Check,
  X,
  RefreshCw,
  Pencil,
  FolderTree,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/components/providers/StoreProviders";
import { formatJalaliDate, formatPriceToman, resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { ProductEditModal, type AdminProductFull } from "@/features/admin/ProductEditModal";
import { CategoriesManager } from "@/features/admin/CategoriesManager";
import type {
  Category,
  HomepageSection,
  OrderSummary,
  PaginatedResponse,
  PaymentProvider,
  StoreSettings,
} from "@/types/api";

type AdminTab =
  | "dashboard"
  | "products"
  | "categories"
  | "inventory"
  | "orders"
  | "receipts"
  | "settings"
  | "users"
  | "audit";

interface DashboardData {
  kpis: {
    new_orders: number;
    pending_payment_orders: number;
    pending_receipts: number;
    today_sales: number;
    month_sales: number;
    active_products: number;
    out_of_stock_variants: number;
    low_stock_variants: number;
  };
  sales_chart: { date: string; sales: number; orders: number }[];
  latest_orders: OrderSummary[];
}

type AdminProductRow = AdminProductFull;

interface AdminInventoryRow {
  id: number;
  product_name: string;
  variant_title: string;
  sku: string;
  price: number;
  stock_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  low_stock_threshold: number;
}

interface AdminReceiptRow {
  id: number;
  order_number: string;
  amount: number;
  customer_name: string;
  customer_phone: string;
  receipt_image: string;
  tracking_code: string;
  payer_note: string;
  submitted_at: string;
  review_status: string;
  review_status_display: string;
  rejection_reason: string;
}

interface AdminUserRow {
  id: number;
  phone: string;
  full_name: string;
  role: string;
  role_display: string;
  orders_count: number;
  created_at: string;
}

interface AuditRow {
  id: number;
  actor_name: string;
  action: string;
  target_model: string;
  target_id: string;
  summary: string;
  created_at: string;
}

const ORDER_STATUS_OPTIONS = [
  { value: "PENDING_PAYMENT", label: "در انتظار پرداخت" },
  { value: "AWAITING_RECEIPT_VERIFICATION", label: "در انتظار تأیید رسید" },
  { value: "PAID", label: "پرداخت‌شده" },
  { value: "CONFIRMED", label: "تأییدشده" },
  { value: "PREPARING", label: "در حال آماده‌سازی" },
  { value: "HANDED_TO_POST", label: "تحویل به پست" },
  { value: "SHIPPED", label: "ارسال‌شده" },
  { value: "DELIVERED", label: "تحویل‌شده" },
  { value: "CANCELLED", label: "لغوشده" },
];

export default function AdminPanelPage() {
  const { user, authLoading, toast } = useStore();
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [loading, setLoading] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [inventory, setInventory] = useState<AdminInventoryRow[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [receipts, setReceipts] = useState<AdminReceiptRow[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null);
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [providers, setProviders] = useState<PaymentProvider[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);

  // New Product form
  const [newProd, setNewProd] = useState({
    name: "",
    slug: "",
    category: "",
    short_description: "",
    initial_price: "",
    initial_stock: "10",
    initial_variant_title: "بسته استاندارد",
  });
  const [newProdImage, setNewProdImage] = useState<File | null>(null);
  const [editingProduct, setEditingProduct] = useState<AdminProductRow | null>(null);

  // Order status update modal state
  const [orderStatusDraft, setOrderStatusDraft] = useState<Record<number, { status: string; tracking: string }>>({});

  const loadTabData = useCallback(async (activeTab: AdminTab) => {
    setLoading(true);
    try {
      if (activeTab === "dashboard") {
        const d = await apiFetch<DashboardData>("/admin/dashboard/", { auth: true, cache: "no-store" });
        setDashboard(d);
      } else if (activeTab === "products") {
        const [pRes, cRes] = await Promise.all([
          apiFetch<PaginatedResponse<AdminProductRow>>("/admin/products/?page_size=50", { auth: true, cache: "no-store" }),
          apiFetch<Category[]>("/admin/categories/", { auth: true, cache: "no-store" }),
        ]);
        setProducts(pRes.results || []);
        setCategories(cRes || []);
      } else if (activeTab === "categories") {
        const cRes = await apiFetch<Category[]>("/admin/categories/", { auth: true, cache: "no-store" });
        setCategories(cRes || []);
      } else if (activeTab === "inventory") {
        const invRes = await apiFetch<PaginatedResponse<AdminInventoryRow>>("/admin/inventory/?page_size=60", { auth: true, cache: "no-store" });
        setInventory(invRes.results || []);
      } else if (activeTab === "orders") {
        const ordRes = await apiFetch<PaginatedResponse<OrderSummary>>("/admin/orders/?page_size=50", { auth: true, cache: "no-store" });
        setOrders(ordRes.results || []);
      } else if (activeTab === "receipts") {
        const recRes = await apiFetch<PaginatedResponse<AdminReceiptRow>>("/admin/receipts/?page_size=50", { auth: true, cache: "no-store" });
        setReceipts(recRes.results || []);
      } else if (activeTab === "settings") {
        const [sRes, secRes, provRes] = await Promise.all([
          apiFetch<StoreSettings>("/admin/settings/", { auth: true, cache: "no-store" }),
          apiFetch<HomepageSection[]>("/admin/homepage-sections/", { auth: true, cache: "no-store" }),
          apiFetch<{ providers: PaymentProvider[] }>("/payments/providers/", { cache: "no-store" }),
        ]);
        setStoreSettings(sRes);
        setSections(secRes || []);
        setProviders(provRes.providers || []);
      } else if (activeTab === "users") {
        const uRes = await apiFetch<PaginatedResponse<AdminUserRow>>("/admin/users/?page_size=50", { auth: true, cache: "no-store" });
        setUsers(uRes.results || []);
      } else if (activeTab === "audit") {
        const aRes = await apiFetch<PaginatedResponse<AuditRow>>("/admin/audit-logs/?page_size=50", { auth: true, cache: "no-store" });
        setAuditLogs(aRes.results || []);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در دریافت اطلاعات پنل", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (user?.is_admin_panel_user) {
      loadTabData(tab);
    }
  }, [user, tab, loadTabData]);

  if (authLoading) {
    return <div className="min-h-dvh flex items-center justify-center text-sm text-[#57534E]">در حال بررسی دسترسی...</div>;
  }

  if (!user || !user.is_admin_panel_user) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4 bg-[#FAF7F2]">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E5DDD0] p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#B91C1C] mx-auto" />
          <h1 className="text-xl font-extrabold">دسترسی محدود به مدیران فروشگاه بوژان</h1>
          <p className="text-sm text-[#57534E]">
            برای ورود به پنل مدیریت باید با حساب کاربری مدیر یا اپراتور وارد شوید.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/login?next=/admin" className="rounded-xl bg-[#1F3A2E] text-white px-5 py-2.5 text-sm font-bold">
              ورود مدیر
            </Link>
            <Link href="/" className="rounded-xl border border-[#E5DDD0] px-5 py-2.5 text-sm font-bold">
              بازگشت به فروشگاه
            </Link>
          </div>
        </div>
      </div>
    );
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch<AdminProductRow>("/admin/products/", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          name: newProd.name,
          slug: newProd.slug,
          category: Number(newProd.category),
          short_description: newProd.short_description,
          status: "PUBLISHED",
          initial_price: Number(newProd.initial_price),
          initial_stock: Number(newProd.initial_stock),
          initial_variant_title: newProd.initial_variant_title,
        }),
      });
      if (newProdImage) {
        const fd = new FormData();
        fd.append("product", String(created.id));
        fd.append("image", newProdImage);
        fd.append("alt_text", created.name);
        fd.append("is_primary", "true");
        await apiFetch("/admin/product-images/", { method: "POST", auth: true, body: fd });
      }
      toast("محصول جدید ایجاد شد و بلافاصله در فروشگاه نمایش داده می‌شود.", "success");
      setNewProd({
        name: "",
        slug: "",
        category: "",
        short_description: "",
        initial_price: "",
        initial_stock: "10",
        initial_variant_title: "بسته استاندارد",
      });
      setNewProdImage(null);
      loadTabData("products");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ایجاد محصول", "error");
    }
  }

  async function handleQuickPriceUpdate(variantId: number, currentPrice: number) {
    const raw = window.prompt("قیمت جدید به تومان را وارد کنید:", String(currentPrice));
    if (!raw || Number.isNaN(Number(raw))) return;
    try {
      await apiFetch(`/admin/variants/${variantId}/`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ price: Number(raw) }),
      });
      toast("قیمت محصول بروزرسانی شد.", "success");
      loadTabData("products");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در تغییر قیمت", "error");
    }
  }

  async function handleAdjustStock(inventoryId: number, movementType: "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT") {
    const label =
      movementType === "STOCK_IN"
        ? "تعداد ورود به انبار:"
        : movementType === "STOCK_OUT"
        ? "تعداد خروج از انبار:"
        : "موجودی کل جدید:";
    const qty = window.prompt(label);
    if (!qty || Number.isNaN(Number(qty))) return;
    const reason = window.prompt("علت تغییر موجودی:", "اصلاح موجودی توسط مدیر") || "";
    try {
      await apiFetch(`/admin/inventory/${inventoryId}/adjust/`, {
        method: "POST",
        auth: true,
        body: JSON.stringify({ movement_type: movementType, quantity: Number(qty), reason }),
      });
      toast("موجودی انبار با موفقیت بروزرسانی شد.", "success");
      loadTabData("inventory");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در تغییر موجودی", "error");
    }
  }

  async function handleUpdateOrderStatus(orderId: number, fallbackStatus: string, fallbackTracking: string) {
    const draft = orderStatusDraft[orderId] || { status: fallbackStatus, tracking: fallbackTracking };
    try {
      await apiFetch(`/admin/orders/${orderId}/status/`, {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          status: draft.status,
          postal_tracking_code: draft.tracking,
          note: "تغییر وضعیت از پنل مدیریت بوژان",
        }),
      });
      toast("وضعیت سفارش بروزرسانی شد و به مشتری اطلاع‌رسانی گردید.", "success");
      loadTabData("orders");
    } catch (err) {
      toast(err instanceof Error ? err.message : "تغییر وضعیت مجاز نیست", "error");
    }
  }

  async function handleReviewReceipt(receiptId: number, approve: boolean) {
    let rejection_reason = "";
    if (!approve) {
      rejection_reason = window.prompt("دلیل رد رسید را بنویسید (الزامی):") || "";
      if (!rejection_reason.trim()) return;
    }
    try {
      await apiFetch(`/admin/receipts/${receiptId}/review/`, {
        method: "POST",
        auth: true,
        body: JSON.stringify({ approve, rejection_reason }),
      });
      toast(approve ? "رسید تأیید و سفارش پرداخت‌شده شد." : "رسید رد شد و به مشتری اطلاع داده شد.", "success");
      loadTabData("receipts");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در بررسی رسید", "error");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!storeSettings) return;
    try {
      const updated = await apiFetch<StoreSettings>("/admin/settings/", {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(storeSettings),
      });
      setStoreSettings(updated);
      toast("تنظیمات فروشگاه ذخیره شد.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ذخیره تنظیمات", "error");
    }
  }

  async function handleToggleSection(sec: HomepageSection) {
    try {
      await apiFetch(`/admin/homepage-sections/${sec.id}/`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ is_enabled: !sec.is_enabled }),
      });
      setSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, is_enabled: !s.is_enabled } : s)));
      toast("وضعیت نمایش بخش صفحه اصلی تغییر کرد.", "success");
    } catch {
      toast("خطا در تغییر وضعیت بخش", "error");
    }
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "داشبورد", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "products", label: "محصولات", icon: <Package className="w-4 h-4" /> },
    { id: "categories", label: "دسته‌بندی‌ها", icon: <FolderTree className="w-4 h-4" /> },
    { id: "inventory", label: "موجودی انبار", icon: <Boxes className="w-4 h-4" /> },
    { id: "orders", label: "سفارش‌ها", icon: <ShoppingCart className="w-4 h-4" /> },
    { id: "receipts", label: "رسیدهای کارت‌به‌کارت", icon: <Receipt className="w-4 h-4" /> },
    { id: "settings", label: "تنظیمات و صفحه اصلی", icon: <Settings className="w-4 h-4" /> },
    { id: "users", label: "مشتریان و نقش‌ها", icon: <Users className="w-4 h-4" /> },
    { id: "audit", label: "لاگ ممیزی (Audit)", icon: <ShieldAlert className="w-4 h-4" /> },
  ];

  const maxChartSales = Math.max(1, ...(dashboard?.sales_chart.map((c) => c.sales) || [1]));

  return (
    <div className="min-h-dvh bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#1F3A2E] text-[#FAF7F2] p-4 flex flex-col shrink-0">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/15">
          <div className="space-y-1">
            <img src="/brand/logo-dark.png" alt="فروشگاه بوژان" className="h-9 w-auto object-contain" />
            <p className="text-[11px] text-[#E2B86B]">{user.full_name || user.phone}</p>
          </div>
          <Link href="/" className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1">
            فروشگاه
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                tab === item.id
                  ? "bg-[#C88A2E] text-white font-bold"
                  : "text-[#FAF7F2]/85 hover:bg-white/10"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
            {navItems.find((n) => n.id === tab)?.label}
          </h1>
          <button
            type="button"
            onClick={() => loadTabData(tab)}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E5DDD0] text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            بروزرسانی زنده
          </button>
        </div>

        {/* DASHBOARD TAB */}
        {tab === "dashboard" && dashboard && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "سفارش‌های جدید", val: toPersianDigits(dashboard.kpis.new_orders) },
                { label: "در انتظار پرداخت", val: toPersianDigits(dashboard.kpis.pending_payment_orders) },
                { label: "رسیدهای در انتظار بررسی", val: toPersianDigits(dashboard.kpis.pending_receipts) },
                { label: "فروش امروز", val: formatPriceToman(dashboard.kpis.today_sales) },
                { label: "فروش این ماه", val: formatPriceToman(dashboard.kpis.month_sales) },
                { label: "محصولات فعال", val: toPersianDigits(dashboard.kpis.active_products) },
                { label: "تنوع‌های ناموجود", val: toPersianDigits(dashboard.kpis.out_of_stock_variants) },
                { label: "تنوع‌های کم‌موجود", val: toPersianDigits(dashboard.kpis.low_stock_variants) },
              ].map((k, idx) => (
                <div key={idx} className="bg-white rounded-2xl border border-[#E5DDD0] p-4">
                  <p className="text-xs text-[#57534E]">{k.label}</p>
                  <p className="text-lg sm:text-xl font-extrabold text-[#1F3A2E] mt-1 tabular-nums">{k.val}</p>
                </div>
              ))}
            </div>

            {/* Real 14-day Sales Chart */}
            <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
              <h2 className="font-bold text-sm">نمودار فروش ۱۴ روز اخیر (داده‌های واقعی دیتابیس)</h2>
              <div className="h-44 flex items-end gap-2">
                {dashboard.sales_chart.map((bar) => {
                  const pct = Math.max(4, Math.round((bar.sales / maxChartSales) * 100));
                  return (
                    <div key={bar.date} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        title={`${bar.date}: ${formatPriceToman(bar.sales)} (${bar.orders} سفارش)`}
                        style={{ height: `${pct}%` }}
                        className="w-full max-w-[32px] rounded-t-lg bg-[#1F3A2E]/85 hover:bg-[#C88A2E] transition-colors"
                      />
                      <span className="text-[10px] text-[#57534E] font-mono">{bar.date.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Latest Orders */}
            <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-3">
              <h2 className="font-bold text-sm">آخرین سفارش‌ها</h2>
              {dashboard.latest_orders.length === 0 ? (
                <p className="text-xs text-[#57534E]">هنوز سفارشی ثبت نشده است.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right">
                    <thead className="border-b border-[#E5DDD0] text-[#57534E]">
                      <tr>
                        <th className="py-2">شماره سفارش</th>
                        <th className="py-2">گیرنده</th>
                        <th className="py-2">مبلغ اقلام</th>
                        <th className="py-2">وضعیت</th>
                        <th className="py-2">تاریخ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2ECE1]">
                      {dashboard.latest_orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 font-mono font-bold text-[#1F3A2E]">{o.order_number}</td>
                          <td className="py-2.5">{o.recipient_name} ({o.city})</td>
                          <td className="py-2.5 font-bold tabular-nums">{formatPriceToman(o.payable_amount)}</td>
                          <td className="py-2.5">{o.status_display}</td>
                          <td className="py-2.5 text-[#57534E]">{formatJalaliDate(o.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {tab === "products" && (
          <div className="space-y-6">
            <form onSubmit={handleCreateProduct} className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
              <h2 className="font-bold text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#1F3A2E]" />
                ایجاد محصول جدید
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input required placeholder="نام محصول" value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
                <input required placeholder="اسلاگ انگلیسی/فارسی (مثلاً pistachio-cream)" value={newProd.slug} onChange={(e) => setNewProd({ ...newProd, slug: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
                <select required value={newProd.category} onChange={(e) => setNewProd({ ...newProd, category: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm">
                  <option value="">انتخاب دسته‌بندی</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <input required type="number" placeholder="قیمت (تومان)" value={newProd.initial_price} onChange={(e) => setNewProd({ ...newProd, initial_price: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
                <input required type="number" placeholder="موجودی اولیه" value={newProd.initial_stock} onChange={(e) => setNewProd({ ...newProd, initial_stock: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
                <input placeholder="عنوان تنوع (مثلاً بسته ۳۰۰ گرمی)" value={newProd.initial_variant_title} onChange={(e) => setNewProd({ ...newProd, initial_variant_title: e.target.value })} className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
                <input placeholder="توضیح کوتاه محصول" value={newProd.short_description} onChange={(e) => setNewProd({ ...newProd, short_description: e.target.value })} className="sm:col-span-2 h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm" />
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setNewProdImage(e.target.files?.[0] || null)} className="rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-1.5 text-xs" />
              </div>
              <button type="submit" className="btn-press px-5 py-2.5 rounded-xl bg-[#1F3A2E] text-white text-xs font-bold cursor-pointer">
                ذخیره و انتشار محصول
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="border-b border-[#E5DDD0] text-[#57534E]">
                  <tr>
                    <th className="py-2">محصول</th>
                    <th className="py-2">دسته‌بندی</th>
                    <th className="py-2">تنوع‌ها و قیمت (کلیک برای ویرایش)</th>
                    <th className="py-2">فروش واقعی</th>
                    <th className="py-2">وضعیت</th>
                    <th className="py-2">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE1]">
                  {products.map((p) => {
                    const thumb = p.images?.find((i) => i.is_primary)?.image || p.images?.[0]?.image;
                    return (
                      <tr key={p.id}>
                        <td className="py-3 font-bold text-[#1C1917]">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-lg bg-[#F2ECE1] overflow-hidden shrink-0">
                              {thumb && (
                                <img
                                  src={resolveMediaUrl(thumb) || ""}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <span>{p.name}</span>
                          </div>
                        </td>
                        <td className="py-3 text-[#57534E]">{p.category_name}</td>
                        <td className="py-3 space-y-1">
                          {p.variants.map((v) => (
                            <div key={v.id} className="flex items-center gap-2">
                              <span>{v.title}:</span>
                              <button
                                type="button"
                                onClick={() => handleQuickPriceUpdate(v.id, v.price)}
                                className="font-bold text-[#1F3A2E] underline cursor-pointer tabular-nums"
                              >
                                {formatPriceToman(v.price)}
                              </button>
                              <span className="text-[#57534E] tabular-nums">(موجود: {toPersianDigits(v.available_quantity)})</span>
                            </div>
                          ))}
                        </td>
                        <td className="py-3 tabular-nums">{toPersianDigits(p.sales_count)}</td>
                        <td className="py-3">{p.status}</td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F0EC] text-[#1F3A2E] font-bold hover:bg-[#1F3A2E] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            ویرایش
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {editingProduct && (
              <ProductEditModal
                product={editingProduct}
                categories={categories}
                onClose={() => setEditingProduct(null)}
                onUpdated={() => loadTabData("products")}
                toast={toast}
              />
            )}
          </div>
        )}

        {/* CATEGORIES TAB */}
        {tab === "categories" && (
          <CategoriesManager
            categories={categories}
            onReload={() => loadTabData("categories")}
            toast={toast}
          />
        )}

        {/* INVENTORY TAB */}
        {tab === "inventory" && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="border-b border-[#E5DDD0] text-[#57534E]">
                <tr>
                  <th className="py-2">محصول / تنوع</th>
                  <th className="py-2">SKU</th>
                  <th className="py-2">موجودی کل</th>
                  <th className="py-2">رزرو فعال</th>
                  <th className="py-2">قابل فروش</th>
                  <th className="py-2">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE1]">
                {inventory.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 font-bold">{inv.product_name} — {inv.variant_title}</td>
                    <td className="py-3 font-mono">{inv.sku}</td>
                    <td className="py-3 tabular-nums">{toPersianDigits(inv.stock_quantity)}</td>
                    <td className="py-3 tabular-nums text-[#8A5A12]">{toPersianDigits(inv.reserved_quantity)}</td>
                    <td className={`py-3 font-bold tabular-nums ${inv.available_quantity === 0 ? "text-[#B91C1C]" : "text-[#1E6B4B]"}`}>
                      {toPersianDigits(inv.available_quantity)}
                    </td>
                    <td className="py-3 flex gap-1.5">
                      <button type="button" onClick={() => handleAdjustStock(inv.id, "STOCK_IN")} className="px-2.5 py-1 rounded-lg bg-[#E8F0EC] text-[#1F3A2E] font-bold cursor-pointer">+ ورود</button>
                      <button type="button" onClick={() => handleAdjustStock(inv.id, "STOCK_OUT")} className="px-2.5 py-1 rounded-lg bg-[#FEF2F2] text-[#B91C1C] font-bold cursor-pointer">- خروج</button>
                      <button type="button" onClick={() => handleAdjustStock(inv.id, "ADJUSTMENT")} className="px-2.5 py-1 rounded-lg bg-[#F2ECE1] text-[#1C1917] font-bold cursor-pointer">اصلاح</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E5DDD0] p-8 text-center text-sm text-[#57534E]">
                سفارشی ثبت نشده است.
              </div>
            ) : (
              orders.map((o) => {
                const draft = orderStatusDraft[o.id] || {
                  status: o.status,
                  tracking: o.postal_tracking_code || "",
                };
                return (
                  <div key={o.id} className="bg-white rounded-2xl border border-[#E5DDD0] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[#1F3A2E]">{o.order_number}</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F2ECE1] font-bold">{o.status_display}</span>
                      </div>
                      <p className="text-xs text-[#57534E]">
                        {o.recipient_name} — {o.province}، {o.city} | مبلغ: <strong>{formatPriceToman(o.payable_amount)}</strong> (پست پیشتاز پس‌کرایه)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setOrderStatusDraft((prev) => ({
                            ...prev,
                            [o.id]: { ...draft, status: e.target.value },
                          }))
                        }
                        className="h-9 px-2.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-xs"
                      >
                        {ORDER_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                      <input
                        placeholder="کد رهگیری پستی"
                        value={draft.tracking}
                        onChange={(e) =>
                          setOrderStatusDraft((prev) => ({
                            ...prev,
                            [o.id]: { ...draft, tracking: e.target.value },
                          }))
                        }
                        className="h-9 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(o.id, o.status, o.postal_tracking_code)}
                        className="btn-press h-9 px-4 rounded-xl bg-[#1F3A2E] text-white text-xs font-bold cursor-pointer"
                      >
                        ثبت تغییر
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* RECEIPTS TAB */}
        {tab === "receipts" && (
          <div className="space-y-3">
            {receipts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E5DDD0] p-8 text-center text-sm text-[#57534E]">
                هنوز رسید کارت‌به‌کارتی ارسال نشده است.
              </div>
            ) : (
              receipts.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl border border-[#E5DDD0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-[#1F3A2E]">{r.order_number}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FBF3E4] text-[#8A5A12] font-bold">{r.review_status_display}</span>
                    </div>
                    <p>مشتری: {r.customer_name} ({toPersianDigits(r.customer_phone)}) | مبلغ: <strong>{formatPriceToman(r.amount)}</strong></p>
                    {r.tracking_code && <p>شماره پیگیری: <span className="font-mono">{r.tracking_code}</span></p>}
                    <a
                      href={resolveMediaUrl(r.receipt_image) || "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-[#1F3A2E] underline font-bold"
                    >
                      مشاهده تصویر رسید
                    </a>
                  </div>
                  {r.review_status === "PENDING_REVIEW" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReviewReceipt(r.id, true)}
                        className="btn-press inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#1E6B4B] text-white text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        تأیید رسید
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewReceipt(r.id, false)}
                        className="btn-press inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        رد رسید
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* SETTINGS & HOMEPAGE TAB */}
        {tab === "settings" && storeSettings && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveSettings} className="lg:col-span-7 bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
              <h2 className="font-bold text-sm">تنظیمات اصلی فروشگاه، سبد زمان‌دار و کارت‌به‌کارت</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-xs font-bold mb-1">نام فروشگاه</label>
                  <input value={storeSettings.store_name} onChange={(e) => setStoreSettings({ ...storeSettings, store_name: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">مدت رزرو سبد خرید (دقیقه — ۱۴۴۰ = ۱ روز)</label>
                  <input type="number" min={5} max={10080} value={storeSettings.cart_reservation_minutes} onChange={(e) => setStoreSettings({ ...storeSettings, cart_reservation_minutes: Number(e.target.value) })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">شماره کارت کارت‌به‌کارت</label>
                  <input value={storeSettings.card_to_card_number} onChange={(e) => setStoreSettings({ ...storeSettings, card_to_card_number: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">نام صاحب حساب</label>
                  <input value={storeSettings.card_to_card_holder} onChange={(e) => setStoreSettings({ ...storeSettings, card_to_card_holder: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">متن نوار اطلاع‌رسانی بالای سایت</label>
                  <input value={storeSettings.announcement_text} onChange={(e) => setStoreSettings({ ...storeSettings, announcement_text: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">توضیح روش ارسال (پست پیشتاز پس‌کرایه)</label>
                  <textarea rows={3} value={storeSettings.shipping_description} onChange={(e) => setStoreSettings({ ...storeSettings, shipping_description: e.target.value })} className="w-full p-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
              </div>
              <button type="submit" className="btn-press px-6 py-2.5 rounded-xl bg-[#1F3A2E] text-white text-xs font-bold cursor-pointer">
                ذخیره تنظیمات
              </button>
            </form>

            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-3">
                <h2 className="font-bold text-sm">مدیریت بخش‌های صفحه اصلی</h2>
                {sections.map((s) => (
                  <label key={s.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#F2ECE1] last:border-0 cursor-pointer">
                    <span>{s.title}</span>
                    <input type="checkbox" checked={s.is_enabled} onChange={() => handleToggleSection(s)} className="w-4 h-4 accent-[#1F3A2E]" />
                  </label>
                ))}
              </div>

              <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-2.5">
                <h2 className="font-bold text-sm">وضعیت درگاه‌های پرداخت</h2>
                {providers.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[#F2ECE1] last:border-0">
                    <span className="font-semibold">{p.display_name}</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${p.is_available_for_checkout ? "bg-[#E8F0EC] text-[#1E6B4B]" : "bg-[#FBF3E4] text-[#8A5A12]"}`}>
                      {p.approval_status_display}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {tab === "users" && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="border-b border-[#E5DDD0] text-[#57534E]">
                <tr>
                  <th className="py-2">نام</th>
                  <th className="py-2">موبایل</th>
                  <th className="py-2">نقش</th>
                  <th className="py-2">تعداد سفارش</th>
                  <th className="py-2">عضویت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE1]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 font-bold">{u.full_name || "—"}</td>
                    <td className="py-2.5 font-mono">{u.phone}</td>
                    <td className="py-2.5">{u.role_display}</td>
                    <td className="py-2.5 tabular-nums">{toPersianDigits(u.orders_count)}</td>
                    <td className="py-2.5 text-[#57534E]">{formatJalaliDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* AUDIT TAB */}
        {tab === "audit" && (
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="border-b border-[#E5DDD0] text-[#57534E]">
                <tr>
                  <th className="py-2">عامل</th>
                  <th className="py-2">عملیات</th>
                  <th className="py-2">خلاصه</th>
                  <th className="py-2">زمان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE1]">
                {auditLogs.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 font-bold">{a.actor_name}</td>
                    <td className="py-2.5 font-mono">{a.action}</td>
                    <td className="py-2.5">{a.summary}</td>
                    <td className="py-2.5 text-[#57534E]">{formatJalaliDate(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
