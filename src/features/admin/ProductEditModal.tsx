"use client";

import React, { useState } from "react";
import { X, Upload, Trash2, Star, Plus, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { resolveMediaUrl, toPersianDigits } from "@/lib/format";
import type { Category } from "@/types/api";

export interface AdminVariantItem {
  id: number;
  title: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  weight_grams: number | null;
  is_default: boolean;
  is_active: boolean;
  current_stock: number;
  reserved_quantity: number;
  available_quantity: number;
}

export interface AdminImageItem {
  id: number;
  image: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
}

export interface AdminProductFull {
  id: number;
  name: string;
  slug: string;
  category: number;
  category_name: string;
  short_description: string;
  description: string;
  status: string;
  is_archived: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  sort_order: number;
  sales_count: number;
  meta_title: string;
  meta_description: string;
  variants: AdminVariantItem[];
  images: AdminImageItem[];
}

export function ProductEditModal({
  product,
  categories,
  onClose,
  onUpdated,
  toast,
}: {
  product: AdminProductFull;
  categories: Category[];
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
  toast: (text: string, type?: "success" | "error" | "info") => void;
}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: product.name || "",
    slug: product.slug || "",
    category: String(product.category || ""),
    short_description: product.short_description || "",
    description: product.description || "",
    status: product.status || "PUBLISHED",
    is_featured: product.is_featured,
    is_bestseller: product.is_bestseller,
    sort_order: product.sort_order || 0,
    meta_title: product.meta_title || "",
    meta_description: product.meta_description || "",
  });

  const [images, setImages] = useState<AdminImageItem[]>(product.images || []);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [variants, setVariants] = useState<AdminVariantItem[]>(product.variants || []);
  const [newVariant, setNewVariant] = useState({
    title: "",
    sku: "",
    price: "",
    compare_at_price: "",
    weight_grams: "",
    stock_quantity: "10",
  });
  const [addingVariant, setAddingVariant] = useState(false);

  async function refreshCurrentProduct() {
    const fresh = await apiFetch<AdminProductFull>(`/admin/products/${product.id}/`, {
      auth: true,
      cache: "no-store",
    });
    setImages(fresh.images || []);
    setVariants(fresh.variants || []);
    await onUpdated();
  }

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/admin/products/${product.id}/`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          ...form,
          category: Number(form.category),
          sort_order: Number(form.sort_order) || 0,
          is_archived: form.status === "ARCHIVED",
        }),
      });
      toast("مشخصات محصول با موفقیت ذخیره شد.", "success");
      await onUpdated();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ذخیره مشخصات محصول", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("product", String(product.id));
      fd.append("image", file);
      fd.append("alt_text", form.name || product.name);
      fd.append("is_primary", images.length === 0 ? "true" : "false");
      await apiFetch("/admin/product-images/", {
        method: "POST",
        auth: true,
        body: fd,
      });
      toast("تصویر جدید آپلود شد.", "success");
      await refreshCurrentProduct();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در آپلود تصویر", "error");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  }

  async function handleSetPrimaryImage(imgId: number) {
    try {
      await apiFetch(`/admin/product-images/${imgId}/`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ is_primary: true }),
      });
      toast("تصویر اصلی محصول تغییر کرد.", "success");
      await refreshCurrentProduct();
    } catch {
      toast("خطا در تغییر تصویر اصلی", "error");
    }
  }

  async function handleDeleteImage(imgId: number) {
    if (!window.confirm("آیا از حذف این تصویر مطمئن هستید؟")) return;
    try {
      await apiFetch(`/admin/product-images/${imgId}/`, {
        method: "DELETE",
        auth: true,
      });
      toast("تصویر حذف شد.", "info");
      await refreshCurrentProduct();
    } catch {
      toast("خطا در حذف تصویر", "error");
    }
  }

  async function handleSaveVariant(v: AdminVariantItem) {
    try {
      await apiFetch(`/admin/variants/${v.id}/`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          title: v.title,
          sku: v.sku,
          price: Number(v.price),
          compare_at_price: v.compare_at_price ? Number(v.compare_at_price) : null,
          weight_grams: v.weight_grams ? Number(v.weight_grams) : null,
          is_active: v.is_active,
        }),
      });
      toast(`تنوع «${v.title}» بروزرسانی شد.`, "success");
      await refreshCurrentProduct();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ویرایش تنوع", "error");
    }
  }

  async function handleAddVariant(e: React.FormEvent) {
    e.preventDefault();
    if (!newVariant.title.trim() || !newVariant.sku.trim() || !newVariant.price) return;
    setAddingVariant(true);
    try {
      await apiFetch("/admin/variants/", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          product: product.id,
          title: newVariant.title.trim(),
          sku: newVariant.sku.trim(),
          price: Number(newVariant.price),
          compare_at_price: newVariant.compare_at_price ? Number(newVariant.compare_at_price) : null,
          weight_grams: newVariant.weight_grams ? Number(newVariant.weight_grams) : null,
          stock_quantity: Number(newVariant.stock_quantity || 0),
          is_active: true,
        }),
      });
      toast("تنوع جدید اضافه شد.", "success");
      setNewVariant({
        title: "",
        sku: "",
        price: "",
        compare_at_price: "",
        weight_grams: "",
        stock_quantity: "10",
      });
      await refreshCurrentProduct();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در افزودن تنوع", "error");
    } finally {
      setAddingVariant(false);
    }
  }

  async function handleArchiveProduct() {
    if (!window.confirm("محصول آرشیو و از فروشگاه مخفی شود؟")) return;
    try {
      await apiFetch(`/admin/products/${product.id}/`, { method: "DELETE", auth: true });
      toast("محصول آرشیو شد.", "info");
      await onUpdated();
      onClose();
    } catch {
      toast("خطا در آرشیو محصول", "error");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-[#1C1917]/50 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative z-10 w-full max-w-4xl max-h-[92dvh] bg-[#FAF7F2] rounded-3xl border border-[#E5DDD0] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E5DDD0] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-extrabold text-base sm:text-lg text-[#1F3A2E]">
              ویرایش محصول: {product.name}
            </h2>
            <p className="text-xs text-[#57534E]">
              تغییرات مشخصات، تصاویر و قیمت‌ها بلافاصله در فروشگاه اعمال می‌شوند.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-[#F2ECE1] text-[#57534E] cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* 1. Core Product Info */}
          <form onSubmit={handleSaveDetails} className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
            <h3 className="font-bold text-sm text-[#1C1917]">۱. مشخصات اصلی و توضیحات</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              <div>
                <label className="block text-xs font-bold mb-1">نام محصول</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">اسلاگ (آدرس صفحه)</label>
                <input
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">دسته‌بندی</label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">وضعیت انتشار</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                >
                  <option value="PUBLISHED">منتشر شده (فعال در سایت)</option>
                  <option value="DRAFT">پیش‌نویس (مخفی)</option>
                  <option value="ARCHIVED">آرشیو شده</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1">توضیح کوتاه</label>
                <input
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1">توضیحات کامل محصول</label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">عنوان SEO (اختیاری)</label>
                <input
                  value={form.meta_title}
                  onChange={(e) => setForm({ ...form, meta_title: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">ترتیب نمایش</label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1">توضیحات SEO (اختیاری)</label>
                <input
                  value={form.meta_description}
                  onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-semibold">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="w-4 h-4 accent-[#1F3A2E]"
                />
                نمایش در پیشنهادهای ویژه
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_bestseller}
                  onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })}
                  className="w-4 h-4 accent-[#1F3A2E]"
                />
                نمایش در پرفروش‌ها
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F2ECE1]">
              <button
                type="submit"
                disabled={saving}
                className="btn-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F3A2E] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? "در حال ذخیره..." : "ذخیره مشخصات محصول"}
              </button>
              <button
                type="button"
                onClick={handleArchiveProduct}
                className="text-xs font-bold text-[#B91C1C] hover:underline cursor-pointer"
              >
                آرشیو و مخفی کردن محصول
              </button>
            </div>
          </form>

          {/* 2. Product Images Management */}
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-sm text-[#1C1917]">۲. مدیریت تصاویر محصول</h3>
              <label className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E8F0EC] text-[#1F3A2E] text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                {uploadingImg ? "در حال آپلود..." : "آپلود تصویر جدید"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingImg}
                  onChange={handleUploadImage}
                  className="hidden"
                />
              </label>
            </div>

            {images.length === 0 ? (
              <p className="text-xs text-[#57534E] py-4 text-center bg-[#FAF7F2] rounded-xl">
                هنوز تصویری برای این محصول ثبت نشده است.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className={`rounded-2xl border overflow-hidden bg-[#FAF7F2] flex flex-col ${
                      img.is_primary ? "border-[#1F3A2E] ring-2 ring-[#1F3A2E]/20" : "border-[#E5DDD0]"
                    }`}
                  >
                    <div className="aspect-square bg-[#F2ECE1] relative">
                      <img
                        src={resolveMediaUrl(img.image) || ""}
                        alt={img.alt_text || product.name}
                        className="w-full h-full object-cover"
                      />
                      {img.is_primary && (
                        <span className="absolute top-2 right-2 text-[10px] font-bold bg-[#1F3A2E] text-white px-2 py-0.5 rounded-full">
                          تصویر اصلی
                        </span>
                      )}
                    </div>
                    <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                      {!img.is_primary ? (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryImage(img.id)}
                          className="inline-flex items-center gap-1 text-[#1F3A2E] font-bold hover:underline cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          اصلی کن
                        </button>
                      ) : (
                        <span className="text-[#1E6B4B] font-semibold">اصلی</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(img.id)}
                        className="p-1 text-[#57534E] hover:text-[#B91C1C] cursor-pointer"
                        aria-label="حذف تصویر"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Variants & Pricing Management */}
          <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
            <h3 className="font-bold text-sm text-[#1C1917]">۳. تنوع‌ها و قیمت‌گذاری</h3>
            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div key={v.id} className="rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                    <div>
                      <label className="block font-bold mb-1">عنوان تنوع</label>
                      <input
                        value={v.title}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">کد کالا (SKU)</label>
                      <input
                        value={v.sku}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, sku: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">قیمت فروش (تومان)</label>
                      <input
                        type="number"
                        value={v.price}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, price: Number(e.target.value) } : item))
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">قیمت قبل تخفیف (اختیاری)</label>
                      <input
                        type="number"
                        value={v.compare_at_price ?? ""}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, compare_at_price: e.target.value ? Number(e.target.value) : null }
                                : item
                            )
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#57534E] tabular-nums">
                      موجودی قابل فروش: <strong>{toPersianDigits(v.available_quantity)}</strong> (کل: {toPersianDigits(v.current_stock)} | رزرو: {toPersianDigits(v.reserved_quantity)})
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={v.is_active}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, is_active: e.target.checked } : item))
                            )
                          }
                          className="accent-[#1F3A2E]"
                        />
                        فعال
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSaveVariant(v)}
                        className="btn-press px-3.5 py-1.5 rounded-lg bg-[#1F3A2E] text-white font-bold cursor-pointer"
                      >
                        ذخیره تنوع
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Add New Variant */}
            <form onSubmit={handleAddVariant} className="pt-3 border-t border-[#F2ECE1] space-y-2.5">
              <p className="text-xs font-bold text-[#1F3A2E] flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" />
                افزودن تنوع / وزن جدید
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <input
                  required
                  placeholder="عنوان (مثلاً ۵۰۰ گرمی)"
                  value={newVariant.title}
                  onChange={(e) => setNewVariant({ ...newVariant, title: e.target.value })}
                  className="h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2]"
                />
                <input
                  required
                  placeholder="SKU یکتا"
                  value={newVariant.sku}
                  onChange={(e) => setNewVariant({ ...newVariant, sku: e.target.value })}
                  className="h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] font-mono"
                />
                <input
                  required
                  type="number"
                  placeholder="قیمت (تومان)"
                  value={newVariant.price}
                  onChange={(e) => setNewVariant({ ...newVariant, price: e.target.value })}
                  className="h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2]"
                />
                <input
                  type="number"
                  placeholder="موجودی اولیه"
                  value={newVariant.stock_quantity}
                  onChange={(e) => setNewVariant({ ...newVariant, stock_quantity: e.target.value })}
                  className="h-9 px-2.5 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2]"
                />
                <button
                  type="submit"
                  disabled={addingVariant}
                  className="btn-press h-9 rounded-lg bg-[#C88A2E] text-white font-bold cursor-pointer"
                >
                  {addingVariant ? "..." : "افزودن تنوع"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
