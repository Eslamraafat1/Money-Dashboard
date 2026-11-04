import type {
  Account,
  AppData,
  Budget,
  Currency,
  ExpenseCategory,
  Insight,
  RecurringPayment,
  Transaction,
} from "./types";
import { DATA_START, DEMO_MONTH, DEMO_TODAY, USD_EGP } from "./constants";
import { EXPENSE_CATEGORIES } from "./types";
import { addDays, addMonths, clampDay, diffDays, monthEnd, monthKey, monthStart } from "./dates";

/* ───────────────────────── currency ───────────────────────── */
export function convert(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount;
  return from === "USD" ? amount * USD_EGP : amount / USD_EGP;
}
export const toEgp = (amount: number, c: Currency) => convert(amount, c, "EGP");
export const round2 = (n: number) => Math.round(n * 100) / 100;

/* ───────────────────────── transactions ───────────────────────── */
export const counts = (t: Transaction) => t.status !== "failed";

export function txEgp(t: Transaction): number {
  return toEgp(t.amount, t.currency);
}

/** Balance effect of a transaction on each account it touches (in account currency). */
export function applyTx(accounts: Account[], t: Transaction, dir: 1 | -1 = 1): Account[] {
  if (!counts(t)) return accounts;
  return accounts.map((a) => {
    if (t.type === "transfer") {
      if (a.id === t.accountId) return { ...a, balance: round2(a.balance - dir * (t.amount + (t.fee ?? 0))) };
      if (a.id === t.toAccountId) return { ...a, balance: round2(a.balance + dir * (t.toAmount ?? 0)) };
      return a;
    }
    if (a.id !== t.accountId) return a;
    const v = convert(t.amount, t.currency, a.currency);
    return { ...a, balance: round2(a.balance + dir * (t.type === "income" ? v : -v)) };
  });
}

export function inRange(t: Transaction, from: string, to: string) {
  return t.date >= from && t.date <= to;
}

export function txInMonth(txs: Transaction[], mk: string) {
  return txs.filter((t) => t.date.startsWith(mk) && counts(t));
}

/* ───────────────────────── summaries ───────────────────────── */
const isSaver = (a?: Account) => !!a && (a.type === "savings" || a.type === "investment");

export interface MonthSummary {
  income: number;
  expenses: number;
  net: number;
  saved: number;
  savingsRate: number;
}
/** All values in EGP. `saved` = net money moved into savings/investment accounts. */
export function monthSummary(data: AppData, mk: string, accountId?: string): MonthSummary {
  let income = 0;
  let expenses = 0;
  let saved = 0;
  const byId = new Map(data.accounts.map((a) => [a.id, a]));
  for (const t of data.transactions) {
    if (!t.date.startsWith(mk) || !counts(t)) continue;
    if (t.type === "transfer") {
      if (accountId) continue;
      const from = byId.get(t.accountId);
      const to = byId.get(t.toAccountId ?? "");
      const v = toEgp(t.amount, t.currency);
      if (isSaver(to) && !isSaver(from)) saved += v;
      else if (isSaver(from) && !isSaver(to)) saved -= v;
      continue;
    }
    if (accountId && t.accountId !== accountId) continue;
    if (t.type === "income") income += txEgp(t);
    else expenses += txEgp(t);
  }
  return { income, expenses, net: income - expenses, saved, savingsRate: income > 0 ? Math.max(0, saved) / income : 0 };
}

export function totals(data: AppData) {
  const assets = data.accounts.reduce((s, a) => s + toEgp(a.balance, a.currency), 0);
  const liabilities = data.liabilities.reduce((s, l) => s + toEgp(l.balance, l.currency), 0);
  return { assets, liabilities, netWorth: assets - liabilities };
}

