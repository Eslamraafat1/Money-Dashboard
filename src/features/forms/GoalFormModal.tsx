"use client";

import { useEffect, useState } from "react";
import type { Goal } from "@/lib/types";
import { DEMO_TODAY } from "@/lib/constants";
import { GOAL_ICON, GOAL_ICON_KEYS, HUE_VAR } from "@/lib/meta";
import { goalSchema } from "@/lib/schemas";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { uid } from "@/store/actions";
import { Overlay } from "@/components/ui/Overlay";
import { Field, validate } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";

const HUES: Goal["hue"][] = ["lime", "mint", "cyan", "violet", "amber", "coral"];

export function GoalFormModal() {
  const ui = useUI();
  const { t, pick } = useI18n();
  const { data, dispatch } = useData();
  const toast = useToast();
  const editing = data.goals.find((g) => g.id === ui.goalForm.goalId);
  const [f, setF] = useState({ name: "", target: "", targetDate: "2027-12-31", accountId: "acc_savings", icon: "piggy", hue: "lime" as Goal["hue"] });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ui.goalForm.open) {
      setF(
        editing
          ? { name: editing.name, target: String(editing.target), targetDate: editing.targetDate, accountId: editing.accountId, icon: editing.icon, hue: editing.hue }
          : { name: "", target: "", targetDate: "2027-12-31", accountId: data.accounts.find((a) => a.type === "savings")?.id ?? data.accounts[0].id, icon: "piggy", hue: "lime" },
      );
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.goalForm.open, ui.goalForm.goalId]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(goalSchema, f);
    if (!v.ok) return setErrors(v.errors);
    if (v.data.targetDate <= DEMO_TODAY) return setErrors({ targetDate: "err.futureDate" });
    const base: Goal = editing ?? { id: uid("goal"), name: "", icon: "piggy", target: 0, current: 0, targetDate: "", accountId: "", contributions: [], hue: "lime", createdAt: DEMO_TODAY };
    dispatch({
      type: "goal/upsert",
      goal: { ...base, name: v.data.name, target: Number(v.data.target), targetDate: v.data.targetDate, accountId: v.data.accountId, icon: v.data.icon, hue: v.data.hue, ar: editing && editing.name === v.data.name ? editing.ar : undefined },
    });
    ui.closeGoal();
    toast("success", editing ? t("goal.updated") : t("goal.created"), v.data.name);
  };

  return (
    <Overlay
      open={ui.goalForm.open}
      onClose={ui.closeGoal}
      title={editing ? t("goal.edit") : t("goal.create")}
      description={t("goal.formDesc")}
      footer={
        <>
          <button className="btn" onClick={ui.closeGoal}>{t("common.cancel")}</button>
          <button type="submit" form="goal-form" className="btn btn-primary">{editing ? t("common.save") : t("goal.create")}</button>
        </>
      }
    >
      <form id="goal-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label={t("goal.name")} error={errors.name && t(errors.name)}>
          {(p) => <input {...p} data-autofocus className="input" value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={40} placeholder={t("goal.namePh")} />}
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("goal.target")} error={errors.target && t(errors.target)} hint="EGP">
            {(p) => <input {...p} className="input mono" dir="ltr" inputMode="decimal" value={f.target} onChange={(e) => set("target", e.target.value.replace(/[^0-9.]/g, ""))} placeholder="100000" />}
          </Field>
          <Field label={t("goal.targetDate")} error={errors.targetDate && t(errors.targetDate)}>
            {(p) => <input {...p} type="date" className="input" value={f.targetDate} onChange={(e) => set("targetDate", e.target.value)} />}
          </Field>
        </div>
        <Field label={t("goal.holdingAccount")} error={errors.accountId && t(errors.accountId)}>
          {(p) => (
            <select {...p} className="input" value={f.accountId} onChange={(e) => set("accountId", e.target.value)}>
              {data.accounts.map((a) => <option key={a.id} value={a.id}>{pick(a.name, a.ar?.name)} · {a.mask}</option>)}
            </select>
          )}
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-[12.5px] font-semibold text-ink2">{t("goal.appearance")}</legend>
          <div className="flex flex-wrap gap-2">
            {GOAL_ICON_KEYS.map((k) => {
              const I = GOAL_ICON[k];
              const on = f.icon === k;
              return (
                <button type="button" key={k} aria-pressed={on} aria-label={k} onClick={() => set("icon", k)} className="grid h-11 w-11 place-items-center rounded-xl border" style={{ borderColor: on ? "var(--accent)" : "var(--border)", background: on ? "var(--accent-soft)" : "var(--surface-2)" }}>
                  <I size={19} />
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2">
            {HUES.map((h) => (
              <button type="button" key={h} aria-label={h} aria-pressed={f.hue === h} onClick={() => set("hue", h)} className="h-8 w-8 rounded-full border-2" style={{ background: HUE_VAR[h], borderColor: f.hue === h ? "var(--text)" : "transparent" }} />
            ))}
          </div>
        </fieldset>
      </form>
    </Overlay>
  );
}
