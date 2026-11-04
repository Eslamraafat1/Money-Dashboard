import type { AppData, ExpenseCategory } from "./types";
import { DEMO_MONTH } from "./constants";
import { EXPENSE_CATEGORIES } from "./types";
import { budgetOverview, merchantTotals, monthCategorySpend, monthSummary, toEgp, totals } from "./finance";
import { monthEnd, monthStart } from "./dates";

export interface Answer {
  key: string;
  params: Record<string, string | number>;
}

const CAT_WORDS: Record<ExpenseCategory, string[]> = {
  housing: ["housing", "rent", "سكن", "ايجار", "إيجار"],
  utilities: ["utilit", "bill", "internet", "مرافق", "فواتير", "فاتورة", "كهرب"],
  food: ["food", "grocer", "restaurant", "eat", "طعام", "اكل", "أكل", "مطعم", "بقالة"],
  transport: ["transport", "uber", "fuel", "taxi", "مواصلات", "بنزين", "اوبر", "أوبر"],
  shopping: ["shopping", "shop", "تسوق", "شوبينج"],
  entertainment: ["entertain", "cinema", "movie", "ترفيه", "سينما"],
  health: ["health", "pharmacy", "doctor", "gym", "صح", "صيدلية", "دكتور", "جيم"],
  subscriptions: ["subscri", "netflix", "spotify", "اشتراك", "نتفليكس"],
  travel: ["travel", "trip", "flight", "hotel", "سفر", "رحلة", "طيران", "فندق"],
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ً-ٟ]/g, "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

/** Rule-based, fully local Q&A over the demo ledger (English + Arabic). */
export function answer(raw: string, data: AppData, money: (egp: number) => string, native: (n: number, c: "EGP" | "USD") => string, monthLabel: string, pick: (en: string, ar?: string) => string): Answer {
  const q = norm(raw);
  const mk = DEMO_MONTH;
  const sum = monthSummary(data, mk);
  const spend = monthCategorySpend(data.transactions, mk);
  const ov = budgetOverview(data.budgets, data.transactions, mk);
  const tot = totals(data);
  const common = { month: monthLabel };

  const amountMatch = q.match(/(\d[\d,]*(?:\.\d+)?)/);
  const number = amountMatch ? Number(amountMatch[1].replace(/,/g, "")) : NaN;

  if (has(q, ["afford", "buy", "اقدر", "أقدر", "اشتري", "أشتري", "يكفي", "ينفع"])) {
    if (!Number.isFinite(number)) return { key: "asst.a.afford0", params: {} };
    const cur = data.accounts.find((a) => a.type === "current");
    const cash = cur ? toEgp(cur.balance, cur.currency) : 0;
    const left = cash - number;
    const p = { ...common, amount: money(number), cash: money(cash), left: money(Math.max(0, left)) };
    if (left < 0) return { key: "asst.a.affordNo", params: p };
    if (left < cash * 0.25) return { key: "asst.a.affordTight", params: p };
    return { key: "asst.a.affordYes", params: p };
  }

  for (const c of EXPENSE_CATEGORIES) {
    if (has(q, CAT_WORDS[c])) {
      const b = ov.rows.find((r) => r.budget.category === c);
      const params = { ...common, amount: money(spend[c] ?? 0), category: c };
      return b
        ? { key: "asst.a.category", params: { ...params, pct: Math.round(b.pct * 100), limit: money(b.budget.limit) } }
        : { key: "asst.a.categoryNoBudget", params };
    }
  }

  if (has(q, ["net worth", "networth", "wealth", "ثروة", "ثروتي"]))
    return { key: "asst.a.networth", params: { nw: money(tot.netWorth), assets: money(tot.assets), liab: money(tot.liabilities) } };

  if (has(q, ["saving", "saved", "ادخار", "ادخر", "توفير"]))
    return { key: "asst.a.savings", params: { ...common, pct: Math.round(sum.savingsRate * 100), saved: money(Math.max(0, sum.saved)) } };

  if (has(q, ["merchant", "store", "shop at", "تاجر", "متجر", "محل"])) {
    const m = merchantTotals(data.transactions, monthStart(mk), monthEnd(mk))[0];
    return m ? { key: "asst.a.merchant", params: { ...common, merchant: pick(m.merchant, m.ar), amount: money(m.total) } } : { key: "asst.a.unknown", params: {} };
  }

  if (has(q, ["goal", "target", "هدف", "اهداف", "أهداف"])) {
    if (!data.goals.length) return { key: "asst.a.noGoals", params: {} };
    const best = [...data.goals].sort((a, b) => b.current / b.target - a.current / a.target)[0];
    return {
      key: "asst.a.goals",
      params: { name: pick(best.name, best.ar?.name), pct: Math.round((best.current / best.target) * 100), target: money(best.target), n: data.goals.length, saved: money(data.goals.reduce((s, g) => s + g.current, 0)) },
    };
  }

  if (has(q, ["balance", "رصيد", "رصيدي", "how much do i have", "معايا", "عندي"])) {
    const acc = data.accounts.find((a) => has(q, [a.name.toLowerCase(), a.type, (a.ar?.name ?? "§").toLowerCase()]) || (a.type === "wallet" && has(q, ["cash", "محفظة", "كاش"])) || (a.type === "savings" && has(q, ["ادخار"])) || (a.type === "current" && has(q, ["جاري"])));
    if (acc) return { key: "asst.a.balanceAcc", params: { name: pick(acc.name, acc.ar?.name), amount: native(acc.balance, acc.currency) } };
    return { key: "asst.a.balanceAll", params: { amount: money(tot.assets) } };
  }

  if (has(q, ["income", "earn", "salary", "دخل", "راتب", "مرتب"]))
    return { key: "asst.a.income", params: { ...common, amount: money(sum.income) } };

  if (has(q, ["spend", "spent", "expense", "مصروف", "صرفت", "انفاق", "إنفاق"])) {
    const top = Object.entries(spend).sort((a, b) => b[1] - a[1])[0];
    return { key: "asst.a.expenses", params: { ...common, amount: money(sum.expenses), category: top?.[0] ?? "food", cat: money(top?.[1] ?? 0) } };
  }

  return { key: "asst.a.unknown", params: {} };
}
