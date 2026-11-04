import type { AppData, Currency } from "@/lib/types";
import { EXPENSE_CATEGORIES } from "@/lib/types";
import { counts, convert, monthSummary, toEgp, txEgp } from "@/lib/finance";
import { monthKey, monthsBetween } from "@/lib/dates";
import { formatDate, formatMonthKey, formatMoney, formatPercent } from "@/lib/format";
import type { Lang } from "@/lib/types";

export type ReportType = "summary" | "income" | "expense" | "budget" | "accounts" | "categories";
export const REPORT_TYPES: ReportType[] = ["summary", "income", "expense", "budget", "accounts", "categories"];

export interface Report {
  columns: string[];
  /** formatted cells for preview */
  rows: string[][];
  /** raw cells for csv */
  raw: (string | number)[][];
  totals?: string[];
  highlights: { label: string; value: string }[];
  numericCols: number[];
}

interface Ctx {
  data: AppData;
  from: string;
  to: string;
  accountId: string;
  lang: Lang;
  currency: Currency;
  t: (k: string, p?: Record<string, string | number>) => string;
  pick: (en: string, ar?: string) => string;
}

export function buildReport(type: ReportType, c: Ctx): Report {
  const { data, from, to, accountId, lang, currency, t, pick } = c;
  const d = (egp: number) => convert(egp, "EGP", currency);
  const money = (egp: number) => formatMoney(d(egp), currency, lang, { decimals: 0 });
  const raw2 = (egp: number) => Math.round(d(egp) * 100) / 100;
  const txs = data.transactions.filter((x) => x.date >= from && x.date <= to && counts(x) && (accountId === "all" || x.accountId === accountId || x.toAccountId === accountId));
  const months = monthsBetween(monthKey(from), monthKey(to));
  const accName = (id: string) => {
    const a = data.accounts.find((x) => x.id === id);
    return a ? pick(a.name, a.ar?.name) : "";
  };

  if (type === "summary") {
    const rows = months.map((m) => ({ m, ...monthSummary(data, m, accountId === "all" ? undefined : accountId) }));
    const inc = rows.reduce((s, r) => s + r.income, 0);
    const out = rows.reduce((s, r) => s + r.expenses, 0);
    const saved = rows.reduce((s, r) => s + r.saved, 0);
    return {
      columns: [t("report.col.month"), t("dash.income"), t("dash.expenses"), t("an.net"), t("dash.savingsRate")],
      rows: rows.map((r) => [formatMonthKey(r.m, lang, "long"), money(r.income), money(r.expenses), money(r.net), formatPercent(r.savingsRate * 100, lang, 0)]),
      raw: rows.map((r) => [r.m, raw2(r.income), raw2(r.expenses), raw2(r.net), Math.round(r.savingsRate * 1000) / 10]),
      totals: [t("report.total"), money(inc), money(out), money(inc - out), formatPercent(inc ? (Math.max(0, saved) / inc) * 100 : 0, lang, 0)],
      highlights: [{ label: t("dash.income"), value: money(inc) }, { label: t("dash.expenses"), value: money(out) }, { label: t("an.net"), value: money(inc - out) }],
      numericCols: [1, 2, 3, 4],
    };
  }

  if (type === "income" || type === "expense") {
    const list = txs.filter((x) => x.type === type).sort((a, b) => (a.date < b.date ? -1 : 1));
    const total = list.reduce((s, x) => s + txEgp(x), 0);
    return {
      columns: [t("tx.date"), t("tx.merchant"), t("tx.category"), t("tx.account"), t("tx.amount")],
      rows: list.map((x) => [formatDate(x.date, lang, "medium"), pick(x.merchant, x.ar?.merchant), t(`cat.${x.category}`), accName(x.accountId), money(txEgp(x))]),
      raw: list.map((x) => [x.date, x.merchant, x.category, accName(x.accountId), raw2(txEgp(x))]),
      totals: ["", "", "", t("report.total"), money(total)],
      highlights: [{ label: t("report.total"), value: money(total) }, { label: t("tx.results"), value: String(list.length) }, { label: t("report.average"), value: money(list.length ? total / list.length : 0) }],
      numericCols: [4],
    };
  }

  if (type === "budget") {
    const n = months.length;
    const spendBy: Record<string, number> = {};
    txs.filter((x) => x.type === "expense").forEach((x) => (spendBy[x.category] = (spendBy[x.category] ?? 0) + txEgp(x)));
    const rows = data.budgets.map((b) => {
      const alloc = b.limit * n;
      const spent = spendBy[b.category] ?? 0;
      return { b, alloc, spent, rem: alloc - spent, pct: alloc ? spent / alloc : 0 };
    });
    const A = rows.reduce((s, r) => s + r.alloc, 0);
    const S = rows.reduce((s, r) => s + r.spent, 0);
    return {
      columns: [t("tx.category"), t("report.col.allocated"), t("budget.spent"), t("budget.remaining"), t("report.col.status")],
      rows: rows.map((r) => [t(`cat.${r.b.category}`), money(r.alloc), money(r.spent), money(r.rem), `${t(`budget.state.${r.pct >= 1 ? "over" : r.pct >= 0.8 ? "near" : "healthy"}`)} · ${formatPercent(r.pct * 100, lang, 0)}`]),
      raw: rows.map((r) => [r.b.category, raw2(r.alloc), raw2(r.spent), raw2(r.rem), Math.round(r.pct * 1000) / 10]),
      totals: [t("report.total"), money(A), money(S), money(A - S), formatPercent(A ? (S / A) * 100 : 0, lang, 0)],
      highlights: [{ label: t("budget.total"), value: money(A) }, { label: t("budget.spent"), value: money(S) }, { label: t("budget.used"), value: formatPercent(A ? (S / A) * 100 : 0, lang, 0) }],
      numericCols: [1, 2, 3],
    };
  }

  if (type === "accounts") {
    const accs = data.accounts.filter((a) => accountId === "all" || a.id === accountId);
    const rows = accs.map((a) => {
      let inflow = 0;
      let outflow = 0;
      for (const x of data.transactions) {
        if (x.date < from || x.date > to || !counts(x)) continue;
        if (x.type === "transfer") {
          if (x.accountId === a.id) outflow += x.amount + (x.fee ?? 0);
          else if (x.toAccountId === a.id) inflow += x.toAmount ?? 0;
        } else if (x.accountId === a.id) {
          const v = convert(x.amount, x.currency, a.currency);
          if (x.type === "income") inflow += v; else outflow += v;
        }
      }
      return { a, inflow, outflow };
    });
    const f = (n: number, c: Currency) => formatMoney(n, c, lang, { decimals: 0 });
    return {
      columns: [t("tx.account"), t("tx.currency"), t("an.inflow"), t("an.outflow"), t("account.available")],
      rows: rows.map((r) => [pick(r.a.name, r.a.ar?.name), r.a.currency, f(r.inflow, r.a.currency), f(r.outflow, r.a.currency), f(r.a.balance, r.a.currency)]),
      raw: rows.map((r) => [r.a.name, r.a.currency, Math.round(r.inflow * 100) / 100, Math.round(r.outflow * 100) / 100, r.a.balance]),
      highlights: [
        { label: t("an.inflow"), value: money(rows.reduce((s, r) => s + toEgp(r.inflow, r.a.currency), 0)) },
        { label: t("an.outflow"), value: money(rows.reduce((s, r) => s + toEgp(r.outflow, r.a.currency), 0)) },
        { label: t("nav.accounts"), value: String(rows.length) },
      ],
      numericCols: [2, 3, 4],
    };
  }

  // categories
  const spend: Record<string, { v: number; n: number }> = {};
  txs.filter((x) => x.type === "expense").forEach((x) => {
    const s = (spend[x.category] ??= { v: 0, n: 0 });
    s.v += txEgp(x);
    s.n += 1;
  });
  const total = Object.values(spend).reduce((s, x) => s + x.v, 0);
  const rows = EXPENSE_CATEGORIES.filter((k) => spend[k]).map((k) => ({ k, ...spend[k] })).sort((a, b) => b.v - a.v);
  return {
    columns: [t("tx.category"), t("report.col.count"), t("tx.amount"), t("report.col.share")],
    rows: rows.map((r) => [t(`cat.${r.k}`), String(r.n), money(r.v), formatPercent((r.v / (total || 1)) * 100, lang, 1)]),
    raw: rows.map((r) => [r.k, r.n, raw2(r.v), Math.round((r.v / (total || 1)) * 1000) / 10]),
    totals: [t("report.total"), String(rows.reduce((s, r) => s + r.n, 0)), money(total), "100%"],
    highlights: [{ label: t("report.total"), value: money(total) }, { label: t("tx.category"), value: String(rows.length) }, { label: t("report.top"), value: rows[0] ? t(`cat.${rows[0].k}`) : "—" }],
    numericCols: [1, 2, 3],
  };
}
