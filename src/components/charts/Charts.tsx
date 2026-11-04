"use client";

import { useId, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthRow, NwPoint } from "@/lib/finance";
import { formatMonthKey, formatPercent } from "@/lib/format";
import { useI18n } from "@/store/prefs";
import { TooltipCard } from "./ChartTooltip";

/* ───────── legend with working toggles ───────── */
export function ChartLegend({
  items,
  hidden,
  onToggle,
}: {
  items: { key: string; label: string; color: string }[];
  hidden: Set<string>;
  onToggle: (k: string) => void;
}) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="legend">
      {items.map((i) => {
        const off = hidden.has(i.key);
        return (
          <li key={i.key}>
            <button
              onClick={() => onToggle(i.key)}
              aria-pressed={!off}
              className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-[12px] font-semibold transition-opacity hover:bg-hover"
              style={{ opacity: off ? 0.4 : 1 }}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} />
              <span className={off ? "line-through" : ""}>{i.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const axis = { axisLine: false, tickLine: false, tickMargin: 10 } as const;

/* ───────── income vs expenses (grouped) ───────── */
export function IncomeExpenseChart({ rows, hidden, height = 280 }: { rows: MonthRow[]; hidden: Set<string>; height?: number }) {
  const { lang, toDisplay, base, t } = useI18n();
  const data = rows.map((r) => ({ ...r, income: toDisplay(r.income), expenses: toDisplay(r.expenses), m: formatMonthKey(r.month, lang) }));
  return (
    <div style={{ height }} role="img" aria-label={t("an.incomeVsExpenses")}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="2 6" />
          <XAxis dataKey="m" {...axis} />
          <YAxis hide />
          <Tooltip
            cursor={{ fill: "var(--hover)" }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const r = payload[0].payload as MonthRow & { m: string };
              return (
                <TooltipCard
                  title={formatMonthKey(r.month, lang, "long")}
                  rows={[
                    { label: t("dash.income"), value: base(r.income, { decimals: 0 }), color: "var(--mint)" },
                    { label: t("dash.expenses"), value: base(r.expenses, { decimals: 0 }), color: "var(--violet)" },
                    { label: t("dash.savingsRate"), value: formatPercent(r.savingsRate * 100, lang, 0) },
                  ]}
                />
              );
            }}
          />
          {!hidden.has("income") && <Bar dataKey="income" fill="var(--mint)" radius={[5, 5, 0, 0]} maxBarSize={22} animationDuration={900} />}
          {!hidden.has("expenses") && <Bar dataKey="expenses" fill="var(--violet)" radius={[5, 5, 0, 0]} maxBarSize={22} animationDuration={900} />}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ───────── cash flow (diverging bars + net line) ───────── */
export function CashFlowChart({ rows, hidden, height = 300 }: { rows: MonthRow[]; hidden: Set<string>; height?: number }) {
  const { lang, toDisplay, base, t } = useI18n();
  const data = rows.map((r) => ({
    ...r,
    inflow: toDisplay(r.income),
    outflow: -toDisplay(r.expenses),
    netD: toDisplay(r.income - r.expenses),
    m: formatMonthKey(r.month, lang),
  }));
  return (
    <div style={{ height }} role="img" aria-label={t("an.cashFlow")}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} stackOffset="sign">
          <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="2 6" />
          <XAxis dataKey="m" {...axis} />
          <YAxis hide />
          <ReferenceLine y={0} stroke="var(--border-strong)" />
          <Tooltip
            cursor={{ fill: "var(--hover)" }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const r = payload[0].payload as MonthRow;
              return (
                <TooltipCard
                  title={formatMonthKey(r.month, lang, "long")}
                  rows={[
                    { label: t("an.inflow"), value: base(r.income, { decimals: 0 }), color: "var(--mint)" },
                    { label: t("an.outflow"), value: base(r.expenses, { decimals: 0 }), color: "var(--coral)" },
                    { label: t("an.net"), value: base(r.income - r.expenses, { decimals: 0, signed: true }), color: "var(--accent)", strong: true },
                  ]}
                />
              );
            }}
          />
          {!hidden.has("inflow") && <Bar dataKey="inflow" stackId="a" fill="var(--mint)" fillOpacity={0.85} radius={[5, 5, 0, 0]} maxBarSize={26} animationDuration={900} />}
          {!hidden.has("outflow") && <Bar dataKey="outflow" stackId="a" fill="var(--coral)" fillOpacity={0.8} radius={[0, 0, 5, 5]} maxBarSize={26} animationDuration={900} />}
          {!hidden.has("net") && <Line type="monotone" dataKey="netD" stroke="var(--accent)" strokeWidth={2.4} dot={{ r: 3, fill: "var(--accent)", strokeWidth: 0 }} animationDuration={1200} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ───────── generic area (net worth growth / account activity) ───────── */
export function SimpleArea({
  points,
  color = "var(--accent)",
  height = 220,
  xFormat,
  valueFormat,
  label,
}: {
  points: { x: string; label: string; value: number }[];
  color?: string;
  height?: number;
  xFormat?: (x: string) => string;
  valueFormat: (v: number) => string;
  xFormatKey?: string;
  label: string;
}) {
  const gid = useId().replace(/:/g, "");
  const every = Math.max(1, Math.floor(points.length / 6));
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="2 6" />
          <XAxis dataKey="x" {...axis} interval={every} tickFormatter={xFormat} minTickGap={20} />
          <YAxis hide domain={[(lo: number) => lo - Math.abs(lo) * 0.02, (hi: number) => hi + Math.abs(hi) * 0.02]} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: "var(--text-3)", strokeDasharray: "3 4" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as { label: string; value: number };
              return <TooltipCard title={p.label} rows={[{ label, value: valueFormat(p.value), color, strong: true }]} />;
            }}
          />
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.2} fill={`url(#${gid})`} animationDuration={1200} activeDot={{ r: 5, fill: color, stroke: "var(--bg)", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Sparkline({ points, color = "var(--accent)", height = 44 }: { points: NwPoint[]; color?: string; height?: number }) {
  const gid = useId().replace(/:/g, "");
  return (
    <div style={{ height }} aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={1.8} fill={`url(#${gid})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ───────── spending donut with detailed legend ───────── */
export interface DonutItem {
  key: string;
  label: string;
  value: number; // EGP
  color: string;
}
export function SpendingDonut({ items, hidden, onToggle, height = 260 }: { items: DonutItem[]; hidden: Set<string>; onToggle: (k: string) => void; height?: number }) {
  const { base, lang, t } = useI18n();
  const [active, setActive] = useState<number | undefined>();
  const shown = items.filter((i) => !hidden.has(i.key));
  const total = shown.reduce((s, i) => s + i.value, 0);
  const allTotal = items.reduce((s, i) => s + i.value, 0);
  const focus = active !== undefined ? shown[active] : undefined;

  return (
    <div className="grid min-w-0 items-center gap-6 ">
      <div className="relative mx-auto w-full max-w-[300px]" style={{ height }} role="img" aria-label={t("an.spendByCategory")}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={shown}
              dataKey="value"
              nameKey="label"
              innerRadius="66%"
              outerRadius="96%"
              paddingAngle={2}
              cornerRadius={5}
              stroke="none"
              animationDuration={1100}
              activeIndex={active}
              activeShape={(p: object) => <Sector {...(p as React.ComponentProps<typeof Sector>)} outerRadius={(p as { outerRadius: number }).outerRadius + 6} />}
              onMouseEnter={(_, i) => setActive(i)}
              onMouseLeave={() => setActive(undefined)}
            >
              {shown.map((i) => (
                <Cell key={i.key} fill={i.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="eyebrow">{focus ? focus.label : t("an.total")}</p>
            <p className="money text-[22px] font-extrabold" data-private dir="ltr">{base(focus ? focus.value : total, { decimals: 0 })}</p>
            {focus && <p className="text-[12px] text-ink2">{formatPercent((focus.value / (total || 1)) * 100, lang, 1)}</p>}
          </div>
        </div>
      </div>

      <ul className="min-w-0 space-y-1" aria-label={t("an.spendByCategory")}>
        {items.map((i) => {
          const off = hidden.has(i.key);
          const idx = shown.findIndex((s) => s.key === i.key);
          return (
            <li key={i.key}>
              <button
                onClick={() => onToggle(i.key)}
                onMouseEnter={() => idx >= 0 && setActive(idx)}
                onMouseLeave={() => setActive(undefined)}
                aria-pressed={!off}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors hover:bg-hover"
                style={{ opacity: off ? 0.4 : 1 }}
              >
                <span className="h-3 w-3 shrink-0 rounded-[4px]" style={{ background: i.color }} />
                <span className={`min-w-0 flex-1 truncate text-[13.5px] font-semibold ${off ? "line-through" : ""}`}>{i.label}</span>
                <span className="w-12 text-end text-[12px] text-ink3 num">{formatPercent((i.value / (allTotal || 1)) * 100, lang, 0)}</span>
                <span className="money w-[84px] shrink-0 text-end text-[13px] font-bold" data-private dir="ltr">{base(i.value, { decimals: 0 })}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export { Cell };
