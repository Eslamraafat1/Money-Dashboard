"use client";

import { useId, useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { NwPoint } from "@/lib/finance";
import { formatDate, formatPercent } from "@/lib/format";
import { useI18n } from "@/store/prefs";
import { TooltipCard } from "./ChartTooltip";

interface Pt {
  date: string;
  value: number;
}

export function NetWorthChart({
  points,
  height = 320,
  color = "var(--accent)",
  compact = false,
  label,
}: {
  points: NwPoint[];
  height?: number;
  color?: string;
  compact?: boolean;
  label?: string;
}) {
  const { lang, toDisplay, base, t } = useI18n();
  const gid = useId().replace(/:/g, "");
  const data: Pt[] = useMemo(() => points.map((p) => ({ date: p.date, value: toDisplay(p.value) })), [points, toDisplay]);
  const first = data[0]?.value ?? 0;
  const last = data[data.length - 1];
  const every = Math.max(1, Math.floor(data.length / (compact ? 4 : 6)));

  return (
    <div style={{ height }} className="w-full" role="img" aria-label={label ?? t("dash.netWorth")}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.34} />
              <stop offset="70%" stopColor={color} stopOpacity={0.05} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="2 6" />
          <XAxis padding={{ left: 14, right: 14 }}
            dataKey="date"
            axisLine={false}
            tickLine={false}
            interval={every}
            tickMargin={10}
            minTickGap={24}
            tickFormatter={(d: string) => formatDate(d, lang, data.length > 200 ? "month" : "dayMonth")}
          />
          <YAxis hide domain={[(lo: number) => lo - Math.abs(lo) * 0.012, (hi: number) => hi + Math.abs(hi) * 0.008]} />
          <Tooltip
            cursor={{ stroke: "var(--text-3)", strokeDasharray: "3 4", strokeWidth: 1 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as Pt;
              const diff = p.value - first;
              const pct = first ? (diff / Math.abs(first)) * 100 : 0;
              return (
                <TooltipCard
                  title={formatDate(p.date, lang, "long")}
                  rows={[
                    { label: t("dash.netWorth"), value: base(p.value / toDisplay(1), { decimals: 0 }), strong: true, color },
                  ]}
                  footer={
                    <p className={`text-[12px] font-bold ${diff >= 0 ? "text-pos" : "text-neg"}`}>
                      <span className="money" dir="ltr" data-private>{`${diff >= 0 ? "+" : "−"}${base(Math.abs(diff) / toDisplay(1), { decimals: 0 })}`}</span>
                      {" · "}
                      {formatPercent(pct, lang, 2, true)} <span className="font-medium text-ink3">{t("dash.vsStart")}</span>
                    </p>
                  }
                />
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.4}
            fill={`url(#${gid})`}
            animationDuration={1500}
            animationEasing="ease-out"
            activeDot={{ r: 6, fill: color, stroke: "var(--bg)", strokeWidth: 3 }}
          />
          {last && <ReferenceDot x={last.date} y={last.value} r={4.5} fill={color} stroke="var(--bg)" strokeWidth={2} ifOverflow="extendDomain" />}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
