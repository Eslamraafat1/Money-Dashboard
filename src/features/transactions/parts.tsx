"use client";

import { motion } from "motion/react";
import { ArrowLeftRight } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { CATEGORY_ICON, catColor } from "@/lib/meta";
import { formatDate } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { Money } from "@/components/ui/Money";

export function MerchantAvatar({ tx, size = 40 }: { tx: Transaction; size?: number }) {
  const Icon = CATEGORY_ICON[tx.category] ?? ArrowLeftRight;
  const color = catColor(tx.category);
  return (
    <span
      className="relative grid shrink-0 place-items-center rounded-xl"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}
      aria-hidden
    >
      <Icon size={size * 0.46} />
    </span>
  );
}

export function StatusLabel({ status }: { status: Transaction["status"] }) {
  const { t } = useI18n();
  const color = status === "completed" ? "var(--positive)" : status === "pending" ? "var(--warning)" : "var(--negative)";
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold" style={{ color }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {t(`status.${status}`)}
    </span>
  );
}

/** Signed amount, coloured only for income so expenses stay calm. */
export function TxAmount({ tx, className = "" }: { tx: Transaction; className?: string }) {
  const sign = tx.type === "income" ? 1 : tx.type === "expense" ? -1 : 0;
  return (
    <span className={`${tx.type === "income" ? "text-pos" : tx.type === "transfer" ? "text-ink2" : ""} ${tx.status === "failed" ? "line-through opacity-60" : ""} ${className}`}>
      <Money amount={sign * tx.amount} currency={tx.currency} opts={{ signed: true, decimals: 2 }} />
    </span>
  );
}

export function TransactionRow({ tx, onOpen, index = 0, showAccount = true }: { tx: Transaction; onOpen: (t: Transaction) => void; index?: number; showAccount?: boolean }) {
  const { t, lang, pick } = useI18n();
  const { data } = useData();
  const acc = data.accounts.find((a) => a.id === tx.accountId);
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 12) * 0.022, duration: 0.3 }}
    >
      <button
        onClick={() => onOpen(tx)}
        className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-2xl px-3 text-start transition-colors hover:bg-hover md:grid-cols-[auto_minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto] md:gap-4 md:px-4"
        style={{ paddingBlock: "var(--row-pad)" }}
      >
        <MerchantAvatar tx={tx} />
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-bold">{pick(tx.merchant, tx.ar?.merchant)}</span>
          <span className="block truncate text-[12px] text-ink3">
            {pick(tx.description, tx.ar?.description)}
            <span className="md:hidden"> · {formatDate(tx.date, lang, "dayMonth")}</span>
          </span>
        </span>
        <span className="hidden min-w-0 md:block">
          <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink2">
            <span className="h-2 w-2 rounded-full" style={{ background: catColor(tx.category) }} />
            <span className="truncate">{t(`cat.${tx.category}`)}</span>
          </span>
          {showAccount && <span className="mono block truncate text-[11px] text-ink3">{acc ? `${pick(acc.name, acc.ar?.name)} ${acc.mask}` : ""}</span>}
        </span>
        <span className="hidden min-w-0 md:block">
          <span className="block text-[12.5px] text-ink2">{formatDate(tx.date, lang, "medium")}</span>
          <StatusLabel status={tx.status} />
        </span>
        <span className="text-end">
          <TxAmount tx={tx} className="block text-[14.5px] font-bold" />
          <span className="md:hidden"><StatusLabel status={tx.status} /></span>
        </span>
      </button>
    </motion.li>
  );
}
