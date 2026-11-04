"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DEMO_MONTH } from "@/lib/constants";
import { addMonths } from "@/lib/dates";
import { monthSummary, totals } from "@/lib/finance";
import { formatMonthKey } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { TooltipCard } from "@/components/charts/ChartTooltip";
import { SectionTitle } from "@/components/ui/misc";
import { Money } from "@/components/ui/Money";

const TARGET = 1_000_000;

function project(nw0: number, save: number, rate: number, months: number) {
  const out: number[] = [nw0];
  let v = nw0;
  for (let i = 1; i <= months; i++) {
    v = v * (1 + rate / 100 / 12) + save;
    out.push(v);
  }
  return out;
}

/** Interactive what-if: change saving and growth, watch the future net worth move. */
export function FutureYou() {
  const { data } = useData();
  const { t, lang, base, toDisplay } = useI18n();
  const nw0 = totals(data).netWorth;
  const planSave = Math.round(monthSummary(data, DEMO_MONTH).saved / 100) * 100;
  const [save, setSave] = useState(planSave);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(5);
  const months = years * 12;

  const { rows, final, planFinal, reach } = useMemo(() => {
    const you = project(nw0, save, rate, months);
    const plan = project(nw0, planSave, 6, months);
    const rows = you.map((v, i) => ({ i, you: toDisplay(v), plan: toDisplay(plan[i]) }));
    const reachIdx = you.findIndex((v) => v >= TARGET);
    return { rows, final: you[months], planFinal: plan[months], reach: reachIdx };
  }, [nw0, save, rate, months, planSave, toDisplay]);

  const diff = final - planFinal;
  const Slider = ({ label, value, min, max, step, set, fmt }: { label: string; value: number; min: number; max: number; step: number; set: (n: number) => void; fmt: string }) => (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between text-[12.5px] font-semibold text-ink2">{label}<b className="money text-[14px] text-ink" dir="ltr">{fmt}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="h-6 w-full accent-[var(--accent)]" />
    </label>
  );

  return (
    <section className="panel p-5 md:p-7" aria-label={t("fut.title")}>
      <SectionTitle index="→" title={t("fut.title")} sub={t("fut.sub")} />
      <div className="grid gap-3">
        <Slider label={t("fut.save")} value={save} min={0} max={80000} step={500} set={setSave} fmt={base(save, { decimals: 0 })} />
        <Slider label={t("fut.return")} value={rate} min={0} max={15} step={0.5} set={setRate} fmt={`${rate}%`} />
        <Slider label={t("fut.years")} value={years} min={1} max={20} step={1} set={setYears} fmt={String(years)} />
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{t("fut.final", { n: years })}</p>
          <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight"><Money egp={final} opts={{ decimals: 0 }} /></p>
          <p className={`mt-1 text-[12.5px] font-bold ${diff >= 0 ? "text-pos" : "text-neg"}`}><Money egp={diff} opts={{ decimals: 0, signed: true }} /> <span className="font-medium text-ink3">{t("fut.vsPlan")}</span></p>
        </div>
        <div className="rounded-2xl border border-line bg-surface2 px-4 py-3 text-[12.5px]">
          <p className="eyebrow">{t("fut.reach", { amount: base(TARGET, { decimals: 0, compact: true }) })}</p>
          <p className="mt-0.5 text-[15px] font-extrabold">{reach >= 0 ? formatMonthKey(addMonths(DEMO_MONTH, reach), lang, "long") : t("fut.never")}</p>
        </div>
      </div>

      <div className="mt-3 h-[200px]" role="img" aria-label={t("fut.title")}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="fy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".32" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="2 6" />
            <XAxis padding={{ left: 16, right: 16 }} dataKey="i" axisLine={false} tickLine={false} tickMargin={8} interval={Math.max(1, Math.floor(months / 5)) - 1} tickFormatter={(i: number) => formatMonthKey(addMonths(DEMO_MONTH, i), lang, "shortYear")} />
            <YAxis hide domain={["dataMin", "dataMax"]} />
            <Tooltip isAnimationActive={false} cursor={{ stroke: "var(--text-3)", strokeDasharray: "3 4" }} content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as { i: number; you: number; plan: number };
              return <TooltipCard title={formatMonthKey(addMonths(DEMO_MONTH, p.i), lang, "long")} rows={[{ label: t("fut.scenario"), value: base(p.you / toDisplay(1), { decimals: 0 }), color: "var(--accent)", strong: true }, { label: t("fut.plan"), value: base(p.plan / toDisplay(1), { decimals: 0 }), color: "var(--text-3)" }]} />;
            }} />
            <Area type="monotone" dataKey="plan" stroke="var(--text-3)" strokeDasharray="4 5" strokeWidth={1.8} fill="none" isAnimationActive={false} />
            <Area type="monotone" dataKey="you" stroke="var(--accent)" strokeWidth={2.6} fill="url(#fy)" animationDuration={500} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-[11px] text-ink3">{t("fut.note")}</p>
    </section>
  );
}
