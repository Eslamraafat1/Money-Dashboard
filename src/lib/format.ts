import type { Currency, Lang } from "./types";
import { toDate } from "./dates";

const locale = (lang: Lang) => (lang === "ar" ? "ar-EG" : "en-US");

export interface MoneyOpts {
  /** number of fraction digits, or "auto" (0 when whole, else 2) */
  decimals?: number | "auto";
  signed?: boolean;
  compact?: boolean;
  /** hide the currency symbol */
  bare?: boolean;
}

export function formatNumber(n: number, lang: Lang, decimals = 0): string {
  return new Intl.NumberFormat(locale(lang), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatMoney(amount: number, currency: Currency, lang: Lang, o: MoneyOpts = {}): string {
  const { decimals = "auto", signed = false, compact = false, bare = false } = o;
  const abs = Math.abs(amount);
  let body: string;
  if (compact) {
    body = new Intl.NumberFormat(locale(lang), { notation: "compact", maximumFractionDigits: 1 }).format(abs);
  } else {
    const whole = Math.abs(abs - Math.round(abs)) < 0.005;
    const d = decimals === "auto" ? (whole ? 0 : 2) : decimals;
    body = formatNumber(abs, lang, d);
  }
  const sym =
    lang === "ar" ? (currency === "EGP" ? "ج.م" : "$") : currency === "EGP" ? "EGP" : "$";
  const sign = amount < 0 ? "−" : signed && amount > 0 ? "+" : "";
  if (bare) return `${sign}${body}`;
  if (lang === "ar") return `${sign}${body} ${sym}`;
  return currency === "USD" ? `${sign}${sym}${body}` : `${sign}${sym} ${body}`;
}

export function formatPercent(v: number, lang: Lang, decimals = 1, signed = false): string {
  const s = new Intl.NumberFormat(locale(lang), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(v));
  const sign = v < 0 ? "−" : signed && v > 0 ? "+" : "";
  return `${sign}${s}${lang === "ar" ? "٪" : "%"}`;
}

export type DateStyle = "short" | "medium" | "long" | "month" | "monthYear" | "weekday" | "dayMonth";
export function formatDate(iso: string, lang: Lang, style: DateStyle = "medium"): string {
  const d = toDate(iso);
  const opt: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    short: { day: "numeric", month: "numeric" },
    medium: { day: "numeric", month: "short", year: "numeric" },
    long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
    month: { month: "short" },
    monthYear: { month: "long", year: "numeric" },
    weekday: { weekday: "short" },
    dayMonth: { day: "numeric", month: "short" },
  };
  return new Intl.DateTimeFormat(locale(lang), { ...opt[style], timeZone: "UTC" }).format(d);
}

export function formatMonthKey(key: string, lang: Lang, style: "short" | "long" | "shortYear" = "short"): string {
  const d = new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1));
  const opt: Intl.DateTimeFormatOptions =
    style === "long"
      ? { month: "long", year: "numeric" }
      : style === "shortYear"
        ? { month: "short", year: "2-digit" }
        : { month: "short" };
  return new Intl.DateTimeFormat(locale(lang), { ...opt, timeZone: "UTC" }).format(d);
}

export function formatRelativeDay(iso: string, today: string, lang: Lang): string {
  const diff = Math.round((toDate(today).getTime() - toDate(iso).getTime()) / 86_400_000);
  return new Intl.RelativeTimeFormat(locale(lang), { numeric: "auto" }).format(-diff, "day");
}

export function maskNumber(n: string): string {
  return n.replace(/\d(?=(?:\s?\d){4})/g, "•");
}
