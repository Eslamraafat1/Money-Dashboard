"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lightbulb, Plus, Send, Target, TriangleAlert, TrendingUp, Wallet } from "lucide-react";
import { DEMO_MONTH, DEMO_TODAY } from "@/lib/constants";
import { addDays } from "@/lib/dates";
import { accountSeries, budgetOverview, buildInsights, healthMetrics, lastMonths, monthRows, monthSummary, toEgp, totals, upcomingDates } from "@/lib/finance";
import { ACCOUNT_COLOR, ACCOUNT_ICON, CATEGORY_ICON, GOAL_ICON, HUE_VAR, catColor } from "@/lib/meta";
import { formatDate, formatMonthKey, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { Sparkline } from "@/components/charts/Charts";
import { IncomeExpenseChart } from "@/components/charts/Charts";
import { Money } from "@/components/ui/Money";
import { ProgressBar } from "@/components/ui/form";
import { Ring, SectionTitle } from "@/components/ui/misc";
import { TransactionRow } from "@/features/transactions/parts";

const More = ({ href, label }: { href: string; label: string }) => (
  <Link href={href} className="inline-flex items-center gap-1 text-[12.5px] font-bold text-accentink hover:underline">
    {label} <ArrowRight size={14} className="rtl:-scale-x-100" />
  </Link>
);

export function QuickActions() {
  const { t } = useI18n();
  const ui = useUI();
  const items = [
    { icon: Plus, label: t("qa.addTx"), run: () => ui.openTx(), primary: true },
    { icon: Send, label: t("qa.transfer"), run: () => ui.openTransfer() },
    { icon: Wallet, label: t("qa.budget"), run: () => ui.openBudget() },
    { icon: Target, label: t("qa.goal"), run: () => ui.openGoal() },
  ];
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap" role="group" aria-label={t("dash.quickActions")}>
      {items.map((i) => (
        <button key={i.label} onClick={i.run} className={`btn ${i.primary ? "btn-primary" : ""}`}>
          <i.icon size={16} /> <span className="truncate">{i.label}</span>
        </button>
      ))}
    </div>
  );
}

