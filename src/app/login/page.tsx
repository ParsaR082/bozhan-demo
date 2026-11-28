"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/components/providers/StoreProviders";
import type { User } from "@/types/api";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/account";
  const { loginWithTokens, toast } = useStore();

  const [mode, setMode] = useState<"password" | "otp">("password");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ access: string; refresh: string; user: User }>("/auth/login/", {
        method: "POST",
        body: JSON.stringify({ phone, password }),
      });
      await loginWithTokens(res.access, res.refresh, res.user);
      toast("خوش آمدید!", "success");
      router.push(res.user.is_admin_panel_user && nextUrl === "/account" ? "/admin" : nextUrl);
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ورود", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; dev_code?: string }>("/auth/otp/request/", {
        method: "POST",
        body: JSON.stringify({ phone, purpose: "LOGIN" }),
      });
      setOtpSent(true);
      setDevCodeHint(res.dev_code || null);
      toast(res.message, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ارسال کد", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ access: string; refresh: string; user: User }>("/auth/otp/verify/", {
        method: "POST",
        body: JSON.stringify({ phone, code: otpCode, purpose: "LOGIN" }),
      });
      await loginWithTokens(res.access, res.refresh, res.user);
      toast("ورود با موفقیت انجام شد.", "success");
      router.push(nextUrl);
    } catch (err) {
      toast(err instanceof Error ? err.message : "کد تأیید نامعتبر است", "error");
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
          <h1 className="text-xl font-extrabold text-[#1F3A2E]">ورود به حساب کاربری</h1>
          <p className="text-xs text-[#57534E]">با شماره موبایل و رمز عبور یا کد یکبارمصرف وارد شوید</p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F2ECE1] text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode("password")}
            className={`py-2 rounded-lg cursor-pointer ${
              mode === "password" ? "bg-white text-[#1F3A2E] shadow-xs" : "text-[#57534E]"
            }`}
          >
            ورود با رمز عبور
          </button>
          <button
            type="button"
            onClick={() => setMode("otp")}
            className={`py-2 rounded-lg cursor-pointer ${
              mode === "otp" ? "bg-white text-[#1F3A2E] shadow-xs" : "text-[#57534E]"
            }`}
          >
            ورود با کد پیامکی
          </button>
        </div>

        {mode === "password" ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">شماره موبایل</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09309717300"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">رمز عبور</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? "در حال ورود..." : "ورود به حساب"}
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">شماره موبایل</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09..."
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? "در حال ارسال..." : "دریافت کد یکبارمصرف"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {devCodeHint && (
              <div className="rounded-xl bg-[#FBF3E4] border border-[#EFE0C2] p-3 text-xs text-[#8A5A12]">
                کد آزمایشی محیط توسعه (Console SMS): <strong className="font-mono">{devCodeHint}</strong>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold mb-1.5">کد ۶ رقمی ارسال‌شده</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="------"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-center tracking-[0.4em] font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {loading ? "در حال بررسی..." : "تأیید و ورود"}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#F2ECE1] flex items-center justify-between text-xs">
          <Link href="/register" className="font-bold text-[#1F3A2E] hover:underline">
            حساب ندارید؟ ثبت‌نام
          </Link>
          <Link href="/forgot-password" className="text-[#57534E] hover:underline">
            فراموشی رمز عبور
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#57534E]">در حال بارگذاری...</div>}>
      <LoginFormContent />
    </Suspense>
  );
}
