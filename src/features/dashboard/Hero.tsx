"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { DEMO_MONTH, DEMO_TODAY } from "@/lib/constants";
import { RANGES, RANGE_DAYS, monthSummary, netWorthSeries, rangeStart, totals, type RangeKey } from "@/lib/finance";
import { addDays } from "@/lib/dates";
import { formatDate, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n, usePrefs } from "@/store/prefs";
import { NetWorthChart } from "@/components/charts/NetWorthChart";
import { CountMoney, Money } from "@/components/ui/Money";
import { Ring } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/form";

export function NetWorthHero() {
  const { data } = useData();
  const { t, lang } = useI18n();
  const { resolvedTheme } = usePrefs();
  const [range, setRange] = useState<RangeKey>("3M");
  const nw = totals(data).netWorth;

  const { pts, prev } = useMemo(() => {
    const start = rangeStart(range);
    const pts = netWorthSeries(data, start);
    let prev: number | null = null;
    if (range !== "ALL") {
      const ps = netWorthSeries(data, addDays(start, -RANGE_DAYS[range]), addDays(start, -1));
      prev = ps.length ? ps[ps.length - 1].value : null;
    }
    return { pts, prev };
  }, [data, range]);

  const first = pts[0]?.value ?? nw;
  const diff = nw - first;
  const pct = first ? (diff / Math.abs(first)) * 100 : 0;
  const up = diff >= 0;
  const color = resolvedTheme === "light" ? "var(--accent-ink)" : "var(--accent)";

  return (
    <section className="panel relative overflow-hidden p-5 md:p-8" aria-labelledby="nw-title">
      <div className="grid-texture pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div className="aurora" aria-hidden />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p id="nw-title" className="eyebrow flex items-center gap-2">
              <span className="mono text-accentink">01</span> {t("dash.netWorth")}
            </p>
            <p className="mt-3 text-[40px] font-extrabold leading-none tracking-[-0.03em] sm:text-[56px] lg:text-[68px]">
              <CountMoney egp={nw} opts={{ decimals: 0 }} />
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-extrabold"
                style={{ background: `color-mix(in srgb, ${up ? "var(--positive)" : "var(--negative)"} 14%, transparent)`, color: up ? "var(--positive)" : "var(--negative)" }}
              >
                {up ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                <Money egp={Math.abs(diff)} opts={{ decimals: 0 }} /> · {formatPercent(pct, lang, 2, true)}
              </span>
              <span className="text-[12.5px] text-ink3">
                {formatDate(pts[0]?.date ?? DEMO_TODAY, lang, "dayMonth")} – {formatDate(DEMO_TODAY, lang, "medium")}
              </span>
            </div>
            <p className="mt-2 text-[12.5px] text-ink2">
              {prev !== null ? (
                <>
                  {t("dash.prevPeriod", { range })}: <Money egp={prev} opts={{ decimals: 0 }} className="font-bold text-ink" />{" "}
                  <span className={nw - prev >= 0 ? "text-pos" : "text-neg"}>({formatPercent(((nw - prev) / Math.abs(prev || 1)) * 100, lang, 1, true)})</span>
                </>
              ) : (
                t("dash.sinceStart")
              )}
            </p>
          </div>
          <Segmented
            id="nwrange"
            ariaLabel={t("dash.range")}
            value={range}
            onChange={setRange}
            size="sm"
            options={RANGES.map((r) => ({ value: r, label: r === "ALL" ? t("range.allShort") : r }))}
          />
        </div>
        <div className="-mx-2 mt-6 sm:mx-0">
          <NetWorthChart key={range + lang} points={pts} color={color} height={300} />
        </div>
      </div>
    </section>
  );
}

export function FinancialOverview() {
  const { data } = useData();
  const { t, lang } = useI18n();
  const tot = totals(data);
  const m = monthSummary(data, DEMO_MONTH);
  const share = tot.assets ? tot.liabilities / tot.assets : 0;

  const Row = ({ i, label, children, sub }: { i: string; label: string; children: React.ReactNode; sub?: string }) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-4 last:border-0">
      <div>
        <p className="eyebrow flex gap-2"><span className="mono text-accentink">{i}</span>{label}</p>
        {sub && <p className="mt-1 text-[11.5px] text-ink3">{sub}</p>}
      </div>
      <div className="text-end text-[21px] font-extrabold tracking-tight">{children}</div>
    </div>
  );

  return (
    <section className="panel p-5 md:p-7" aria-label={t("dash.overview")}>
      <Row i="02" label={t("dash.assets")}><Money egp={tot.assets} opts={{ decimals: 0 }} /></Row>
      <div className="-mt-1 mb-1 pb-3">
        <div className="flex h-1.5 overflow-hidden rounded-full bg-surface3" role="img" aria-label={`${t("dash.liabilities")} ${formatPercent(share * 100, lang, 1)}`}>
          <div className="h-full" style={{ width: `${Math.min(100, share * 100)}%`, background: "var(--coral)" }} />
        </div>
      </div>
      <Row i="03" label={t("dash.liabilities")} sub={t("dash.ofAssets", { pct: formatPercent(share * 100, lang, 1) })}><Money egp={tot.liabilities} opts={{ decimals: 0 }} /></Row>
      <Row i="04" label={t("dash.income")} sub={formatDate(`${DEMO_MONTH}-01`, lang, "monthYear")}><Money egp={m.income} opts={{ decimals: 0 }} className="text-pos" /></Row>
      <Row i="05" label={t("dash.expenses")}><Money egp={m.expenses} opts={{ decimals: 0 }} /></Row>
      <div className="flex items-center justify-between gap-4 pt-5">
        <div>
          <p className="eyebrow flex gap-2"><span className="mono text-accentink">06</span>{t("dash.savingsRate")}</p>
          <p className="mt-1 max-w-[160px] text-[11.5px] leading-snug text-ink3">{t("dash.savingsRateNote")}</p>
        </div>
        <Ring value={m.savingsRate} size={92} stroke={9}>
          <span className="num text-[19px] font-extrabold">{formatPercent(m.savingsRate * 100, lang, 0)}</span>
        </Ring>
      </div>
    </section>
  );
}