export function categorySpend(txs: Transaction[], from: string, to: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of txs) {
    if (t.type !== "expense" || !counts(t) || !inRange(t, from, to)) continue;
    out[t.category] = (out[t.category] ?? 0) + txEgp(t);
  }
  return out;
}
export function monthCategorySpend(txs: Transaction[], mk: string) {
  return categorySpend(txs, monthStart(mk), monthEnd(mk));
}

/* ───────────────────────── net worth series ───────────────────────── */
function txDelta(t: Transaction): number {
  if (!counts(t)) return 0;
  if (t.type === "income") return txEgp(t);
  if (t.type === "expense") return -txEgp(t);
  return -toEgp((t.fee ?? 0) + (t.toAccountId ? 0 : t.amount), t.currency);
}
function marketAdj(investEgp: number, daysBack: number) {
  return investEgp * (-0.00035 * daysBack + 0.025 * Math.sin(daysBack / 17));
}

export interface NwPoint {
  date: string;
  value: number;
}
export function netWorthSeries(data: AppData, from: string, to = DEMO_TODAY): NwPoint[] {
  const nowNw = totals(data).netWorth;
  const invest = data.accounts.filter((a) => a.type === "investment").reduce((s, a) => s + toEgp(a.balance, a.currency), 0);
  const delta = new Map<string, number>();
  for (const t of data.transactions) delta.set(t.date, (delta.get(t.date) ?? 0) + txDelta(t));
  let cur = nowNw;
  for (const [d, v] of delta) if (d > DEMO_TODAY) cur -= v;
  const pts: NwPoint[] = [];
  const start = from < DATA_START ? DATA_START : from;
  for (let d = DEMO_TODAY; d >= start; d = addDays(d, -1)) {
    const k = diffDays(DEMO_TODAY, d);
    if (d <= to) pts.push({ date: d, value: Math.round((cur + marketAdj(invest, k)) * 100) / 100 });
    cur -= delta.get(d) ?? 0;
  }
  return pts.reverse();
}

export const RANGES = ["1W", "1M", "3M", "6M", "1Y", "ALL"] as const;
export type RangeKey = (typeof RANGES)[number];
export const RANGE_DAYS: Record<RangeKey, number> = { "1W": 7, "1M": 30, "3M": 90, "6M": 182, "1Y": 365, ALL: 9999 };

export function rangeStart(r: RangeKey) {
  const s = addDays(DEMO_TODAY, -RANGE_DAYS[r]);
  return s < DATA_START ? DATA_START : s;
}

/** Per-account balance history (native currency), ending at today's balance. */
export function accountSeries(acc: Account, txs: Transaction[], days: number) {
  const delta = new Map<string, number>();
  for (const t of txs) {
    if (!counts(t)) continue;
    let v = 0;
    if (t.type === "transfer") {
      if (t.accountId === acc.id) v = -(t.amount + (t.fee ?? 0));
      else if (t.toAccountId === acc.id) v = t.toAmount ?? 0;
    } else if (t.accountId === acc.id) {
      const c = convert(t.amount, t.currency, acc.currency);
      v = t.type === "income" ? c : -c;
    }
    if (v) delta.set(t.date, (delta.get(t.date) ?? 0) + v);
  }
  let cur = acc.balance;
  for (const [d, v] of delta) if (d > DEMO_TODAY) cur -= v;
  const out: NwPoint[] = [];
  for (let i = 0; i <= days; i++) {
    const d = addDays(DEMO_TODAY, -i);
    out.push({ date: d, value: round2(cur) });
    cur -= delta.get(d) ?? 0;
  }
  return out.reverse();
}

/* ───────────────────────── monthly aggregates ───────────────────────── */
export interface MonthRow {
  month: string;
  income: number;
  expenses: number;
  net: number;
  saved: number;
  savingsRate: number;
}
export function monthRows(data: AppData, months: string[], accountId?: string): MonthRow[] {
  return months.map((month) => ({ month, ...monthSummary(data, month, accountId) }));
}
export function lastMonths(n: number, end = DEMO_MONTH): string[] {
  return Array.from({ length: n }, (_, i) => addMonths(end, i - (n - 1)));
}
export function allMonths(): string[] {
  const out: string[] = [];
  for (let k = monthKey(DATA_START); k <= DEMO_MONTH; k = addMonths(k, 1)) out.push(k);
  return out;
}