export function AccountsSummary() {
  const { data } = useData();
  const { t, pick } = useI18n();
  return (
    <section className="panel p-5 md:p-6">
      <SectionTitle index="07" title={t("nav.accounts")} action={<More href="/accounts" label={t("common.viewAll")} />} />
      <ul className="divide-y divide-[var(--border)]">
        {data.accounts.map((a) => {
          const Icon = ACCOUNT_ICON[a.type];
          const pts = accountSeries(a, data.transactions, 30);
          return (
            <li key={a.id}>
              <Link href={`/accounts?id=${a.id}`} className="grid grid-cols-[auto_minmax(0,1fr)_56px_auto] items-center gap-3 rounded-xl py-3 transition-colors hover:bg-hover sm:px-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2" style={{ color: ACCOUNT_COLOR[a.type] }}><Icon size={18} /></span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-bold">{pick(a.name, a.ar?.name)}</span>
                  <span className="mono text-[11px] text-ink3">{a.mask}</span>
                </span>
                <Sparkline points={pts} color={ACCOUNT_COLOR[a.type]} />
                <span className="text-end text-[13.5px] font-bold"><Money amount={a.balance} currency={a.currency} opts={{ decimals: 0 }} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function IncomeVsExpenses() {
  const { data } = useData();
  const { t, lang, base } = useI18n();
  const rows = monthRows(data, lastMonths(6));
  const cur = rows[rows.length - 1];
  return (
    <section className="panel p-5 md:p-6">
      <SectionTitle index="08" title={t("dash.incomeVsExpenses")} action={<More href="/analytics" label={t("nav.analytics")} />} />
      <div className="mb-3 flex flex-wrap gap-5 text-[12px]">
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--mint)" }} />{t("dash.income")} <b className="money" data-private>{base(cur.income, { decimals: 0 })}</b></span>
        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--violet)" }} />{t("dash.expenses")} <b className="money" data-private>{base(cur.expenses, { decimals: 0 })}</b></span>
      </div>
      <IncomeExpenseChart rows={rows} hidden={new Set()} height={210} />
      <p className="mt-2 text-[12px] text-ink3">{formatMonthKey(cur.month, lang, "long")} · {t("dash.savingsRate")} {formatPercent(cur.savingsRate * 100, lang, 0)}</p>
    </section>
  );
}

export function RecentTransactions() {
  const { data } = useData();
  const { t } = useI18n();
  const router = useRouter();
  const list = data.transactions.slice(0, 7);
  return (
    <section className="panel p-3 md:p-4">
      <div className="px-2 pt-2 md:px-3"><SectionTitle index="09" title={t("dash.recent")} action={<More href="/transactions" label={t("common.viewAll")} />} /></div>
      <ul>{list.map((x, i) => <TransactionRow key={x.id} tx={x} index={i} showAccount={false} onOpen={(tx) => router.push(`/transactions?tx=${tx.id}`)} />)}</ul>
    </section>
  );
}

export function BudgetProgress() {
  const { data } = useData();
  const { t, base } = useI18n();
  const ov = budgetOverview(data.budgets, data.transactions, DEMO_MONTH);
  const color = (s: string) => (s === "over" ? "var(--amber)" : s === "near" ? "var(--cyan)" : "var(--accent)");
  const top = [...ov.rows].sort((a, b) => b.pct - a.pct).slice(0, 5);
  return (
    <section className="panel p-5 md:p-6">
      <SectionTitle index="10" title={t("nav.budgets")} action={<More href="/budgets" label={t("common.viewAll")} />} />
      <div className="mb-4">
        <p className="text-[24px] font-extrabold tracking-tight"><span className="money" data-private>{base(ov.spent, { decimals: 0 })}</span></p>
        <p className="text-[12px] text-ink3">{t("budget.ofTotal", { total: base(ov.allocated, { decimals: 0 }) })} · {formatPercent(ov.utilization * 100, "en", 0)}</p>
      </div>
      {top.length === 0 ? <p className="text-[13px] text-ink3">{t("budget.empty")}</p> : (
        <ul className="space-y-3.5">
          {top.map((r) => {
            const Icon = CATEGORY_ICON[r.budget.category];
            return (
              <li key={r.budget.id}>
                <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
                  <span className="flex items-center gap-2 font-semibold"><Icon size={14} style={{ color: catColor(r.budget.category) }} />{t(`cat.${r.budget.category}`)}</span>
                  <span className="text-ink3">{t(`budget.state.${r.state}`)} · <span className="num">{Math.round(r.pct * 100)}%</span></span>
                </div>
                <ProgressBar value={r.pct} color={color(r.state)} label={t(`cat.${r.budget.category}`)} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function GoalsMini() {
  const { data } = useData();
  const { t, pick } = useI18n();
  return (
    <section className="panel p-5 md:p-6">
      <SectionTitle index="11" title={t("nav.goals")} action={<More href="/goals" label={t("common.viewAll")} />} />
      {data.goals.length === 0 ? <p className="text-[13px] text-ink3">{t("goal.emptyBody")}</p> : (
        <ul className="space-y-4">
          {data.goals.slice(0, 4).map((g) => {
            const I = GOAL_ICON[g.icon] ?? Target;
            const p = g.current / g.target;
            return (
              <li key={g.id}>
                <Link href={`/goals?id=${g.id}`} className="group block">
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2 font-bold"><I size={15} style={{ color: HUE_VAR[g.hue] }} /><span className="truncate">{pick(g.name, g.ar?.name)}</span></span>
                    <span className="num font-bold">{Math.round(p * 100)}%</span>
                  </div>
                  <ProgressBar value={p} color={HUE_VAR[g.hue]} label={g.name} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function UpcomingPayments() {
  const { data } = useData();
  const { t, lang, pick } = useI18n();
  const list = data.recurring
    .filter((r) => r.active)
    .map((r) => ({ r, next: upcomingDates(r, DEMO_TODAY, 1)[0] }))
    .sort((a, b) => (a.next < b.next ? -1 : 1))
    .slice(0, 5);
  const month = data.recurring.filter((r) => r.active).reduce((s, r) => s + toEgp(r.amount, r.currency), 0);
  return (
    <section className="panel p-5 md:p-6">
      <SectionTitle index="12" title={t("dash.upcoming")} action={<More href="/transfers?tab=recurring" label={t("common.manage")} />} />
      <ul className="divide-y divide-[var(--border)]">
        {list.map(({ r, next }) => {
          const Icon = CATEGORY_ICON[r.category];
          const days = Math.round((Date.parse(next) - Date.parse(DEMO_TODAY)) / 86400000);
          return (
            <li key={r.id} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${catColor(r.category)} 15%, transparent)`, color: catColor(r.category) }}><Icon size={17} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-bold">{pick(r.name, r.ar?.name)}</span>
                <span className="text-[11.5px] text-ink3">{formatDate(next, lang, "dayMonth")} · {t("dash.inDays", { n: days })}</span>
              </span>
              <span className="text-[13.5px] font-bold"><Money amount={r.amount} currency={r.currency} opts={{ decimals: 0 }} /></span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 border-t border-line pt-3 text-[12px] text-ink3">{t("dash.monthlyCommitted")}: <Money egp={month} opts={{ decimals: 0 }} className="font-bold text-ink" /></p>
    </section>
  );
}

export function InsightsStrip() {
  const { data } = useData();
  const { t, base, pick } = useI18n();
  const items = buildInsights(data);
  const icon = { positive: TrendingUp, neutral: Lightbulb, warning: TriangleAlert };
  const tone = { positive: "var(--positive)", neutral: "var(--cyan)", warning: "var(--amber)" };
  return (
    <section aria-label={t("dash.insights")}>
      <SectionTitle index="13" title={t("dash.insights")} sub={t("dash.insightsSub")} />
      <ul className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {items.slice(0, 6).map((i) => {
          const I = icon[i.tone];
          const params = { ...i.params };
          if (typeof params.saved === "number") params.saved = base(params.saved, { decimals: 0 });
          if (typeof params.amount === "number") params.amount = base(params.amount, { decimals: 0 });
          return (
            <li key={i.id}>
              <Link href={i.href ?? "/analytics"} className="flex h-full gap-3.5 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line2">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${tone[i.tone]} 15%, transparent)`, color: tone[i.tone] }}><I size={19} /></span>
                <span>
                  <span className="block text-[14px] font-bold">{t(i.titleKey, params)}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-ink2">{t(i.bodyKey, params)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <span className="hidden">{pick("")}{addDays(DEMO_TODAY, 0)}{totals(data).netWorth}</span>
    </section>
  );
}

export function HealthStrip() {
  const { data } = useData();
  const { t, lang, base } = useI18n();
  const h = healthMetrics(data);
  const m = monthSummary(data, DEMO_MONTH);
  const liquid = data.accounts.filter((a) => a.type !== "investment").reduce((s, a) => s + toEgp(a.balance, a.currency), 0);
  const runway = m.expenses ? liquid / m.expenses : 0;
  const daily = m.expenses / 31;
  const tone = h.overall >= 75 ? "var(--accent)" : h.overall >= 50 ? "var(--cyan)" : "var(--amber)";
  return (
    <section className="panel grid divide-y divide-[var(--border)] overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse" aria-label={t("dash.health")}>
      <Link href="/analytics" className="flex items-center gap-4 p-5 transition-colors hover:bg-hover md:p-6">
        <Ring value={h.overall / 100} size={64} stroke={7} color={tone}><span className="num text-[16px] font-extrabold">{h.overall}</span></Ring>
        <div>
          <p className="eyebrow">{t("dash.health")}</p>
          <p className="mt-1 text-[15px] font-bold">{t(h.overall >= 75 ? "an.health.strong" : h.overall >= 50 ? "an.health.fair" : "an.health.work")}</p>
        </div>
      </Link>
      <div className="p-5 md:p-6">
        <p className="eyebrow">{t("dash.runway")}</p>
        <p className="mt-1 text-[26px] font-extrabold tracking-tight"><span className="num">{runway.toFixed(1)}</span> <span className="text-[14px] font-semibold text-ink2">{t("dash.months")}</span></p>
        <p className="text-[12px] text-ink3">{t("dash.runwayNote")}</p>
      </div>
      <div className="p-5 md:p-6">
        <p className="eyebrow">{t("dash.dailySpend")}</p>
        <p className="mt-1 text-[26px] font-extrabold tracking-tight"><span className="money" data-private dir="ltr">{base(daily, { decimals: 0 })}</span></p>
        <p className="text-[12px] text-ink3">{formatPercent(m.expenses && m.income ? (m.expenses / m.income) * 100 : 0, lang, 0)} {t("dash.ofIncome")}</p>
      </div>
    </section>
  );
}
