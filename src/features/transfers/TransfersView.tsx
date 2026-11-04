"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarClock, Pause, Pencil, Play, Plus, Repeat, Trash2 } from "lucide-react";
import type { RecurringPayment, Currency, ExpenseCategory } from "@/lib/types";
import { EXPENSE_CATEGORIES } from "@/lib/types";
import { DEMO_TODAY, USD_EGP } from "@/lib/constants";
import { toEgp, upcomingDates } from "@/lib/finance";
import { CATEGORY_ICON, catColor } from "@/lib/meta";
import { recurringSchema } from "@/lib/schemas";
import { formatDate } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { uid } from "@/store/actions";
import { PageHeader } from "@/components/PageHeader";
import { Overlay } from "@/components/ui/Overlay";
import { ConfirmDialog, EmptyState } from "@/components/ui/misc";
import { Field, Segmented, validate } from "@/components/ui/form";
import { Money } from "@/components/ui/Money";
import { useToast } from "@/components/ui/Toast";
import { TransactionRow } from "@/features/transactions/parts";
import { TransferWizard } from "./TransferWizard";

type Tab = "send" | "recurring" | "history";

export function TransfersView() {
  const { t } = useI18n();
  const { data } = useData();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const tab = (params.get("tab") as Tab) || "send";
  const setTab = (v: Tab) => router.replace(`${path}?tab=${v}`, { scroll: false });
  const history = data.transactions.filter((x) => x.type === "transfer");

  return (
    <div>
      <PageHeader eyebrow={t("nav.money")} title={t("nav.transfers")} sub={t("transfer.pageSub")} actions={
        <Segmented id="trtab" ariaLabel={t("nav.transfers")} value={tab} onChange={setTab} options={[{ value: "send", label: t("transfer.tab.send") }, { value: "recurring", label: t("transfer.tab.recurring") }, { value: "history", label: t("transfer.tab.history") }]} />
      } />

      {tab === "send" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="panel p-5 md:p-8" aria-label={t("transfer.title")}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold">{t("transfer.title")}</h3>
              <span className="chip" style={{ background: "var(--accent-soft)", color: "var(--accent-ink)" }}>{t("demo.simulated")}</span>
            </div>
            <TransferWizard />
          </section>
          <aside className="space-y-5">
            <div className="panel p-5">
              <p className="eyebrow mb-3">{t("transfer.demoRates")}</p>
              <p className="num text-[22px] font-extrabold">1 USD = {USD_EGP.toFixed(2)} EGP</p>
              <p className="mt-1 text-[12px] text-ink3">{t("transfer.rateNote")}</p>
              <p className="mt-4 text-[12.5px] text-ink2">{t("transfer.feeNote")}</p>
            </div>
            <div className="panel p-3">
              <p className="eyebrow px-3 pb-1 pt-3">{t("transfer.recent")}</p>
              {history.length === 0 ? <p className="px-3 pb-4 text-[13px] text-ink3">{t("transfer.noHistory")}</p> : (
                <ul>{history.slice(0, 4).map((x, i) => <TransactionRow key={x.id} tx={x} index={i} showAccount={false} onOpen={(tx) => router.push(`/transactions?tx=${tx.id}`)} />)}</ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {tab === "history" && (
        <div className="panel p-2 md:p-3">
          {history.length === 0 ? <EmptyState icon={<Repeat size={26} />} title={t("transfer.noHistory")} body={t("transfer.noHistoryBody")} /> : (
            <ul>{history.map((x, i) => <TransactionRow key={x.id} tx={x} index={i} onOpen={(tx) => router.push(`/transactions?tx=${tx.id}`)} />)}</ul>
          )}
        </div>
      )}

      {tab === "recurring" && <RecurringManager />}
    </div>
  );
}

/* ───────── recurring payments ───────── */
function RecurringManager() {
  const { t, lang, pick } = useI18n();
  const { data, dispatch } = useData();
  const toast = useToast();
  const [edit, setEdit] = useState<RecurringPayment | "new" | null>(null);
  const [del, setDel] = useState<RecurringPayment | null>(null);
  const monthly = data.recurring.filter((r) => r.active).reduce((s, r) => s + toEgp(r.amount, r.currency), 0);
  const list = [...data.recurring].sort((a, b) => a.day - b.day);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{t("dash.monthlyCommitted")}</p>
          <p className="mt-1 text-[32px] font-extrabold tracking-tight"><Money egp={monthly} opts={{ decimals: 0 }} /></p>
          <p className="text-[12px] text-ink3">{t("rec.note")}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEdit("new")}><Plus size={17} /> {t("rec.add")}</button>
      </div>

      {list.length === 0 ? (
        <div className="panel"><EmptyState icon={<CalendarClock size={26} />} title={t("rec.empty")} body={t("rec.emptyBody")} action={<button className="btn btn-primary" onClick={() => setEdit("new")}>{t("rec.add")}</button>} /></div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((r) => {
            const Icon = CATEGORY_ICON[r.category];
            const dates = upcomingDates(r, DEMO_TODAY, 3);
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-surface p-4" style={{ opacity: r.active ? 1 : 0.6 }}>
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${catColor(r.category)} 15%, transparent)`, color: catColor(r.category) }}><Icon size={20} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">{pick(r.name, r.ar?.name)}</p>
                    <p className="text-[12px] text-ink3">{t(`cat.${r.category}`)} · {t("rec.everyMonth", { day: r.day })}</p>
                  </div>
                  <p className="text-[15px] font-extrabold"><Money amount={r.amount} currency={r.currency} opts={{ decimals: 0 }} /></p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink2">
                  <span className="eyebrow !text-[10px]">{r.active ? t("rec.next") : t("rec.paused")}</span>
                  {r.active && dates.map((d) => <span key={d} className="chip">{formatDate(d, lang, "dayMonth")}</span>)}
                </div>
                <div className="mt-3 flex gap-1.5 border-t border-line pt-3">
                  <button className="btn btn-sm" onClick={() => { dispatch({ type: "rec/toggle", id: r.id }); toast("info", r.active ? t("rec.pausedToast") : t("rec.resumedToast"), r.name); }}>
                    {r.active ? <Pause size={14} /> : <Play size={14} />} {r.active ? t("rec.pause") : t("rec.resume")}
                  </button>
                  <button className="btn btn-sm" onClick={() => setEdit(r)}><Pencil size={14} /> {t("common.edit")}</button>
                  <button className="btn btn-sm btn-danger ms-auto" onClick={() => setDel(r)} aria-label={t("common.delete")}><Trash2 size={14} /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <RecurringForm editing={edit} onClose={() => setEdit(null)} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t("rec.delete")} body={t("rec.deleteBody", { name: del?.name ?? "" })} confirmLabel={t("common.delete")} onConfirm={() => { if (del) { dispatch({ type: "rec/delete", id: del.id }); toast("success", t("rec.deleted")); } }} />
    </div>
  );
}

function RecurringForm({ editing, onClose }: { editing: RecurringPayment | "new" | null; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { data, dispatch } = useData();
  const toast = useToast();
  const isEdit = editing && editing !== "new";
  const [f, setF] = useState({ name: "", amount: "", currency: "EGP" as Currency, category: "subscriptions" as ExpenseCategory, accountId: "acc_current", day: "1" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!editing) return;
    setErrors({});
    setF(editing === "new" ? { name: "", amount: "", currency: "EGP", category: "subscriptions", accountId: data.accounts[0]?.id ?? "", day: "1" } : { name: editing.name, amount: String(editing.amount), currency: editing.currency, category: editing.category, accountId: editing.accountId, day: String(editing.day) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(recurringSchema, f);
    if (!v.ok) return setErrors(v.errors);
    const base = isEdit ? (editing as RecurringPayment) : null;
    dispatch({ type: "rec/upsert", payment: { id: base?.id ?? uid("rec"), name: v.data.name, ar: base && base.name === v.data.name ? base.ar : undefined, amount: Number(v.data.amount), currency: v.data.currency, category: v.data.category, accountId: v.data.accountId, day: Number(v.data.day), active: base?.active ?? true } });
    toast("success", isEdit ? t("rec.updated") : t("rec.added"), v.data.name);
    onClose();
  };

  return (
    <Overlay open={!!editing} onClose={onClose} title={isEdit ? t("rec.edit") : t("rec.add")} description={t("rec.formDesc")} size="md"
      footer={<><button className="btn" onClick={onClose}>{t("common.cancel")}</button><button type="submit" form="rec-form" className="btn btn-primary">{t("common.save")}</button></>}>
      <form id="rec-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label={t("rec.name")} error={errors.name && t(errors.name)}>{(p) => <input {...p} data-autofocus className="input" value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={40} />}</Field>
        <div className="grid grid-cols-[1fr_110px] gap-3">
          <Field label={t("tx.amount")} error={errors.amount && t(errors.amount)}>{(p) => <input {...p} className="input mono" dir="ltr" inputMode="decimal" value={f.amount} onChange={(e) => set("amount", e.target.value.replace(/[^0-9.]/g, ""))} />}</Field>
          <Field label={t("tx.currency")}>{(p) => <select {...p} className="input" value={f.currency} onChange={(e) => set("currency", e.target.value as Currency)}><option>EGP</option><option>USD</option></select>}</Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("tx.category")} error={errors.category && t(errors.category)}>{(p) => <select {...p} className="input" value={f.category} onChange={(e) => set("category", e.target.value as ExpenseCategory)}>{EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}</select>}</Field>
          <Field label={t("rec.day")} error={errors.day && t(errors.day)} hint={t("rec.dayHint")}>{(p) => <input {...p} className="input mono" dir="ltr" inputMode="numeric" value={f.day} onChange={(e) => set("day", e.target.value.replace(/\D/g, ""))} />}</Field>
        </div>
        <Field label={t("tx.account")}>{(p) => <select {...p} className="input" value={f.accountId} onChange={(e) => set("accountId", e.target.value)}>{data.accounts.map((a) => <option key={a.id} value={a.id}>{pick(a.name, a.ar?.name)} · {a.mask}</option>)}</select>}</Field>
        <p className="text-[11.5px] text-ink3">{t("rec.note")}</p>
      </form>
    </Overlay>
  );
}
