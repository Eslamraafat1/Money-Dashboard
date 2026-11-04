"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { addMonths } from "@/lib/dates";
import { DEMO_MONTH } from "@/lib/constants";
import { EXPENSE_CATEGORIES } from "@/lib/types";
import { monthCategorySpend, monthSummary } from "@/lib/finance";
import { catColor } from "@/lib/meta";
import { formatMonthKey, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { Segmented } from "@/components/ui/form";
import { SectionTitle } from "@/components/ui/misc";

const W = 600;
const H = 380;
const GAP = 7;
const BAR = 14;

interface Node { key: string; label: string; value: number; color: string }

/** Animated income → destinations diagram built from the same ledger as every other widget. */
export function MoneyFlow() {
  const { data } = useData();
  const { t, lang, base } = useI18n();
  const opts = [addMonths(DEMO_MONTH, -2), addMonths(DEMO_MONTH, -1), DEMO_MONTH];
  const [month, setMonth] = useState(DEMO_MONTH);
  const [hover, setHover] = useState<string | null>(null);

  const model = useMemo(() => {
    const s = monthSummary(data, month);
    const spend = monthCategorySpend(data.transactions, month);
    const nodes: Node[] = EXPENSE_CATEGORIES.filter((c) => spend[c]).map((c) => ({ key: c, label: t(`cat.${c}`), value: spend[c], color: catColor(c) })).sort((a, b) => b.value - a.value);
    const saved = Math.max(0, s.saved);
    if (saved) nodes.push({ key: "__saved", label: t("flow.saved"), value: saved, color: "var(--accent)" });
    const left = s.income - s.expenses - saved;
    if (left > 1) nodes.push({ key: "__left", label: t("flow.left"), value: left, color: "var(--text-3)" });
    const outs = nodes.reduce((a, n) => a + n.value, 0);
    const total = Math.max(s.income, outs) || 1;
    const k = (H - GAP * (nodes.length - 1)) / total;
    let sy = 0;
    let ty = 0;
    const bands = nodes.map((n) => {
      const h = n.value * k;
      const b = { ...n, h, sy, ty };
      sy += h;
      ty += h + GAP;
      return b;
    });
    return { income: s.income, total, bands, srcH: sy };
  }, [data, month, t]);

  const mid = (W - BAR) / 2;
  // spread labels so small bands never collide
  const MINSP = 31;
  const ly: number[] = [];
  model.bands.forEach((b, i) => ly.push(Math.max(b.ty + b.h / 2, i ? ly[i - 1] + MINSP : 14)));
  for (let i = ly.length - 1; i >= 0; i--) { const cap = i === ly.length - 1 ? H - 14 : ly[i + 1] - MINSP; if (ly[i] > cap) ly[i] = cap; }
  return (
    <section className="panel p-5 md:p-7" aria-label={t("flow.title")}>
      <SectionTitle index="⇉" title={t("flow.title")} sub={t("flow.sub")} action={
        <Segmented id="flowm" ariaLabel={t("flow.month")} size="sm" value={month} onChange={setMonth} options={opts.map((m) => ({ value: m, label: formatMonthKey(m, lang) }))} />
      } />
      <p className="mb-2 text-[12px] font-bold text-ink3">{t("dash.income")}: <span className="money text-ink" data-private dir="ltr">{base(model.income, { decimals: 0 })}</span></p>
      <div className="relative" style={{ height: H }} onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-y-0 start-0 h-full w-[64%]" style={{ direction: "ltr" }} preserveAspectRatio="none" role="img" aria-label={t("flow.title")}>
          <rect x="0" y="0" width={BAR} height={model.srcH} rx="5" fill="var(--text-2)" />
          {model.bands.map((b, i) => {
            const x0 = BAR;
            const x1 = W - BAR;
            const d = `M${x0} ${b.sy} C${mid + BAR} ${b.sy} ${mid} ${b.ty} ${x1} ${b.ty} L${x1} ${b.ty + b.h} C${mid} ${b.ty + b.h} ${mid + BAR} ${b.sy + b.h} ${x0} ${b.sy + b.h} Z`;
            const c = `M${x0} ${b.sy + b.h / 2} C${mid + BAR} ${b.sy + b.h / 2} ${mid} ${b.ty + b.h / 2} ${x1} ${b.ty + b.h / 2}`;
            const on = hover === null || hover === b.key;
            return (
              <g key={`${month}-${b.key}`} onMouseEnter={() => setHover(b.key)} style={{ cursor: "pointer" }}>
                <motion.path d={d} fill={b.color} initial={{ opacity: 0 }} animate={{ opacity: on ? (hover === b.key ? 0.7 : 0.38) : 0.1 }} transition={{ duration: 0.45, delay: hover === null ? i * 0.05 : 0 }} />
                <path d={c} fill="none" stroke={b.color} strokeWidth="2" strokeLinecap="round" strokeDasharray="1 14" vectorEffect="non-scaling-stroke" opacity={on ? 0.95 : 0.1} style={{ animation: "flow 1.6s linear infinite" }} />
                <rect x={W - BAR} y={b.ty} width={BAR} height={b.h} rx="5" fill={b.color} />
              </g>
            );
          })}
        </svg>
        <ul className="absolute inset-y-0 end-0 w-[36%]">
          {model.bands.map((b, i) => (
            <li key={b.key} className="absolute inset-x-0 -translate-y-1/2 ps-1" style={{ top: `${(ly[i] / H) * 100}%`, opacity: hover === null || hover === b.key ? 1 : 0.35, transition: "opacity .25s" }} onMouseEnter={() => setHover(b.key)}>
              <p className="flex items-center gap-1.5 truncate text-[12px] font-bold leading-tight"><i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: b.color }} />{b.label}</p>
              <p className="text-[11px] leading-tight text-ink3"><span className="money" data-private dir="ltr">{base(b.value, { decimals: 0 })}</span> · {formatPercent((b.value / model.total) * 100, lang, 0)}</p>
            </li>
          ))}
        </ul>
        <div className="hidden">{t("dash.income")}: <span className="money text-ink" data-private dir="ltr">{base(model.income, { decimals: 0 })}</span></div>
      </div>
    </section>
  );
}
