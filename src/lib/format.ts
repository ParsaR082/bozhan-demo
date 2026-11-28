const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatPriceToman(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return "۰ تومان";
  const formatted = new Intl.NumberFormat("fa-IR").format(Math.round(amount));
  return `${formatted} تومان`;
}

export function formatJalaliDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hours > 0) {
    return `${toPersianDigits(String(hours).padStart(2, "0"))}:${toPersianDigits(String(mins).padStart(2, "0"))}:${toPersianDigits(String(secs).padStart(2, "0"))}`;
  }
  return `${toPersianDigits(String(mins).padStart(2, "0"))}:${toPersianDigits(String(secs).padStart(2, "0"))}`;
}

export function formatReservationDuration(minutes: number | null | undefined): string {
  const m = minutes || 1440;
  if (m === 1440) return "۲۴ ساعت (۱ روز)";
  if (m % 60 === 0 && m >= 60) return `${toPersianDigits(m / 60)} ساعت`;
  return `${toPersianDigits(m)} دقیقه`;
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/")) {
    return url;
  }
  return `/${url}`;
}
