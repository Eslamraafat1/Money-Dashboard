"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { DATA_START, DEMO_MONTH } from "@/lib/constants";
import { addMonths, monthEnd, monthStart } from "@/lib/dates";
import {
  allMonths,
  buildInsights,
  categorySpend,
  healthMetrics,
  lastMonths,
  merchantTotals,
  monthCategorySpend,
  monthRows,
  netWorthSeries,
} from "@/lib/finance";
import { catColor } from "@/lib/meta";
import { EXPENSE_CATEGORIES } from "@/lib/types";
import { formatMonthKey, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { PageHeader } from "@/components/PageHeader";
import { CashFlowChart, ChartLegend, IncomeExpenseChart, SimpleArea, SpendingDonut } from "@/components/charts/Charts";
import { Money } from "@/components/ui/Money";
import { Ring, SectionTitle } from "@/components/ui/misc";
import { ProgressBar, Segmented } from "@/components/ui/form";

type Period = "3" | "6" | "12" | "all";

export function AnalyticsView() {
  const { t, lang, pick, base, native } = useI18n();
  const { data } = useData();
  const [period, setPeriod] = useState<Period>("6");
  const [account, setAccount] = useState("all");
  const [hiddenIE, setHiddenIE] = useState<Set<string>>(new Set());
  const [hiddenCF, setHiddenCF] = useState<Set<string>>(new Set());
  const [hiddenCat, setHiddenCat] = useState<Set<string>>(new Set());
  const acc = account === "all" ? undefined : account;

  const months = useMemo(() => (period === "all" ? allMonths() : lastMonths(Number(period))), [period]);
  const rows = useMemo(() => monthRows(data, months, acc), [data, months, acc]);
  const txs = useMemo(() => (acc ? data.transactions.filter((x) => x.accountId === acc) : data.transactions), [data.transactions, acc]);
  const from = monthStart(months[0]);
  const to = monthEnd(months[months.length - 1]);
  const spend = useMemo(() => categorySpend(txs, from, to), [txs, from, to]);
  const donut = EXPENSE_CATEGORIES.filter((c) => spend[c]).map((c) => ({ key: c, label: t(`cat.${c}`), value: spend[c], color: catColor(c) })).sort((a, b) => b.value - a.value);
  const merchants = useMemo(() => merchantTotals(data.transactions, from, to, acc).slice(0, 8), [data.transactions, from, to, acc]);
  const mTotal = merchants.reduce((s, m) => s + m.total, 0);
  const mMax = merchants[0]?.total || 1;
  const nwPts = useMemo(() => {
    const all = netWorthSeries(data, DATA_START);
    return months.map((m) => {
      const end = all.filter((p) => p.date <= monthEnd(m));
      const last = end[end.length - 1];
      return { x: m, label: formatMonthKey(m, lang, "long"), value: last?.value ?? 0 };
    });
  }, [data, months, lang]);
  const health = useMemo(() => healthMetrics(data), [data]);
  const insights = buildInsights(data).slice(0, 3);

  const curSpend = monthCategorySpend(txs, DEMO_MONTH);
  const prevSpend = monthCategorySpend(txs, addMonths(DEMO_MONTH, -1));
  const trendRows = EXPENSE_CATEGORIES.map((c) => ({ c, cur: curSpend[c] ?? 0, prev: prevSpend[c] ?? 0 })).filter((r) => r.cur || r.prev).sort((a, b) => b.cur - a.cur);
  const tMax = Math.max(1, ...trendRows.flatMap((r) => [r.cur, r.prev]));
  const toggle = (set: Set<string>, setter: (s: Set<string>) => void) => (k: string) => {
    const n = new Set(set);
    if (n.has(k)) n.delete(k); else n.add(k);
    setter(n);
  };

  const totalIn = rows.reduce((s, r) => s + r.income, 0);
  const totalOut = rows.reduce((s, r) => s + r.expenses, 0);

  return (
    <div>
      <PageHeader
        eyebrow={t("nav.insights")}
        title={t("nav.analytics")}
        sub={t("an.pageSub")}
        actions={
          <>
            <select className="input !w-auto" value={account} onChange={(e) => setAccount(e.target.value)} aria-label={t("tx.account")}>
              <option value="all">{t("an.allAccounts")}</option>
              {data.accounts.map((a) => <option key={a.id} value={a.id}>{pick(a.name, a.ar?.name)}</option>)}
            </select>
            <Segmented id="anperiod" ariaLabel={t("an.period")} value={period} onChange={setPeriod} size="sm" options={[{ value: "3", label: "3M" }, { value: "6", label: "6M" }, { value: "12", label: "12M" }, { value: "all", label: t("range.allShort") }]} />
          </>
        }
      />

      <ul className="mb-6 grid gap-3 md:grid-cols-3">
        {insights.map((i) => {
          const p = { ...i.params };
          if (typeof p.saved === "number") p.saved = base(p.saved, { decimals: 0 });
          if (typeof p.amount === "number") p.amount = base(p.amount, { decimals: 0 });
          const c = i.tone === "positive" ? "var(--positive)" : i.tone === "warning" ? "var(--amber)" : "var(--cyan)";
          return (
            <li key={i.id} className="rounded-2xl border border-line bg-surface p-4" style={{ boxShadow: `inset 3px 0 0 ${c}` }}>
              <p className="text-[14px] font-bold">{t(i.titleKey, p)}</p>
              <p className="mt-1 text-[12.5px] leading-snug text-ink2">{t(i.bodyKey, p)}</p>
            </li>
          );
        })}
      </ul>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7" title={t("an.incomeVsExpenses")} sub={t("an.periodTotals", { inc: base(totalIn, { decimals: 0 }), out: base(totalOut, { decimals: 0 }) })}
          action={<ChartLegend hidden={hiddenIE} onToggle={toggle(hiddenIE, setHiddenIE)} items={[{ key: "income", label: t("dash.income"), color: "var(--mint)" }, { key: "expenses", label: t("dash.expenses"), color: "var(--violet)" }]} />}>
          <IncomeExpenseChart rows={rows} hidden={hiddenIE} />
        </Card>

        <Card className="lg:col-span-5" title={t("an.spendByCategory")} sub={t("an.clickToggle")}>
          {donut.length ? <SpendingDonut items={donut} hidden={hiddenCat} onToggle={toggle(hiddenCat, setHiddenCat)} /> : <p className="py-10 text-center text-ink3">{t("tx.emptyFiltered")}</p>}
        </Card>

        <Card className="lg:col-span-7" title={t("an.cashFlow")} sub={t("an.cashFlowSub")}
          action={<ChartLegend hidden={hiddenCF} onToggle={toggle(hiddenCF, setHiddenCF)} items={[{ key: "inflow", label: t("an.inflow"), color: "var(--mint)" }, { key: "outflow", label: t("an.outflow"), color: "var(--coral)" }, { key: "net", label: t("an.net"), color: "var(--accent)" }]} />}>
          <CashFlowChart rows={rows} hidden={hiddenCF} />
        </Card>

        <Card className="lg:col-span-5" title={t("an.netWorthGrowth")} sub={t("an.netWorthSub")}>
          <SimpleArea points={nwPts} height={300} color="var(--accent)" xFormat={(m) => formatMonthKey(m, lang)} valueFormat={(v) => base(v, { decimals: 0 })} label={t("dash.netWorth")} />
        </Card>

        <Card className="lg:col-span-6" title={t("an.merchants")} sub={t("an.merchantsSub")}>
          {merchants.length === 0 ? <p className="py-8 text-center text-ink3">{t("tx.emptyFiltered")}</p> : (
            <ol className="space-y-3.5">
              {merchants.map((m, i) => (
                <li key={m.merchant}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2.5"><span className="mono w-4 text-[11px] text-ink3">{i + 1}</span><span className="truncate font-bold">{pick(m.merchant, m.ar)}</span><span className="chip !text-[10.5px]">{m.count}×</span></span>
                    <span className="flex items-baseline gap-2"><span className="money font-bold" data-private dir="ltr">{base(m.total, { decimals: 0 })}</span><span className="num w-10 text-end text-[11.5px] text-ink3">{formatPercent((m.total / (mTotal || 1)) * 100, lang, 0)}</span></span>
                  </div>
                  <ProgressBar value={m.total / mMax} color={catColor(m.category)} height={7} label={m.merchant} />
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="lg:col-span-6" title={t("an.monthlyTrends")} sub={`${formatMonthKey(DEMO_MONTH, lang, "long")} ${t("an.vs")} ${formatMonthKey(addMonths(DEMO_MONTH, -1), lang, "long")}`}>
          <ul className="space-y-3.5">
            {trendRows.map((r) => {
              const d = r.prev ? ((r.cur - r.prev) / r.prev) * 100 : 0;
              const up = r.cur > r.prev;
              return (
                <li key={r.c} className="grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-3 text-[12.5px]">
                  <span className="flex items-center gap-2 truncate font-semibold"><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: catColor(r.c) }} />{t(`cat.${r.c}`)}</span>
                  <span className="space-y-1">
                    <motion.i className="block h-2 rounded-full" style={{ background: catColor(r.c) }} initial={{ width: 0 }} animate={{ width: `${(r.cur / tMax) * 100}%` }} transition={{ duration: 0.8 }} />
                    <motion.i className="block h-1.5 rounded-full opacity-35" style={{ background: catColor(r.c) }} initial={{ width: 0 }} animate={{ width: `${(r.prev / tMax) * 100}%` }} transition={{ duration: 0.8, delay: 0.1 }} />
                  </span>
                  <span className={`flex w-16 items-center justify-end gap-0.5 font-bold ${up ? "text-amber" : "text-pos"}`}>{r.prev ? <>{up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{formatPercent(Math.abs(d), lang, 0)}</> : "—"}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 flex gap-4 text-[11.5px] text-ink3"><span className="flex items-center gap-1.5"><i className="h-2 w-5 rounded-full bg-ink2" />{t("an.current")}</span><span className="flex items-center gap-1.5"><i className="h-1.5 w-5 rounded-full bg-ink2 opacity-35" />{t("an.previous")}</span></p>
        </Card>

        <Card className="lg:col-span-12" title={t("an.health")} sub={t("an.healthSub")}>
          <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
            <div className="mx-auto flex flex-col items-center gap-2">
              <Ring value={health.overall / 100} size={160} stroke={14}>
                <div className="text-center"><p className="num text-[40px] font-extrabold leading-none">{health.overall}</p><p className="text-[11px] font-bold uppercase tracking-wider text-ink3">/ 100</p></div>
              </Ring>
              <p className="text-[13px] font-bold">{t(health.overall >= 75 ? "an.health.strong" : health.overall >= 50 ? "an.health.fair" : "an.health.work")}</p>
            </div>
            <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {health.metrics.map((m) => {
                const display = m.key === "netWorthChange" ? formatPercent(m.value * 100, lang, 1, true) : formatPercent(m.value * 100, lang, 0);
                const color = m.score >= 70 ? "var(--accent)" : m.score >= 45 ? "var(--cyan)" : "var(--amber)";
                return (
                  <li key={m.key}>
                    <div className="mb-1.5 flex items-baseline justify-between"><span className="text-[13px] font-bold">{t(`an.h.${m.key}`)}</span><span className="num text-[15px] font-extrabold">{display}</span></div>
                    <ProgressBar value={m.score / 100} color={color} height={7} label={t(`an.h.${m.key}`)} />
                    <p className="mt-1 text-[11.5px] text-ink3">{t(`an.h.${m.key}.hint`)}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
      </div>
      <span className="hidden"><Money egp={0} />{native(0, "EGP")}</span>
    </div>
  );
}

function Card({ title, sub, action, className = "", children }: { title: string; sub?: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={`panel min-w-0 p-5 md:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title={title} sub={sub} />
        {action}
      </div>
      {children}
    </section>
  );
}