export interface MerchantRow {
  merchant: string;
  ar?: string;
  total: number;
  count: number;
  category: string;
}
export function merchantTotals(txs: Transaction[], from: string, to: string, accountId?: string): MerchantRow[] {
  const map = new Map<string, MerchantRow>();
  for (const t of txs) {
    if (t.type !== "expense" || !counts(t) || !inRange(t, from, to)) continue;
    if (accountId && t.accountId !== accountId) continue;
    const r = map.get(t.merchant) ?? { merchant: t.merchant, ar: t.ar?.merchant, total: 0, count: 0, category: t.category };
    r.total += txEgp(t);
    r.count += 1;
    map.set(t.merchant, r);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

export function weekdayPattern(txs: Transaction[], from: string, to: string): number[] {
  const out = [0, 0, 0, 0, 0, 0, 0];
  for (const t of txs) {
    if (t.type !== "expense" || !counts(t) || !inRange(t, from, to)) continue;
    const [y, m, d] = t.date.split("-").map(Number);
    out[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] += txEgp(t);
  }
  return out;
}

/* ───────────────────────── budgets ───────────────────────── */
export type BudgetState = "healthy" | "near" | "over";
export function budgetState(spent: number, limit: number): BudgetState {
  const p = limit > 0 ? spent / limit : 0;
  return p >= 1 ? "over" : p >= 0.8 ? "near" : "healthy";
}
export function budgetOverview(budgets: Budget[], txs: Transaction[], mk: string) {
  const spend = monthCategorySpend(txs, mk);
  const rows = budgets.map((b) => {
    const spent = spend[b.category] ?? 0;
    return { budget: b, spent, remaining: b.limit - spent, pct: b.limit ? spent / b.limit : 0, state: budgetState(spent, b.limit) };
  });
  const allocated = budgets.reduce((s, b) => s + b.limit, 0);
  const spent = rows.reduce((s, r) => s + r.spent, 0);
  return { rows, allocated, spent, remaining: allocated - spent, utilization: allocated ? spent / allocated : 0 };
}

/* ───────────────────────── recurring ───────────────────────── */
export function upcomingDates(r: RecurringPayment, from = DEMO_TODAY, n = 3): string[] {
  const out: string[] = [];
  let k = monthKey(from);
  while (out.length < n) {
    const d = clampDay(k, r.day);
    if (d > from) out.push(d);
    k = addMonths(k, 1);
  }
  return out;
}
export function recurringMonthlyEgp(list: RecurringPayment[]) {
  return list.filter((r) => r.active).reduce((s, r) => s + toEgp(r.amount, r.currency), 0);
}

/* ───────────────────────── health & insights ───────────────────────── */
export interface HealthMetric {
  key: "savingsRate" | "expenseRatio" | "budgetAdherence" | "recurringShare" | "netWorthChange";
  value: number; // 0..1 (netWorthChange may be any)
  score: number; // 0..100
}
export function healthMetrics(data: AppData, mk = DEMO_MONTH): { metrics: HealthMetric[]; overall: number } {
  const s = monthSummary(data, mk);
  const bo = budgetOverview(data.budgets, data.transactions, mk);
  const under = bo.rows.length ? bo.rows.filter((r) => r.state !== "over").length / bo.rows.length : 1;
  const rec = s.expenses ? recurringMonthlyEgp(data.recurring) / s.expenses : 0;
  const nw = netWorthSeries(data, addDays(DEMO_TODAY, -30));
  const chg = nw.length > 1 && nw[0].value ? (nw[nw.length - 1].value - nw[0].value) / Math.abs(nw[0].value) : 0;
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const metrics: HealthMetric[] = [
    { key: "savingsRate", value: s.savingsRate, score: clamp((s.savingsRate / 0.3) * 100) },
    { key: "expenseRatio", value: s.income ? s.expenses / s.income : 0, score: clamp((1 - (s.income ? s.expenses / s.income : 0)) * 140) },
    { key: "budgetAdherence", value: under, score: clamp(under * 100) },
    { key: "recurringShare", value: rec, score: clamp((1 - rec) * 130) },
    { key: "netWorthChange", value: chg, score: clamp(50 + (chg / 0.04) * 50) },
  ];
  return { metrics, overall: clamp(metrics.reduce((a, m) => a + m.score, 0) / metrics.length) };
}

export function buildInsights(data: AppData, mk = DEMO_MONTH): Insight[] {
  const out: Insight[] = [];
  const s = monthSummary(data, mk);
  const bo = budgetOverview(data.budgets, data.transactions, mk);
  const prev = monthCategorySpend(data.transactions, addMonths(mk, -1));
  const cur = monthCategorySpend(data.transactions, mk);

  out.push({
    id: "ins_savings",
    tone: s.savingsRate >= 0.2 ? "positive" : "warning",
    titleKey: s.savingsRate >= 0.2 ? "ins.savingsGood.title" : "ins.savingsLow.title",
    bodyKey: s.savingsRate >= 0.2 ? "ins.savingsGood.body" : "ins.savingsLow.body",
    params: { pct: Math.round(s.savingsRate * 100), saved: Math.round(s.saved) },
    href: "/analytics",
  });
  const over = bo.rows.filter((r) => r.state === "over").sort((a, b) => b.pct - a.pct)[0];
  if (over) {
    out.push({
      id: "ins_over",
      tone: "warning",
      titleKey: "ins.over.title",
      bodyKey: "ins.over.body",
      params: { category: over.budget.category, amount: Math.round(-over.remaining) },
      href: "/budgets",
    });
  } else {
    const near = bo.rows.filter((r) => r.state === "near").sort((a, b) => b.pct - a.pct)[0];
    if (near)
      out.push({ id: "ins_near", tone: "neutral", titleKey: "ins.near.title", bodyKey: "ins.near.body", params: { category: near.budget.category, pct: Math.round(near.pct * 100) }, href: "/budgets" });
  }
  let top: { cat: ExpenseCategory; pct: number } | null = null;
  for (const c of EXPENSE_CATEGORIES) {
    const p = prev[c] ?? 0;
    const v = cur[c] ?? 0;
    if (p > 200 && v > p) {
      const pct = ((v - p) / p) * 100;
      if (!top || pct > top.pct) top = { cat: c, pct };
    }
  }
  if (top && top.pct >= 8)
    out.push({ id: "ins_up", tone: "neutral", titleKey: "ins.up.title", bodyKey: "ins.up.body", params: { category: top.cat, pct: Math.round(top.pct) }, href: "/analytics" });
  const mer = merchantTotals(data.transactions, monthStart(mk), monthEnd(mk))[0];
  if (mer)
    out.push({ id: "ins_merchant", tone: "neutral", titleKey: "ins.merchant.title", bodyKey: "ins.merchant.body", params: { merchant: mer.merchant, merchantAr: mer.ar ?? mer.merchant, amount: Math.round(mer.total) }, href: "/analytics" });
  const share = s.expenses ? recurringMonthlyEgp(data.recurring) / s.expenses : 0;
  out.push({ id: "ins_recurring", tone: share > 0.5 ? "warning" : "positive", titleKey: "ins.recurring.title", bodyKey: "ins.recurring.body", params: { pct: Math.round(share * 100) }, href: "/transfers?tab=recurring" });
  return out;
}

/* ───────────────────────── csv ───────────────────────── */
export function toCsv(rows: (string | number)[][]): string {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
}
export function downloadFile(name: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
