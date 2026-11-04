"use client";

import { useEffect, useState } from "react";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/types";
import { budgetSchema } from "@/lib/schemas";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { uid } from "@/store/actions";
import { Overlay } from "@/components/ui/Overlay";
import { Field, validate } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";

export function BudgetFormModal() {
  const ui = useUI();
  const { t, native } = useI18n();
  const { data, dispatch } = useData();
  const toast = useToast();
  const editing = data.budgets.find((b) => b.id === ui.budgetForm.budgetId);
  const used = new Set(data.budgets.filter((b) => b.id !== editing?.id).map((b) => b.category));
  const free = EXPENSE_CATEGORIES.filter((c) => !used.has(c));
  const [category, setCategory] = useState<string>("");
  const [limit, setLimit] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ui.budgetForm.open) {
      setCategory(editing?.category ?? free[0] ?? "");
      setLimit(editing ? String(editing.limit) : "");
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.budgetForm.open, ui.budgetForm.budgetId]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(budgetSchema, { category: category || undefined, limit });
    if (!v.ok) return setErrors(v.errors);
    dispatch({ type: "budget/upsert", budget: { id: editing?.id ?? uid("bud"), category: v.data.category as ExpenseCategory, limit: Number(v.data.limit) } });
    ui.closeBudget();
    toast("success", editing ? t("budget.updated") : t("budget.created"), `${t(`cat.${v.data.category}`)} · ${native(Number(v.data.limit), "EGP", { decimals: 0 })}`);
  };

  return (
    <Overlay
      open={ui.budgetForm.open}
      onClose={ui.closeBudget}
      title={editing ? t("budget.edit") : t("budget.create")}
      description={t("budget.formDesc")}
      size="sm"
      footer={
        <>
          <button className="btn" onClick={ui.closeBudget}>{t("common.cancel")}</button>
          <button type="submit" form="budget-form" className="btn btn-primary">{editing ? t("common.save") : t("budget.create")}</button>
        </>
      }
    >
      {free.length === 0 && !editing ? (
        <p className="text-[14px] text-ink2">{t("budget.allUsed")}</p>
      ) : (
        <form id="budget-form" onSubmit={submit} noValidate className="space-y-4">
          <Field label={t("tx.category")} error={errors.category && t(errors.category)}>
            {(p) => (
              <select {...p} data-autofocus className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {(editing ? EXPENSE_CATEGORIES.filter((c) => c === editing.category || !used.has(c)) : free).map((c) => (
                  <option key={c} value={c}>{t(`cat.${c}`)}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label={t("budget.monthlyLimit")} error={errors.limit && t(errors.limit)} hint="EGP">
            {(p) => <input {...p} className="input mono" dir="ltr" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="5000" />}
          </Field>
        </form>
      )}
    </Overlay>
  );
}
