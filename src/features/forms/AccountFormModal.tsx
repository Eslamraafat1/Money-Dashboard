"use client";

import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import type { AccountType, Currency } from "@/lib/types";
import { DEMO_TODAY } from "@/lib/constants";
import { accountSchema } from "@/lib/schemas";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { uid } from "@/store/actions";
import { Overlay } from "@/components/ui/Overlay";
import { Field, validate } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";

const blank = { name: "", type: "current" as AccountType, institution: "Pulse Demo Bank", currency: "EGP" as Currency, balance: "0" };

export function AccountFormModal() {
  const ui = useUI();
  const { t } = useI18n();
  const { dispatch } = useData();
  const toast = useToast();
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ui.accountForm) {
      setF(blank);
      setErrors({});
    }
  }, [ui.accountForm]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(accountSchema, f);
    if (!v.ok) return setErrors(v.errors);
    const digits = String(Math.floor(1000 + Math.random() * 9000));
    dispatch({
      type: "account/add",
      account: {
        id: uid("acc"),
        name: v.data.name,
        type: v.data.type,
        institution: v.data.institution,
        currency: v.data.currency,
        balance: Number(v.data.balance),
        mask: `•••• ${digits}`,
        iban: `DEMO XX00 0000 0000 ${digits}`,
        status: "active",
        opened: DEMO_TODAY,
      },
    });
    ui.closeAccount();
    toast("success", t("account.added"), v.data.name);
  };

  return (
    <Overlay
      open={ui.accountForm}
      onClose={ui.closeAccount}
      title={t("account.add")}
      eyebrow={t("demo.badge")}
      footer={
        <>
          <button className="btn" onClick={ui.closeAccount}>{t("common.cancel")}</button>
          <button type="submit" form="acc-form" className="btn btn-primary">{t("account.create")}</button>
        </>
      }
    >
      <p className="mb-4 flex gap-2 rounded-xl border border-line2 bg-surface2 p-3 text-[12.5px] text-ink2">
        <ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber" /> {t("account.simNote")}
      </p>
      <form id="acc-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label={t("account.name")} error={errors.name && t(errors.name)}>
          {(p) => <input {...p} data-autofocus className="input" value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={40} />}
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("account.type")}>
            {(p) => (
              <select {...p} className="input" value={f.type} onChange={(e) => set("type", e.target.value as AccountType)}>
                {(["current", "savings", "wallet", "investment"] as const).map((x) => <option key={x} value={x}>{t(`account.type.${x}`)}</option>)}
              </select>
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
        <Field label={t("account.institution")} error={errors.institution && t(errors.institution)} hint={t("account.institutionHint")}>
          {(p) => <input {...p} className="input" value={f.institution} onChange={(e) => set("institution", e.target.value)} maxLength={40} />}
        </Field>
        <Field label={t("account.openingBalance")} error={errors.balance && t(errors.balance)}>
          {(p) => <input {...p} className="input mono" dir="ltr" inputMode="decimal" value={f.balance} onChange={(e) => set("balance", e.target.value.replace(/[^0-9.]/g, ""))} />}
        </Field>
      </form>
    </Overlay>
  );
}
