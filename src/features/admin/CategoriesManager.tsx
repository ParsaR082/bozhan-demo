"use client";

import React, { useState } from "react";
import { Plus, Pencil, Trash2, Save, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { resolveMediaUrl, toPersianDigits } from "@/lib/format";
import type { Category } from "@/types/api";

export function CategoriesManager({
  categories,
  onReload,
  toast,
}: {
  categories: Category[];
  onReload: () => Promise<void> | void;
  toast: (text: string, type?: "success" | "error" | "info") => void;
}) {
  const [creating, setCreating] = useState(false);
  const [newCat, setNewCat] = useState({
    name: "",
    slug: "",
    parent: "",
    description: "",
    sort_order: "0",
    is_active: true,
    is_featured: true,
  });
  const [newImage, setNewImage] = useState<File | null>(null);

  const [editing, setEditing] = useState<Category | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    slug: "",
    parent: "",
    description: "",
    sort_order: "0",
    is_active: true,
    is_featured: false,
    meta_title: "",
    meta_description: "",
  });
  const [editImage, setEditImage] = useState<File | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  function openEdit(cat: Category) {
    setEditing(cat);
    setEditForm({
      name: cat.name || "",
      slug: cat.slug || "",
      parent: cat.parent ? String(cat.parent) : "",
      description: cat.description || "",
      sort_order: String(cat.sort_order ?? 0),
      is_active: cat.is_active,
      is_featured: cat.is_featured,
      meta_title: cat.meta_title || "",
      meta_description: cat.meta_description || "",
    });
    setEditImage(null);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const fd = new FormData();
      fd.append("name", newCat.name.trim());
      fd.append("slug", newCat.slug.trim());
      if (newCat.parent) fd.append("parent", newCat.parent);
      fd.append("description", newCat.description.trim());
      fd.append("sort_order", newCat.sort_order || "0");
      fd.append("is_active", String(newCat.is_active));
      fd.append("is_featured", String(newCat.is_featured));
      if (newImage) fd.append("image", newImage);

      await apiFetch("/admin/categories/", {
        method: "POST",
        auth: true,
        body: fd,
      });
      toast("دسته‌بندی جدید ایجاد شد.", "success");
      setNewCat({
        name: "",
        slug: "",
        parent: "",
        description: "",
        sort_order: "0",
        is_active: true,
        is_featured: true,
      });
      setNewImage(null);
      await onReload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ایجاد دسته‌بندی", "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      const fd = new FormData();
      fd.append("name", editForm.name.trim());
      fd.append("slug", editForm.slug.trim());
      fd.append("parent", editForm.parent || "");
      fd.append("description", editForm.description.trim());
      fd.append("sort_order", editForm.sort_order || "0");
      fd.append("is_active", String(editForm.is_active));
      fd.append("is_featured", String(editForm.is_featured));
      fd.append("meta_title", editForm.meta_title.trim());
      fd.append("meta_description", editForm.meta_description.trim());
      if (editImage) fd.append("image", editImage);

      await apiFetch(`/admin/categories/${editing.id}/`, {
        method: "PATCH",
        auth: true,
        body: fd,
      });
      toast("تغییرات دسته‌بندی ذخیره شد.", "success");
      setEditing(null);
      await onReload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ویرایش دسته‌بندی", "error");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(cat: Category) {
    if (!window.confirm(`آیا از حذف دسته‌بندی «${cat.name}» مطمئن هستید؟`)) return;
    try {
      await apiFetch(`/admin/categories/${cat.id}/`, {
        method: "DELETE",
        auth: true,
      });
      toast("دسته‌بندی حذف شد.", "info");
      await onReload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در حذف دسته‌بندی", "error");
    }
  }

  return (
    <div className="space-y-6">
      {/* Create Form */}
      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#E5DDD0] p-5 space-y-4">
        <h2 className="font-bold text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-[#1F3A2E]" />
          افزودن دسته‌بندی جدید
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          <input
            required
            placeholder="نام دسته‌بندی (مثلاً بیسکویت و ویفر)"
            value={newCat.name}
            onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
          />
          <input
            required
            placeholder="اسلاگ (مثلاً biscuits-wafers)"
            value={newCat.slug}
            onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] font-mono text-xs"
          />
          <select
            value={newCat.parent}
            onChange={(e) => setNewCat({ ...newCat, parent: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
          >
            <option value="">بدون دسته والد (دسته اصلی)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            placeholder="توضیح کوتاه دسته‌بندی"
            value={newCat.description}
            onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
          />
          <input
            type="number"
            placeholder="ترتیب نمایش"
            value={newCat.sort_order}
            onChange={(e) => setNewCat({ ...newCat, sort_order: e.target.value })}
            className="h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]"
          />
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setNewImage(e.target.files?.[0] || null)}
            className="rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-1.5 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-semibold">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={newCat.is_active}
              onChange={(e) => setNewCat({ ...newCat, is_active: e.target.checked })}
              className="w-4 h-4 accent-[#1F3A2E]"
            />
            فعال در منو و فروشگاه
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={newCat.is_featured}
              onChange={(e) => setNewCat({ ...newCat, is_featured: e.target.checked })}
              className="w-4 h-4 accent-[#1F3A2E]"
            />
            نمایش در دسته‌بندی‌های منتخب صفحه اصلی
          </label>
        </div>
        <button
          type="submit"
          disabled={creating}
          className="btn-press px-5 py-2.5 rounded-xl bg-[#1F3A2E] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
        >
          {creating ? "در حال ثبت..." : "ایجاد دسته‌بندی"}
        </button>
      </form>

      {/* Categories Table */}
      <div className="bg-white rounded-2xl border border-[#E5DDD0] p-5 overflow-x-auto">
        <table className="w-full text-xs text-right">
          <thead className="border-b border-[#E5DDD0] text-[#57534E]">
            <tr>
              <th className="py-2">دسته‌بندی</th>
              <th className="py-2">اسلاگ</th>
              <th className="py-2">ترتیب</th>
              <th className="py-2">وضعیت</th>
              <th className="py-2">منتخب صفحه اصلی</th>
              <th className="py-2">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECE1]">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="py-3 font-bold text-[#1C1917]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-[#F2ECE1] overflow-hidden shrink-0">
                      {cat.image && (
                        <img
                          src={resolveMediaUrl(cat.image) || ""}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div>
                      <p>{cat.name}</p>
                      {cat.description && (
                        <p className="text-[11px] font-normal text-[#57534E] line-clamp-1">{cat.description}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-3 font-mono text-[#57534E]">{cat.slug}</td>
                <td className="py-3 tabular-nums">{toPersianDigits(cat.sort_order)}</td>
                <td className="py-3">
                  <span className={`px-2.5 py-0.5 rounded-full font-bold ${cat.is_active ? "bg-[#E8F0EC] text-[#1E6B4B]" : "bg-[#FEF2F2] text-[#B91C1C]"}`}>
                    {cat.is_active ? "فعال" : "غیرفعال"}
                  </span>
                </td>
                <td className="py-3">{cat.is_featured ? "بله" : "خیر"}</td>
                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E8F0EC] text-[#1F3A2E] font-bold hover:bg-[#1F3A2E] hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      ویرایش
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FEF2F2] text-[#B91C1C] font-bold hover:bg-[#B91C1C] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#1C1917]/50 backdrop-blur-[2px]" onClick={() => setEditing(null)} />
          <div className="relative z-10 w-full max-w-xl max-h-[90dvh] bg-white rounded-3xl border border-[#E5DDD0] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5DDD0] flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#1F3A2E]">ویرایش دسته‌بندی: {editing.name}</h3>
              <button type="button" onClick={() => setEditing(null)} className="p-2 rounded-xl hover:bg-[#F2ECE1] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">نام دسته‌بندی</label>
                  <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">اسلاگ</label>
                  <input required value={editForm.slug} onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] font-mono text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">دسته والد</label>
                  <select value={editForm.parent} onChange={(e) => setEditForm({ ...editForm, parent: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]">
                    <option value="">بدون دسته والد</option>
                    {categories.filter((c) => c.id !== editing.id).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">ترتیب نمایش</label>
                  <input type="number" value={editForm.sort_order} onChange={(e) => setEditForm({ ...editForm, sort_order: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">توضیحات</label>
                  <textarea rows={2} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="w-full p-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">تغییر تصویر دسته‌بندی (اختیاری)</label>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setEditImage(e.target.files?.[0] || null)} className="w-full rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">عنوان SEO</label>
                  <input value={editForm.meta_title} onChange={(e) => setEditForm({ ...editForm, meta_title: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">توضیحات SEO</label>
                  <input value={editForm.meta_description} onChange={(e) => setEditForm({ ...editForm, meta_description: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} className="w-4 h-4 accent-[#1F3A2E]" />
                  فعال
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={editForm.is_featured} onChange={(e) => setEditForm({ ...editForm, is_featured: e.target.checked })} className="w-4 h-4 accent-[#1F3A2E]" />
                  منتخب صفحه اصلی
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F2ECE1]">
                <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-[#E5DDD0] text-xs font-bold cursor-pointer">
                  انصراف
                </button>
                <button type="submit" disabled={savingEdit} className="btn-press inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1F3A2E] text-white text-xs font-bold cursor-pointer disabled:opacity-60">
                  <Save className="w-4 h-4" />
                  {savingEdit ? "در حال ذخیره..." : "ذخیره تغییرات"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
