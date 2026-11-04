"use client";

import type { Currency } from "@/lib/types";
import type { MoneyOpts } from "@/lib/format";
import { useI18n } from "@/store/prefs";
import { useCountUp } from "./hooks";

interface Props {
  /** an EGP-based figure, shown in the preferred display currency */
  egp?: number;
  /** or a native amount with its own currency */
  amount?: number;
  currency?: Currency;
  opts?: MoneyOpts;
  className?: string;
  tone?: boolean;
}

export function Money({ egp, amount, currency = "EGP", opts, className = "", tone }: Props) {
  const { base, native } = useI18n();
  const v = egp ?? amount ?? 0;
  const text = egp !== undefined ? base(egp, opts) : native(v, currency, opts);
  const color = tone ? (v > 0 ? "text-pos" : v < 0 ? "text-neg" : "") : "";
  return (
    <span className={`money ${color} ${className}`} data-private dir="ltr" style={{ display: "inline-block" }}>
      {text}
    </span>
  );
}

/** Animated, count-up version used for hero totals. */
export function CountMoney({ egp, className = "", opts }: { egp: number; className?: string; opts?: MoneyOpts }) {
  const { base, toDisplay } = useI18n();
  const v = useCountUp(egp);
  void toDisplay;
  return (
    <span className={`money ${className}`} data-private dir="ltr" style={{ display: "inline-block" }} aria-label={base(egp, opts)}>
      {base(v, opts)}
    </span>
  );
}

export function CountNumber({
  value,
  format,
  className = "",
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
}) {
  const v = useCountUp(value);
  return <span className={`num ${className}`}>{format(v)}</span>;
}
