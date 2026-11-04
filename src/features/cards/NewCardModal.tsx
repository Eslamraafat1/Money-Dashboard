"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { CardStyle } from "@/lib/types";
import { cardLimitSchema, nicknameSchema } from "@/lib/schemas";
import { useData } from "@/store/data";
import { useI18n, usePrefs } from "@/store/prefs";
import { uid } from "@/store/actions";
import { Overlay } from "@/components/ui/Overlay";
import { Field } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";

const STYLES: CardStyle[] = ["midnight", "violet", "silver", "metal"];
const SWATCH: Record<CardStyle, string> = {
  midnight: "linear-gradient(135deg,#05070d,#1a2342 60%,#c8f169)",
  violet: "linear-gradient(135deg,#1a1040,#6a4fe0)",
  silver: "linear-gradient(135deg,#f4f6f9,#aeb6c3)",
  metal: "linear-gradient(135deg,#3b3226,#d9c291)",
};
const digits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

/** Creates a purely fictional virtual card — the number is random and never a valid PAN. */
export function NewCardButton() {
  const { t } = useI18n();
  const { prefs } = usePrefs();
  const { data, dispatch } = useData();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [nick, setNick] = useState("");
  const [limit, setLimit] = useState("10000");
  const [style, setStyle] = useState<CardStyle>("violet");
  const [errs, setErrs] = useState<{ nick?: string; limit?: string }>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = nicknameSchema.safeParse(nick);
    const l = cardLimitSchema.safeParse(limit);
    if (!n.success || !l.success) return setErrs({ nick: n.success ? undefined : n.error.issues[0].message, limit: l.success ? undefined : l.error.issues[0].message });
    dispatch({
      type: "card/add",
      card: {
        id: uid("card"),
        nickname: n.data,
        style,
        holder: prefs.profile.name.toUpperCase(),
        number: `9402 ${digits(4)} ${digits(4)} ${digits(4)}`,
        expiry: "10/31",
        cvv: digits(3),
        network: "PULSE·NET",
        limit: Number(l.data),
        currency: "EGP",
        frozen: false,
        accountId: data.accounts.find((a) => a.type === "current")?.id ?? data.accounts[0].id,
      },
    });
    toast("success", t("card.created"), n.data);
    setOpen(false);
    setNick("");
    setErrs({});
  };

  return (
    <>
      <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={17} /> {t("card.new")}</button>
      <Overlay open={open} onClose={() => setOpen(false)} size="sm" title={t("card.new")} eyebrow={t("card.fictional")}
        footer={<><button className="btn" onClick={() => setOpen(false)}>{t("common.cancel")}</button><button type="submit" form="card-form" className="btn btn-primary">{t("card.create")}</button></>}>
        <form id="card-form" onSubmit={submit} noValidate className="space-y-4">
          <Field label={t("card.nickname")} error={errs.nick && t(errs.nick)}>{(p) => <input {...p} data-autofocus className="input" value={nick} maxLength={24} onChange={(e) => setNick(e.target.value)} />}</Field>
          <Field label={t("card.setLimit")} error={errs.limit && t(errs.limit)} hint="EGP">{(p) => <input {...p} className="input mono" dir="ltr" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^0-9.]/g, ""))} />}</Field>
          <fieldset>
            <legend className="mb-1.5 text-[12.5px] font-semibold text-ink2">{t("card.style")}</legend>
            <div className="flex gap-3">
              {STYLES.map((s) => (
                <button type="button" key={s} aria-label={s} aria-pressed={style === s} onClick={() => setStyle(s)} className="h-12 w-20 rounded-xl border-2" style={{ background: SWATCH[s], borderColor: style === s ? "var(--accent)" : "transparent" }} />
              ))}
            </div>
          </fieldset>
          <p className="text-[11.5px] text-ink3">{t("card.disclaimer")}</p>
        </form>
      </Overlay>
    </>
  );
}
