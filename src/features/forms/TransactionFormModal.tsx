"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type Currency, type TxType } from "@/lib/types";
import { DEMO_TODAY } from "@/lib/constants";
import { transactionSchema } from "@/lib/schemas";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { useActions } from "@/store/actions";
import { Overlay } from "@/components/ui/Overlay";
import { Field, Segmented, validate } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";

type Form = {
  type: TxType;
  description: string;
  amount: string;
  currency: Currency;
  category: string;
  accountId: string;
  date: string;
  notes: string;
};

const blank = (accountId: string): Form => ({
  type: "expense",
  description: "",
  amount: "",
  currency: "EGP",
  category: "food",
  accountId,
  date: DEMO_TODAY,
  notes: "",
});

export function TransactionFormModal() {
  const ui = useUI();
  const { t, pick, base, native } = useI18n();
  const { data } = useData();
  const actions = useActions();
  const toast = useToast();
  const [f, setF] = useState<Form>(blank("acc_current"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (ui.txForm.open) {
      const p = ui.txForm.preset ?? {};
      setF({ ...blank(data.accounts[0]?.id ?? ""), ...p, amount: p.amount ? String(p.amount) : "", notes: p.notes ?? "", description: p.description ?? "" } as Form);
      setErrors({});
      setFormError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.txForm.open]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((s) => {
      const next = { ...s, [k]: v };
      if (k === "type") next.category = v === "income" ? "salary" : "food";
      if (k === "accountId") next.currency = data.accounts.find((a) => a.id === v)?.currency ?? s.currency;
      return next;
    });
    setErrors((e) => ({ ...e, [k]: "" }));
    setFormError("");
  };

  const cats = f.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(transactionSchema, { ...f, notes: f.notes || undefined });
    if (!v.ok) {
      setErrors(v.errors);
      return;
    }
    const r = actions.addTransaction({ ...v.data, amount: Number(v.data.amount), type: v.data.type });
    if (!r.ok) {
      setFormError(r.error);
      return;
    }
    ui.closeTx();
    toast("success", t("tx.added"), `${pick(r.value.merchant)} · ${native(r.value.amount, r.value.currency)}`);
  };

  const acc = data.accounts.find((a) => a.id === f.accountId);

  return (
    <Overlay
      open={ui.txForm.open}
      onClose={ui.closeTx}
      title={t("tx.add")}
      description={t("tx.addDesc")}
      eyebrow={t("demo.badge")}
      footer={
        <>
          <button type="button" className="btn" onClick={ui.closeTx}>{t("common.cancel")}</button>
          <button type="submit" form="tx-form" className="btn btn-primary">{t("tx.save")}</button>
        </>
      }
    >
      <form id="tx-form" onSubmit={submit} noValidate className="space-y-4">
        <Segmented
          id="txtype"
          ariaLabel={t("tx.type")}
          value={f.type}
          onChange={(v) => set("type", v)}
          options={[
            { value: "expense", label: t("type.expense") },
            { value: "income", label: t("type.income") },
          ]}
        />
        <button
          type="button"
          className="ms-2 text-[12.5px] font-semibold text-accentink underline-offset-4 hover:underline"
          onClick={() => {
            ui.closeTx();
            ui.openTransfer();
          }}
        >
          {t("tx.orTransfer")}
        </button>

        <Field label={t("tx.description")} error={errors.description && t(errors.description)}>
          {(p) => (
            <input {...p} data-autofocus className="input" value={f.description} onChange={(e) => set("description", e.target.value)} placeholder={t("tx.descriptionPh")} maxLength={80} />
          )}
        </Field>

        <div className="grid grid-cols-[1fr_120px] gap-3">
          <Field label={t("tx.amount")} error={errors.amount && t(errors.amount)}>
            {(p) => (
              <input {...p} className="input mono" inputMode="decimal" dir="ltr" value={f.amount} onChange={(e) => set("amount", e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" />
            )}
          </Field>
          <Field label={t("tx.currency")}>
            {(p) => (
              <select {...p} className="input" value={f.currency} onChange={(e) => set("currency", e.target.value as Currency)}>
                <option value="EGP">EGP</option>
                <option value="USD">USD</option>
              </select>
            )}
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("tx.category")} error={errors.category && t(errors.category)}>
            {(p) => (
              <select {...p} className="input" value={f.category} onChange={(e) => set("category", e.target.value)}>
                {cats.map((c) => (
                  <option key={c} value={c}>{t(`cat.${c}`)}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label={t("tx.account")} error={errors.accountId && t(errors.accountId)}>
            {(p) => (
              <select {...p} className="input" value={f.accountId} onChange={(e) => set("accountId", e.target.value)}>
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{pick(a.name, a.ar?.name)} · {a.mask}</option>
                ))}
              </select>
            )}
          </Field>
        </div>
        {acc && <p className="-mt-2 text-[12px] text-ink3">{t("tx.available")}: <span className="money">{native(acc.balance, acc.currency)}</span> {f.currency !== acc.currency && `· ${t("tx.converted")}`}</p>}

        <Field label={t("tx.date")} error={errors.date && t(errors.date)}>
          {(p) => <input {...p} type="date" className="input" value={f.date} onChange={(e) => set("date", e.target.value)} />}
        </Field>
        <Field label={t("tx.notes")} error={errors.notes && t(errors.notes)}>
          {(p) => <textarea {...p} className="input" value={f.notes} onChange={(e) => set("notes", e.target.value)} maxLength={240} />}
        </Field>

        {formError && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-neg/40 bg-neg/10 p-3 text-[13px] text-neg">
            <AlertCircle size={17} className="mt-0.5 shrink-0" /> {t(formError)}
          </p>
        )}
        <p className="text-[11.5px] text-ink3">{t("demo.noReal")}</p>
        <span className="hidden">{base(0)}</span>
      </form>
    </Overlay>
  );
}
