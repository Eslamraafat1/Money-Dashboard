"use client";

import { useState } from "react";
import { Copy, Trash2 } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { catColor } from "@/lib/meta";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useActions } from "@/store/actions";
import { Overlay } from "@/components/ui/Overlay";
import { ConfirmDialog } from "@/components/ui/misc";
import { useToast } from "@/components/ui/Toast";
import { Money } from "@/components/ui/Money";
import { MerchantAvatar, StatusLabel, TxAmount } from "./parts";

export function TransactionDetailsDrawer({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
  const { t, lang, pick } = useI18n();
  const { data } = useData();
  const actions = useActions();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const acc = data.accounts.find((a) => a.id === tx?.accountId);
  const to = data.accounts.find((a) => a.id === tx?.toAccountId);
  const card = data.cards.find((c) => c.id === tx?.cardId);

  const rows: [string, React.ReactNode][] = tx
    ? [
        [t("tx.type"), t(`type.${tx.type}`)],
        [t("tx.category"), <span key="c" className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: catColor(tx.category) }} />{t(`cat.${tx.category}`)}</span>],
        [t("tx.date"), formatDate(tx.date, lang, "long")],
        [t("tx.account"), acc ? `${pick(acc.name, acc.ar?.name)} ${acc.mask}` : "—"],
        ...(to ? ([[t("transfer.to"), `${pick(to.name, to.ar?.name)} ${to.mask}`]] as [string, React.ReactNode][]) : []),
        ...(card ? ([[t("nav.cards"), `${pick(card.nickname, card.ar?.name)} •••• ${card.number.slice(-4)}`]] as [string, React.ReactNode][]) : []),
        [t("tx.currency"), tx.currency],
        ...(tx.fee ? ([[t("transfer.fee"), <Money key="f" amount={tx.fee} currency={tx.currency} />]] as [string, React.ReactNode][]) : []),
        [t("tx.status"), <StatusLabel key="s" status={tx.status} />],
        ...(tx.notes ? ([[t("tx.notes"), tx.notes]] as [string, React.ReactNode][]) : []),
      ]
    : [];

  return (
    <>
      <Overlay open={!!tx} onClose={onClose} variant="drawer" size="sm" title={t("tx.details")} eyebrow={tx ? t(`type.${tx.type}`) : undefined}>
        {tx && (
          <div>
            <div className="flex items-center gap-4">
              <MerchantAvatar tx={tx} size={52} />
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold">{pick(tx.merchant, tx.ar?.merchant)}</p>
                <p className="truncate text-[13px] text-ink2">{pick(tx.description, tx.ar?.description)}</p>
              </div>
            </div>
            <p className="mt-6 text-[38px] font-extrabold leading-none tracking-tight">
              <TxAmount tx={tx} />
            </p>
            {tx.type === "transfer" && tx.toAmount !== undefined && to && (
              <p className="mt-1 text-[12.5px] text-ink3">→ <Money amount={tx.toAmount} currency={to.currency} /></p>
            )}

            <dl className="mt-7 divide-y divide-[var(--border)] border-y border-line">
              {rows.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 py-3 text-[13.5px]">
                  <dt className="text-ink2">{k}</dt>
                  <dd className="text-end font-semibold">{v}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 py-3 text-[13.5px]">
                <dt className="text-ink2">{t("tx.reference")}</dt>
                <dd className="flex items-center gap-2">
                  <span className="mono text-[12.5px] font-semibold" dir="ltr">{tx.reference}</span>
                  <button className="btn btn-ghost btn-icon btn-sm" aria-label={t("common.copy")} onClick={() => { navigator.clipboard?.writeText(tx.reference); toast("info", t("common.copied"), tx.reference); }}>
                    <Copy size={14} />
                  </button>
                </dd>
              </div>
            </dl>

            <button className="btn btn-danger mt-6 w-full" onClick={() => setConfirm(true)}>
              <Trash2 size={16} /> {t("tx.delete")}
            </button>
            <p className="mt-2 text-center text-[11.5px] text-ink3">{t("tx.deleteNote")}</p>
          </div>
        )}
      </Overlay>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t("tx.delete")}
        body={t("tx.deleteBody")}
        confirmLabel={t("common.delete")}
        onConfirm={() => {
          if (tx) actions.deleteTransaction(tx.id);
          onClose();
          toast("success", t("tx.deleted"));
        }}
      />
    </>
  );
}
