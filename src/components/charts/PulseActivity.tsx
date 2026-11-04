"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { DEMO_TODAY } from "@/lib/constants";
import { addDays } from "@/lib/dates";
import { counts, totals, txEgp, weekdayPattern } from "@/lib/finance";
import { formatDate } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { Money } from "@/components/ui/Money";
import { TooltipCard } from "./ChartTooltip";

const W = 820;
const H = 230;
const MID = 118;
const DAYS = 31;

/**
 * PULSE ACTIVITY — 30 days of money flow drawn as a heartbeat.
 * Income beats rise above the baseline, spending beats fall below it.
 */
export function PulseActivity() {
  const { data } = useData();
  const { t, lang, base } = useI18n();
  const line = useRef<SVGPathElement>(null);
  const sweep = useRef<SVGRectElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const model = useMemo(() => {
    const start = addDays(DEMO_TODAY, -(DAYS - 1));
    const days = Array.from({ length: DAYS }, (_, i) => ({ date: addDays(start, i), inc: 0, out: 0, n: 0 }));
    for (const x of data.transactions) {
      if (!counts(x) || x.type === "transfer" || x.date < start || x.date > DEMO_TODAY) continue;
      const d = days[Math.round((Date.parse(x.date) - Date.parse(start)) / 86400000)];
      if (!d) continue;
      if (x.type === "income") d.inc += txEgp(x);
      else d.out += txEgp(x);
      d.n += 1;
    }
    const max = Math.max(1, ...days.map((d) => Math.max(d.inc, d.out)));
    const step = (W - 40) / (DAYS - 1);
    const h = (v: number) => (v ? 10 + Math.sqrt(v / max) * 82 : 0);
    let p = `M 0 ${MID}`;
    days.forEach((d, i) => {
      const x = 20 + i * step;
      const up = h(d.inc);
      const dn = h(d.out);
      p += ` L ${x - 7} ${MID}`;
      if (up) p += ` L ${x - 3} ${MID - up * 0.35} L ${x} ${MID - up} L ${x + 3} ${MID + 5}`;
      if (dn) p += ` L ${x + (up ? 5 : -3)} ${MID + dn * 0.4} L ${x + (up ? 8 : 0)} ${MID + dn} L ${x + (up ? 11 : 3)} ${MID - 4}`;
      p += ` L ${x + 14} ${MID}`;
    });
    p += ` L ${W} ${MID}`;
    const inc = days.reduce((s, d) => s + d.inc, 0);
    const out = days.reduce((s, d) => s + d.out, 0);
    const n = days.reduce((s, d) => s + d.n, 0);
    return { days, path: p, step, h, inc, out, n };
  }, [data.transactions]);

  const wk = useMemo(() => weekdayPattern(data.transactions, addDays(DEMO_TODAY, -(DAYS - 1)), DEMO_TODAY), [data.transactions]);
  const wkMax = Math.max(1, ...wk);
  const balance = totals(data).assets;
  const intensity = model.n / DAYS;
  const level = intensity > 2.2 ? "high" : intensity > 1.2 ? "medium" : "low";
  const order = lang === "ar" ? [6, 0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 0];

  useEffect(() => {
    const el = line.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const len = el.getTotalLength();
    gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
    const draw = gsap.to(el, { strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut", onComplete: () => void gsap.set(el, { strokeDasharray: "none" }) });
    const sw = sweep.current
      ? gsap.fromTo(sweep.current, { attr: { x: -160 } }, { attr: { x: W + 40 }, duration: 3.8, ease: "none", repeat: -1, repeatDelay: 2.2, delay: 2.2 })
      : null;
    return () => {
      draw.kill();
      sw?.kill();
    };
  }, [model.path]);

  const hv = hover !== null ? model.days[hover] : null;
  const hx = hover !== null ? 20 + hover * model.step : 0;
  const lastX = 20 + (DAYS - 1) * model.step;

  return (
    <div>
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={t("pulse.title")} style={{ direction: "ltr" }}>
          <defs>
            <linearGradient id="pulse-sweep" x1="0" x2="1">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="0" />
              <stop offset="0.7" stopColor="var(--accent)" stopOpacity="0.55" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
            <clipPath id="pulse-clip">
              <path d={model.path} />
            </clipPath>
            <filter id="pulse-glow" x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="3.5" />
            </filter>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--grid)" strokeDasharray="2 7" />
          ))}
          <line x1="0" x2={W} y1={MID} y2={MID} stroke="var(--border-strong)" />

          {/* per-day markers */}
          {model.days.map((d, i) => {
            const x = 20 + i * model.step;
            return (
              <g key={d.date}>
                {d.inc > 0 && <rect x={x - 1.5} y={MID - model.h(d.inc)} width="3" height={model.h(d.inc)} rx="1.5" fill="var(--mint)" opacity={hover === i ? 0.5 : 0.16} />}
                {d.out > 0 && <rect x={x + (d.inc ? 6.5 : -1.5)} y={MID} width="3" height={model.h(d.out)} rx="1.5" fill="var(--violet)" opacity={hover === i ? 0.55 : 0.2} />}
                <rect x={x - model.step / 2} y="0" width={model.step} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} />
              </g>
            );
          })}

          <path d={model.path} fill="none" stroke="var(--accent)" strokeWidth="5" opacity="0.28" filter="url(#pulse-glow)" />
          <path ref={line} d={model.path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <g clipPath="url(#pulse-clip)">
            <rect ref={sweep} x={-160} y="0" width="160" height={H} fill="url(#pulse-sweep)" />
          </g>
          {hover !== null && <line x1={hx} x2={hx} y1="8" y2={H - 8} stroke="var(--text-3)" strokeDasharray="3 4" />}

          {/* live heartbeat marker */}
          <circle cx={lastX + 14} cy={MID} r="5" fill="var(--accent)" />
          <circle cx={lastX + 14} cy={MID} r="5" fill="none" stroke="var(--accent)" strokeWidth="1.5">
            <animate attributeName="r" values="5;20" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0" dur="2.2s" repeatCount="indefinite" />
          </circle>
        </svg>
        {hv && (
          <div
            className="pointer-events-none absolute top-0 z-10"
            style={{ insetInlineStart: `clamp(0px, calc(${(hx / W) * 100}% - 85px), calc(100% - 180px))` }}
          >
            <TooltipCard
              title={formatDate(hv.date, lang, "long")}
              rows={[
                { label: t("pulse.in"), value: base(hv.inc, { decimals: 0 }), color: "var(--mint)" },
                { label: t("pulse.out"), value: base(hv.out, { decimals: 0 }), color: "var(--violet)" },
              ]}
            />
          </div>
        )}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Stat label={t("pulse.in")} dot="var(--mint)" value={<Money egp={model.inc} opts={{ decimals: 0 }} />} />
        <Stat label={t("pulse.out")} dot="var(--violet)" value={<Money egp={model.out} opts={{ decimals: 0 }} />} />
        <Stat label={t("pulse.balance")} dot="var(--accent)" value={<Money egp={balance} opts={{ decimals: 0 }} />} />
        <Stat label={t("pulse.intensity")} dot="var(--amber)" value={<span className="font-extrabold">{t(`pulse.level.${level}`)}</span>} sub={t("pulse.perDay", { n: intensity.toFixed(1) })} />
      </dl>

      <div className="mt-6 border-t border-line pt-4">
        <p className="eyebrow mb-3">{t("pulse.pattern")}</p>
        <div className="flex h-[72px] items-end gap-2" role="img" aria-label={t("pulse.pattern")}>
          {order.map((d) => {
            const v = wk[d];
            const peak = v === wkMax;
            return (
              <div key={d} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-md transition-all duration-700"
                    style={{ height: Math.max(4, (v / wkMax) * 44), background: peak ? "var(--accent)" : "var(--surface-3)" }}
                    title={base(v, { decimals: 0 })}
                  />
                </div>
                <span className={`text-[10.5px] font-bold ${peak ? "text-accentink" : "text-ink3"}`}>{formatDate(`2026-11-0${d + 1}`, lang, "weekday")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, dot, sub }: { label: string; value: React.ReactNode; dot: string; sub?: string }) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-[12px] font-semibold text-ink3">
        <span className="h-2 w-2 rounded-full" style={{ background: dot }} /> {label}
      </dt>
      <dd className="mt-1 text-[18px] font-bold tracking-tight">{value}</dd>
      {sub && <p className="text-[11.5px] text-ink3">{sub}</p>}
    </div>
  );
}
