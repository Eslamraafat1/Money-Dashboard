"use client";

import { Check } from "lucide-react";
import type { Account } from "@/lib/types";
import { ACCOUNT_COLOR, ACCOUNT_ICON } from "@/lib/meta";
import { useI18n } from "@/store/prefs";
import { Money } from "./Money";

export function AccountPicker({
  accounts,
  value,
  onChange,
  label,
  disabledIds = [],
}: {
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  disabledIds?: string[];
}) {
  const { t, pick } = useI18n();
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2.5 sm:grid-cols-2">
      {accounts.map((a) => {
        const Icon = ACCOUNT_ICON[a.type];
        const selected = a.id === value;
        const disabled = disabledIds.includes(a.id);
        return (
          <button
            key={a.id}
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(a.id)}
            className="relative flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all disabled:opacity-40"
            style={{
              borderColor: selected ? "var(--accent)" : "var(--border)",
              background: selected ? "var(--accent-soft)" : "var(--surface-2)",
            }}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: "var(--surface-3)", color: ACCOUNT_COLOR[a.type] }}>
              <Icon size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-bold">{pick(a.name, a.ar?.name)}</span>
              <span className="mono block text-[11.5px] text-ink3">{a.mask} · {a.currency}</span>
              <span className="block text-[12.5px] text-ink2">
                <Money amount={a.balance} currency={a.currency} />
              </span>
            </span>
            {selected && (
              <span className="absolute end-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-accent text-accentfg" aria-label={t("common.selected")}>
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
