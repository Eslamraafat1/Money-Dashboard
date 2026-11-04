"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, ArrowDown, ArrowRight, Check, Copy, ShieldAlert } from "lucide-react";
import type { Currency, Transaction } from "@/lib/types";
import { convert } from "@/lib/finance";
import { USD_EGP } from "@/lib/constants";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { quoteTransfer, useActions } from "@/store/actions";
import { AccountPicker } from "@/components/ui/AccountPicker";
import { Field, Segmented } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";

const STEPS = ["source", "destination", "amount", "review", "confirm"] as const;

export function TransferWizard({
  initialFrom,
  initialTo,
  onClose,
}: {
  initialFrom?: string;
  initialTo?: string;
  onClose?: () => void;
}) {
  const { t, pick, native } = useI18n();
  const { data } = useData();
  const actions = useActions();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [fromId, setFromId] = useState(initialFrom ?? "acc_current");
  const [toId, setToId] = useState(initialTo ?? "");
  const [amountStr, setAmountStr] = useState("");
  const [currency, setCurrency] = useState<Currency>("EGP");
  const [note, setNote] = useState("");
  const [ack, setAck] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Transaction | null>(null);

  const from = data.accounts.find((a) => a.id === fromId);
  const to = data.accounts.find((a) => a.id === toId);
  const amount = Number(amountStr);
  const q = useMemo(() => (from && to && amount > 0 ? quoteTransfer(from, to, amount, currency) : null), [from, to, amount, currency]);
  const insufficient = !!(q && from && q.total > from.balance + 1e-9);

  const next = () => {
    setError("");
    if (step === 0 && !from) return setError("err.required");
    if (step === 1 && !to) return setError("err.pickDestination");
    if (step === 2) {
      if (!(amount > 0)) return setError("err.amount");
      if (insufficient) return setError("err.insufficient");
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const confirm = () => {
    if (!from || !to) return;
    const r = actions.transfer({ fromId, toId, amount, currency, note });
    if (!r.ok) {
      setError(r.error);
      setStep(2);
      toast("error", t("transfer.failed"), t(r.error));
      return;
    }
    setDone(r.value);
    toast("success", t("transfer.done"), r.value.reference);
  };

  const reset = () => {
    setStep(0);
    setToId("");
    setAmountStr("");
    setNote("");
    setAck(false);
    setError("");
    setDone(null);
  };

  const pct = (p: number) => {
    if (!from) return;
    const cap = convert(from.balance, from.currency, currency);
    setAmountStr(String(Math.floor(cap * p * 100) / 100));
  };

  return (
    <div>
      <ol className="mb-7 flex items-center gap-1.5" aria-label={t("transfer.steps")}>
        {STEPS.map((s, i) => {
          const active = i === step;
          const complete = i < step || !!done;
          return (
            <li key={s} className="flex flex-1 items-center gap-1.5" aria-current={active ? "step" : undefined}>
              <span
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[11.5px] font-extrabold transition-colors"
                style={{
                  background: complete ? "var(--accent)" : active ? "var(--accent-soft)" : "transparent",
                  color: complete ? "var(--accent-fg)" : active ? "var(--accent-ink)" : "var(--text-3)",
                  borderColor: complete || active ? "var(--accent)" : "var(--border-strong)",
                }}
              >
                {complete ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span className={`hidden truncate text-[12px] font-semibold lg:block ${active ? "text-ink" : "text-ink3"}`}>{t(`transfer.step.${s}`)}</span>
              {i < STEPS.length - 1 && <span className="h-px flex-1 bg-line2" aria-hidden />}
            </li>
          );
        })}
      </ol>

      <div className="min-h-[300px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={done ? "done" : step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {done ? (
              <Receipt tx={done} onAnother={reset} onClose={onClose} />
            ) : step === 0 ? (
              <>
                <h3 className="mb-1 text-lg font-bold">{t("transfer.chooseSource")}</h3>
                <p className="mb-4 text-[13px] text-ink2">{t("transfer.chooseSourceHint")}</p>
                <AccountPicker accounts={data.accounts.filter((a) => a.status === "active")} value={fromId} onChange={(id) => { setFromId(id); if (id === toId) setToId(""); }} label={t("transfer.step.source")} />
              </>
            ) : step === 1 ? (
              <>
                <h3 className="mb-1 text-lg font-bold">{t("transfer.chooseDest")}</h3>
                <p className="mb-4 text-[13px] text-ink2">{t("transfer.chooseDestHint")}</p>
                <AccountPicker accounts={data.accounts} value={toId} onChange={setToId} label={t("transfer.step.destination")} disabledIds={[fromId]} />
              </>
            ) : step === 2 && from && to ? (
              <>
                <h3 className="mb-4 text-lg font-bold">{t("transfer.enterAmount")}</h3>
                <div className="grid grid-cols-[1fr_auto] items-end gap-3">
                  <Field label={t("tx.amount")} error={error && step === 2 ? t(error) : undefined}>
                    {(p) => <input {...p} data-autofocus className="input mono !min-h-[56px] !text-2xl" dir="ltr" inputMode="decimal" value={amountStr} onChange={(e) => { setAmountStr(e.target.value.replace(/[^0-9.]/g, "")); setError(""); }} placeholder="0.00" />}
                  </Field>
                  <Segmented id="trcur" ariaLabel={t("tx.currency")} value={currency} onChange={setCurrency} options={[{ value: "EGP", label: "EGP" }, { value: "USD", label: "USD" }]} />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[0.25, 0.5, 1].map((p) => (
                    <button key={p} type="button" className="chip !px-3 !py-1 hover:bg-hover" onClick={() => pct(p)}>{Math.round(p * 100)}%</button>
                  ))}
                  <span className="ms-auto text-[12px] text-ink3">{t("tx.available")}: <span className="money">{native(from.balance, from.currency)}</span></span>
                </div>
                <div className="mt-4">
                  <Field label={t("transfer.note")}>
                    {(p) => <input {...p} className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={60} placeholder={t("transfer.notePh")} />}
                  </Field>
                </div>
                {q && (
                  <dl className="mt-5 space-y-2 rounded-2xl border border-line bg-surface2 p-4 text-[13px]">
                    <Row k={t("transfer.fee")} v={q.fee ? native(q.fee, from.currency) : t("transfer.free")} />
                    {q.cross && <Row k={t("transfer.rate")} v={`1 USD = ${USD_EGP.toFixed(2)} EGP · ${t("transfer.demoRate")}`} />}
                    <Row k={t("transfer.theyGet")} v={native(q.toAmount, to.currency)} strong />
                    {insufficient && <p role="alert" className="flex items-center gap-2 pt-1 text-neg"><AlertCircle size={15} /> {t("err.insufficient")}</p>}
                  </dl>
                )}
              </>
            ) : step === 3 && from && to && q ? (
              <>
                <h3 className="mb-4 text-lg font-bold">{t("transfer.review")}</h3>
                <div className="rounded-2xl border border-line bg-surface2 p-5">
                  <div className="flex items-center gap-3">
                    <Party label={t("transfer.from")} name={pick(from.name, from.ar?.name)} sub={from.mask} />
                    <ArrowRight className="shrink-0 text-accentink rtl:-scale-x-100" />
                    <Party label={t("transfer.to")} name={pick(to.name, to.ar?.name)} sub={to.mask} />
                  </div>
                  <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[13px]">
                    <Row k={t("tx.amount")} v={native(q.amountSrc, from.currency)} />
                    <Row k={t("transfer.fee")} v={q.fee ? native(q.fee, from.currency) : t("transfer.free")} />
                    <Row k={t("transfer.totalDebit")} v={native(q.total, from.currency)} strong />
                    <Row k={t("transfer.theyGet")} v={native(q.toAmount, to.currency)} strong />
                    {q.cross && <Row k={t("transfer.rate")} v={`1 USD = ${USD_EGP.toFixed(2)} EGP`} />}
                    {note && <Row k={t("transfer.note")} v={note} />}
                  </dl>
                </div>
              </>
            ) : step === 4 && from && to && q ? (
              <>
                <h3 className="mb-1 text-lg font-bold">{t("transfer.confirmTitle")}</h3>
                <p className="mb-5 text-[13px] text-ink2">{t("transfer.confirmBody", { amount: native(q.total, from.currency), to: pick(to.name, to.ar?.name) })}</p>
                <div className="flex gap-3 rounded-2xl border border-amber/40 bg-amber/10 p-4 text-[13px]">
                  <ShieldAlert className="mt-0.5 shrink-0 text-amber" size={19} />
                  <div>
                    <p className="font-bold">{t("transfer.simTitle")}</p>
                    <p className="mt-0.5 text-ink2">{t("transfer.simBody")}</p>
                  </div>
                </div>
                <label className="mt-4 flex cursor-pointer items-center gap-3 text-[13.5px] font-semibold">
                  <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={ack} onChange={(e) => setAck(e.target.checked)} />
                  {t("transfer.ack")}
                </label>
                {error && <p role="alert" className="mt-3 text-[13px] text-neg">{t(error)}</p>}
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {!done && (
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
          <button className="btn" onClick={() => (step === 0 ? onClose?.() : setStep((s) => s - 1))} disabled={step === 0 && !onClose}>
            {step === 0 ? t("common.cancel") : t("common.back")}
          </button>
          {step < 4 ? (
            <button className="btn btn-primary" onClick={next}>
              {t("common.continue")} <ArrowRight size={16} className="rtl:-scale-x-100" />
            </button>
          ) : (
            <button className="btn btn-primary" onClick={confirm} disabled={!ack}>
              {t("transfer.confirmBtn")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-ink2">{k}</dt>
      <dd className={`money text-end ${strong ? "text-[15px] font-extrabold" : "font-semibold"}`} data-private>{v}</dd>
    </div>
  );
}
function Party({ label, name, sub }: { label: string; name: string; sub: string }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="eyebrow">{label}</p>
      <p className="truncate font-bold">{name}</p>
      <p className="mono text-[12px] text-ink3">{sub}</p>
    </div>
  );
}

function Receipt({ tx, onAnother, onClose }: { tx: Transaction; onAnother: () => void; onClose?: () => void }) {
  const { t, pick, native } = useI18n();
  const { data } = useData();
  const toast = useToast();
  const to = data.accounts.find((a) => a.id === tx.toAccountId);
  const from = data.accounts.find((a) => a.id === tx.accountId);
  return (
    <div className="text-center">
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 18 }}
        className="relative mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-accent text-accentfg"
      >
        <span className="pulse-dot absolute inset-0 !h-full !w-full !bg-transparent" aria-hidden />
        <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.5 }} />
        </svg>
      </motion.div>
      <h3 className="text-2xl font-extrabold">{t("transfer.done")}</h3>
      <p className="mx-auto mt-1 max-w-sm text-[13.5px] text-ink2">{t("transfer.doneBody")}</p>

      <div className="mx-auto mt-6 max-w-md rounded-2xl border border-dashed border-line2 bg-surface2 p-5 text-start text-[13px]">
        <Row k={t("transfer.reference")} v={tx.reference} strong />
        <div className="h-2" />
        <Row k={t("transfer.from")} v={from ? pick(from.name, from.ar?.name) : ""} />
        <Row k={t("transfer.to")} v={to ? pick(to.name, to.ar?.name) : ""} />
        <Row k={t("tx.amount")} v={native(tx.amount, tx.currency)} />
        <Row k={t("transfer.fee")} v={tx.fee ? native(tx.fee, tx.currency) : t("transfer.free")} />
        <Row k={t("transfer.theyGet")} v={native(tx.toAmount ?? 0, to?.currency ?? tx.currency)} strong />
        {from && <Row k={t("transfer.newBalance")} v={native(from.balance, from.currency)} />}
        <p className="mt-3 text-center text-[11px] font-bold uppercase tracking-widest text-ink3">{t("demo.simulated")}</p>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(tx.reference); toast("info", t("common.copied"), tx.reference); }}>
          <Copy size={15} /> {t("transfer.copyRef")}
        </button>
        <Link className="btn" href={`/transactions?tx=${tx.id}`} onClick={onClose}>{t("transfer.viewTx")}</Link>
        <button className="btn btn-primary" onClick={onAnother}>{t("transfer.another")} <ArrowDown size={0} /></button>
      </div>
    </div>
  );
}
