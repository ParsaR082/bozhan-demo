"use client";

import React, { useState } from "react";
import { PackageSearch, Truck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatJalaliDate, formatPriceToman } from "@/lib/format";

interface TrackResult {
  order_number: string;
  status: string;
  status_display: string;
  shipping_method_title: string;
  shipping_note: string;
  postal_tracking_code: string;
  payable_amount: number;
  created_at: string;
  status_history: { to_status_display: string; note: string; created_at: string }[];
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await apiFetch<TrackResult>(
        `/orders/track/?order_number=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`,
        { cache: "no-store" }
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "سفارشی با این مشخصات یافت نشد.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-[#E5DDD0] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F0EC] text-[#1F3A2E] flex items-center justify-center">
            <PackageSearch className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#1C1917]">پیگیری سفارش بوژان</h1>
            <p className="text-xs text-[#57534E]">شماره سفارش و شماره موبایل ثبت‌شده را وارد کنید</p>
          </div>
        </div>

        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="شماره سفارش (مثلاً BZH-261127-...)"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm font-mono"
          />
          <input
            required
            type="tel"
            placeholder="شماره موبایل (09...)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11 px-3.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-2 btn-press py-3 rounded-xl bg-[#1F3A2E] text-white font-bold text-sm cursor-pointer"
          >
            {loading ? "در حال جستجو..." : "استعلام وضعیت سفارش"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-xs text-[#B91C1C] font-semibold">
            {error}
          </div>
        )}

        {result && (
          <div className="pt-4 border-t border-[#F2ECE1] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono font-bold text-[#1F3A2E]">{result.order_number}</span>
              <span className="px-3.5 py-1 rounded-full bg-[#E8F0EC] text-[#1F3A2E] text-xs font-bold">
                {result.status_display}
              </span>
            </div>
            <div className="rounded-xl bg-[#F2ECE1] p-4 text-xs space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-[#1F3A2E]">
                <Truck className="w-4 h-4" />
                {result.shipping_method_title} (پس‌کرایه)
              </p>
              <p className="text-[#57534E]">{result.shipping_note}</p>
              <p>مبلغ اقلام: <strong>{formatPriceToman(result.payable_amount)}</strong></p>
              {result.postal_tracking_code && (
                <p className="text-[#1E6B4B] font-bold">
                  کد رهگیری پستی: <span className="font-mono">{result.postal_tracking_code}</span>
                </p>
              )}
            </div>
            <ol className="space-y-2 border-r-2 border-[#E5DDD0] pr-4 text-xs">
              {result.status_history.map((h, i) => (
                <li key={i}>
                  <strong>{h.to_status_display}</strong> — {formatJalaliDate(h.created_at)}
                  {h.note && <p className="text-[#57534E]">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
