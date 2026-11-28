"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/components/providers/StoreProviders";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useStore();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; dev_code?: string }>("/auth/otp/request/", {
        method: "POST",
        body: JSON.stringify({ phone, purpose: "PASSWORD_RESET" }),
      });
      setDevCodeHint(res.dev_code || null);
      setStep(2);
      toast(res.message, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در ارسال کد", "error");
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/auth/otp/verify/", {
        method: "POST",
        body: JSON.stringify({
          phone,
          code,
          purpose: "PASSWORD_RESET",
          new_password: newPassword,
        }),
      });
      toast("رمز عبور با موفقیت تغییر یافت. اکنون می‌توانید وارد شوید.", "success");
      router.push("/login");
    } catch (err) {
      toast(err instanceof Error ? err.message : "خطا در تغییر رمز عبور", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-[#E5DDD0] p-6 sm:p-8 space-y-6">
        <h1 className="text-xl font-extrabold text-[#1F3A2E] text-center">بازیابی رمز عبور</h1>

        {step === 1 ? (
          <form onSubmit={requestCode} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">شماره موبایل ثبت‌شده</label>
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
              className="btn-press w-full py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm cursor-pointer"
            >
              {loading ? "در حال ارسال..." : "ارسال کد بازیابی"}
            </button>
          </form>
        ) : (
          <form onSubmit={resetPassword} className="space-y-4">
            {devCodeHint && (
              <div className="rounded-xl bg-[#FBF3E4] border border-[#EFE0C2] p-3 text-xs text-[#8A5A12]">
                کد محیط توسعه: <strong className="font-mono">{devCodeHint}</strong>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold mb-1.5">کد ۶ رقمی</label>
              <input
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-center font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">رمز عبور جدید (حداقل ۸ کاراکتر)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm cursor-pointer"
            >
              {loading ? "در حال ثبت..." : "تغییر رمز عبور"}
            </button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link href="/login" className="text-[#57534E] hover:underline">
            بازگشت به صفحه ورود
          </Link>
        </div>
      </div>
    </div>
  );
}
