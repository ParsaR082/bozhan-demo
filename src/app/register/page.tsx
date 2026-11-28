"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/components/providers/StoreProviders";
import type { User } from "@/types/api";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/account";
  const { loginWithTokens, toast } = useStore();

  const [form, setForm] = useState({ full_name: "", phone: "", password: "", email: "" });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ access: string; refresh: string; user: User }>("/auth/register/", {
        method: "POST",
        body: JSON.stringify(form),
      });
      await loginWithTokens(res.access, res.refresh, res.user);
      toast("حساب کاربری شما با موفقیت ساخته شد.", "success");
      router.push(nextUrl);
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ثبت‌نام", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-[#E5DDD0] p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <img src="/brand/logo-light.png" alt="فروشگاه بوژان" className="h-12 w-auto object-contain mx-auto dark:hidden" />
          <img src="/brand/logo-dark.png" alt="فروشگاه بوژان" className="h-12 w-auto object-contain mx-auto hidden dark:block" />
          <h1 className="text-xl font-extrabold text-[#1F3A2E]">عضویت در فروشگاه بوژان</h1>
          <p className="text-xs text-[#57534E]">برای ثبت سفارش، ذخیره آدرس‌ها و پیگیری مرسوله ثبت‌نام کنید</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">نام و نام خانوادگی</label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">شماره موبایل</label>
            <input
              type="tel"
              required
              placeholder="09..."
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">رمز عبور (حداقل ۸ کاراکتر)</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">ایمیل (اختیاری)</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-press w-full py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            {loading ? "در حال ثبت‌نام..." : "ساخت حساب کاربری"}
          </button>
        </form>

        <div className="pt-4 border-t border-[#F2ECE1] text-center text-xs">
          <Link href="/login" className="font-bold text-[#1F3A2E] hover:underline">
            قبلاً ثبت‌نام کرده‌اید؟ ورود به حساب
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#57534E]">در حال بارگذاری...</div>}>
      <RegisterFormContent />
    </Suspense>
  );
}
