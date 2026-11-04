"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play } from "lucide-react";
import { DATA_START } from "@/lib/constants";
import { monthEnd } from "@/lib/dates";
import { allMonths, monthCategorySpend, monthSummary, netWorthSeries } from "@/lib/finance";
import { CATEGORY_ICON, catColor } from "@/lib/meta";
import { formatMonthKey, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { CountMoney, Money } from "@/components/ui/Money";

const W = 1000;
const H = 140;

/** Drag (or play) through every month of history — the whole financial story replays. */
export function TimeMachine() {
  const { data } = useData();
  const { t, lang } = useI18n();
  const months = useMemo(() => allMonths(), []);
  const [idx, setIdx] = useState(months.length - 1);
  const [playing, setPlaying] = useState(false);

  const nw = useMemo(() => {
    const all = netWorthSeries(data, DATA_START);
    return months.map((m) => {
      const end = monthEnd(m);
      let v = all[0]?.value ?? 0;
      for (const p of all) if (p.date <= end) v = p.value;
      return v;
    });
  }, [data, months]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setIdx((i) => {
        if (i >= months.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 650);
    return () => clearInterval(id);
  }, [playing, months.length]);

  const m = months[idx];
  const s = monthSummary(data, m);
  const prev = idx > 0 ? nw[idx - 1] : nw[idx];
  const delta = nw[idx] - prev;
  const spend = monthCategorySpend(data.transactions, m);
  const top = Object.entries(spend).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const topMax = top[0]?.[1] || 1;

  const lo = Math.min(...nw);
  const hi = Math.max(...nw);
  const X = (i: number) => (i / (months.length - 1)) * W;
  const Y = (v: number) => H - 14 - ((v - lo) / (hi - lo || 1)) * (H - 36);
  const path = nw.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  const TopIcon = top[0] ? CATEGORY_ICON[top[0][0] as keyof typeof CATEGORY_ICON] : null;

  return (
    <section className="panel relative overflow-hidden p-5 md:p-8" aria-label={t("tm.title")}>
      <div className="aurora" aria-hidden />
      <div className="relative">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-2"><span className="mono text-accentink">∞</span>{t("tm.title")}</p>
            <p className="display mt-2 text-[44px] leading-none md:text-[72px]" aria-live="polite">{formatMonthKey(m, lang, "long")}</p>
            <p className="mt-2 max-w-md text-[13px] text-ink2">{t("tm.sub")}</p>
          </div>
          <button className="btn btn-primary" onClick={() => { if (idx >= months.length - 1) setIdx(0); setPlaying((p) => !p); }} aria-pressed={playing}>
            {playing ? <Pause size={16} /> : <Play size={16} />} {playing ? t("tm.pause") : t("tm.play")}
          </button>
        </div>

        <div className="mt-6">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" style={{ direction: "ltr" }} role="img" aria-label={t("dash.netWorth")} preserveAspectRatio="none">
            <defs>
              <clipPath id="tm-clip"><rect x="0" y="0" width={X(idx)} height={H} style={{ transition: "width .5s cubic-bezier(.22,1,.36,1)" }} /></clipPath>
              <linearGradient id="tm-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".28" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient>
            </defs>
            <path d={path} fill="none" stroke="var(--border-strong)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <g clipPath="url(#tm-clip)">
              <path d={`${path} L${W} ${H} L0 ${H} Z`} fill="url(#tm-fill)" />
              <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </g>
            <line x1={X(idx)} x2={X(idx)} y1="0" y2={H} stroke="var(--accent)" strokeDasharray="3 5" opacity=".6" vectorEffect="non-scaling-stroke" style={{ transition: "all .5s cubic-bezier(.22,1,.36,1)" }} />
          </svg>
          <input
            type="range"
            min={0}
            max={months.length - 1}
            value={idx}
            onChange={(e) => { setPlaying(false); setIdx(Number(e.target.value)); }}
            aria-label={t("tm.slider")}
            aria-valuetext={formatMonthKey(m, lang, "long")}
            className="mt-1 h-8 w-full cursor-grab accent-[var(--accent)]"
          />
          <div className="flex justify-between text-[11px] text-ink3"><span>{formatMonthKey(months[0], lang, "shortYear")}</span><span>{formatMonthKey(months[months.length - 1], lang, "shortYear")}</span></div>
        </div>

        <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.3fr]">
          <div>
            <dt className="eyebrow">{t("dash.netWorth")}</dt>
            <dd className="mt-1 text-[30px] font-extrabold tracking-tight"><CountMoney egp={nw[idx]} opts={{ decimals: 0 }} /></dd>
            <p className={`text-[12px] font-bold ${delta >= 0 ? "text-pos" : "text-neg"}`}><Money egp={delta} opts={{ decimals: 0, signed: true }} /> <span className="font-medium text-ink3">{t("tm.vsPrev")}</span></p>
          </div>
          <div><dt className="eyebrow">{t("dash.income")}</dt><dd className="mt-1 text-[20px] font-extrabold text-pos"><Money egp={s.income} opts={{ decimals: 0 }} /></dd></div>
          <div><dt className="eyebrow">{t("dash.expenses")}</dt><dd className="mt-1 text-[20px] font-extrabold"><Money egp={s.expenses} opts={{ decimals: 0 }} /></dd></div>
          <div><dt className="eyebrow">{t("dash.savingsRate")}</dt><dd className="num mt-1 text-[20px] font-extrabold">{formatPercent(s.savingsRate * 100, lang, 0)}</dd></div>
          <div>
            <dt className="eyebrow flex items-center gap-1.5">{TopIcon && <TopIcon size={12} />}{t("tm.topSpend")}</dt>
            <dd className="mt-2 space-y-1.5">
              {top.map(([c, v]) => (
                <div key={c} className="flex items-center gap-2 text-[12px]">
                  <span className="w-[74px] shrink-0 truncate font-semibold">{t(`cat.${c}`)}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface3"><span className="block h-full rounded-full transition-all duration-500" style={{ width: `${(v / topMax) * 100}%`, background: catColor(c) }} /></span>
                </div>
              ))}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
