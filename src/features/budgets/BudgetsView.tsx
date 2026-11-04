"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import type { ExpenseCategory } from "@/lib/types";
import { DATA_START, DEMO_MONTH } from "@/lib/constants";
import { addMonths, monthEnd, monthStart } from "@/lib/dates";
import { budgetOverview, lastMonths, monthCategorySpend, type BudgetState } from "@/lib/finance";
import { CATEGORY_ICON, catColor } from "@/lib/meta";
import { formatMonthKey, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { PageHeader } from "@/components/PageHeader";
import { Overlay } from "@/components/ui/Overlay";
import { ConfirmDialog, EmptyState, Ring } from "@/components/ui/misc";
import { ProgressBar } from "@/components/ui/form";
import { Money } from "@/components/ui/Money";
import { useToast } from "@/components/ui/Toast";
import { TransactionRow } from "@/features/transactions/parts";

const STATE_COLOR: Record<BudgetState, string> = { healthy: "var(--accent)", near: "var(--cyan)", over: "var(--amber)" };

export function BudgetsView() {
  const { t, lang } = useI18n();
  const { data, dispatch } = useData();
  const ui = useUI();
  const toast = useToast();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [month, setMonth] = useState(DEMO_MONTH);
  const [del, setDel] = useState<string | null>(null);
  const ov = useMemo(() => budgetOverview(data.budgets, data.transactions, month), [data.budgets, data.transactions, month]);
  const prevSpend = useMemo(() => monthCategorySpend(data.transactions, addMonths(month, -1)), [data.transactions, month]);
  const detailCat = params.get("cat") as ExpenseCategory | null;
  const detail = ov.rows.find((r) => r.budget.category === detailCat) ?? null;
  const sorted = [...ov.rows].sort((a, b) => b.budget.limit - a.budget.limit);
  const canPrev = addMonths(month, -1) >= DATA_START.slice(0, 7);
  const canNext = month < DEMO_MONTH;
  const delBudget = data.budgets.find((b) => b.id === del);

  return (
    <div>
      <PageHeader
        eyebrow={t("nav.planning")}
        title={t("nav.budgets")}
        sub={t("budget.pageSub")}
        actions={
          <>
            <div className="flex items-center gap-1 rounded-xl border border-line bg-surface px-1 py-1">
              <button className="btn btn-ghost btn-icon btn-sm" disabled={!canPrev} onClick={() => setMonth(addMonths(month, -1))} aria-label={t("common.prev")}><ChevronLeft size={17} className="rtl:-scale-x-100" /></button>
              <span className="min-w-[110px] text-center text-[13px] font-bold" aria-live="polite">{formatMonthKey(month, lang, "long")}</span>
              <button className="btn btn-ghost btn-icon btn-sm" disabled={!canNext} onClick={() => setMonth(addMonths(month, 1))} aria-label={t("common.next")}><ChevronRight size={17} className="rtl:-scale-x-100" /></button>
            </div>
            <button className="btn btn-primary" onClick={() => ui.openBudget()}><Plus size={17} /> {t("budget.create")}</button>
          </>
        }
      />

      {data.budgets.length === 0 ? (
        <div className="panel"><EmptyState icon={<Wallet size={28} />} title={t("budget.empty")} body={t("budget.emptyBody")} action={<button className="btn btn-primary" onClick={() => ui.openBudget()}>{t("budget.create")}</button>} /></div>
      ) : (
        <>
          <section className="panel mb-6 grid gap-8 p-5 md:p-8 lg:grid-cols-[auto_1fr]" aria-label={t("budget.overview")}>
            <div className="flex items-center gap-6">
              <Ring value={ov.utilization} size={150} stroke={14} color={ov.utilization >= 1 ? "var(--amber)" : "var(--accent)"}>
                <div className="text-center"><p className="num text-[30px] font-extrabold leading-none">{formatPercent(ov.utilization * 100, lang, 0)}</p><p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-ink3">{t("budget.used")}</p></div>
              </Ring>
            </div>
            <div className="grid content-center gap-6 sm:grid-cols-3">
              <Fig label={t("budget.total")} v={<Money egp={ov.allocated} opts={{ decimals: 0 }} />} />
              <Fig label={t("budget.spent")} v={<Money egp={ov.spent} opts={{ decimals: 0 }} />} />
              <Fig label={ov.remaining >= 0 ? t("budget.remaining") : t("budget.overBy")} v={<Money egp={Math.abs(ov.remaining)} opts={{ decimals: 0 }} className={ov.remaining >= 0 ? "text-pos" : "text-amber"} />} />
              <div className="sm:col-span-3">
                <p className="eyebrow mb-2">{t("budget.distribution")}</p>
                <div className="flex h-9 gap-1 overflow-hidden rounded-xl" role="img" aria-label={t("budget.distribution")}>
                  {sorted.map((r) => (
                    <motion.button
                      key={r.budget.id}
                      title={`${t(`cat.${r.budget.category}`)}`}
                      onClick={() => router.push(`${path}?cat=${r.budget.category}`, { scroll: false })}
                      className="group relative h-full overflow-hidden rounded-md"
                      style={{ background: `color-mix(in srgb, ${catColor(r.budget.category)} 20%, var(--surface-3))` }}
                      initial={{ flexGrow: 0 }}
                      animate={{ flexGrow: r.budget.limit }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <motion.span className="absolute inset-y-0 start-0" style={{ background: catColor(r.budget.category) }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, r.pct * 100)}%` }} transition={{ duration: 1, delay: 0.2 }} />
                    </motion.button>
                  ))}
                </div>
                <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink3">
                  {sorted.map((r) => <li key={r.budget.id} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm" style={{ background: catColor(r.budget.category) }} />{t(`cat.${r.budget.category}`)}</li>)}
                </ul>
              </div>
            </div>
          </section>

          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sorted.map((r, i) => {
              const Icon = CATEGORY_ICON[r.budget.category];
              const c = catColor(r.budget.category);
              const prev = prevSpend[r.budget.category] ?? 0;
              const delta = prev ? ((r.spent - prev) / prev) * 100 : 0;
              return (
                <motion.li key={r.budget.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <button onClick={() => router.push(`${path}?cat=${r.budget.category}`, { scroll: false })} className="block h-full w-full rounded-[20px] border border-line bg-surface p-5 text-start transition-colors hover:border-line2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${c} 15%, transparent)`, color: c }}><Icon size={19} /></span><span className="text-[15px] font-extrabold">{t(`cat.${r.budget.category}`)}</span></span>
                      <span className="chip" style={{ color: STATE_COLOR[r.state] === "var(--accent)" ? "var(--accent-ink)" : STATE_COLOR[r.state], background: `color-mix(in srgb, ${STATE_COLOR[r.state]} 14%, transparent)` }}>{t(`budget.state.${r.state}`)}</span>
                    </div>
                    <div className="mt-5 flex items-baseline justify-between">
                      <p className="text-[24px] font-extrabold tracking-tight"><Money egp={r.spent} opts={{ decimals: 0 }} /></p>
                      <p className="text-[12px] text-ink3">/ <Money egp={r.budget.limit} opts={{ decimals: 0 }} /></p>
                    </div>
                    <div className="mt-3"><ProgressBar value={r.pct} color={STATE_COLOR[r.state]} height={8} label={t(`cat.${r.budget.category}`)} /></div>
                    <div className="mt-3 flex justify-between text-[12px] text-ink2">
                      <span>{r.remaining >= 0 ? t("budget.leftAmount", { n: "" }) : t("budget.overBy")} <Money egp={Math.abs(r.remaining)} opts={{ decimals: 0 }} className="font-bold text-ink" /></span>
                      <span className="num text-ink3">{prev ? formatPercent(delta, lang, 0, true) : "—"} {t("budget.vsPrev")}</span>
                    </div>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </>
      )}

      <Overlay open={!!detail} onClose={() => router.replace(path, { scroll: false })} variant="drawer" size="md" title={detail ? t(`cat.${detail.budget.category}`) : ""} eyebrow={formatMonthKey(month, lang, "long")}>
        {detail && <BudgetDetail row={detail} month={month} onEdit={() => ui.openBudget(detail.budget.id)} onDelete={() => setDel(detail.budget.id)} />}
      </Overlay>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t("budget.delete")} body={t("budget.deleteBody", { category: delBudget ? t(`cat.${delBudget.category}`) : "" })} confirmLabel={t("common.delete")} onConfirm={() => { if (del) { dispatch({ type: "budget/delete", id: del }); router.replace(path, { scroll: false }); toast("success", t("budget.deleted")); } }} />
    </div>
  );
}

function Fig({ label, v }: { label: string; v: React.ReactNode }) {
  return <div><p className="eyebrow">{label}</p><p className="mt-1.5 text-[26px] font-extrabold tracking-tight">{v}</p></div>;
}

function BudgetDetail({ row, month, onEdit, onDelete }: { row: ReturnType<typeof budgetOverview>["rows"][number]; month: string; onEdit: () => void; onDelete: () => void }) {
  const { t, lang } = useI18n();
  const { data } = useData();
  const router = useRouter();
  const cat = row.budget.category;
  const txs = data.transactions.filter((x) => x.category === cat && x.type === "expense" && x.date >= monthStart(month) && x.date <= monthEnd(month));
  const hist = lastMonths(6, month).map((m) => ({ m, v: monthCategorySpend(data.transactions, m)[cat] ?? 0 }));
  const max = Math.max(row.budget.limit, ...hist.map((h) => h.v));
  return (
    <div>
      <p className="text-[40px] font-extrabold tracking-tight"><Money egp={row.spent} opts={{ decimals: 0 }} /></p>
      <p className="text-[13px] text-ink2">{t("budget.ofTotal", { total: "" })} <Money egp={row.budget.limit} opts={{ decimals: 0 }} className="font-bold text-ink" /> · {t(`budget.state.${row.state}`)}</p>
      <div className="mt-4"><ProgressBar value={row.pct} color={STATE_COLOR[row.state]} height={10} label={t(`cat.${cat}`)} /></div>

      <p className="eyebrow mb-3 mt-8">{t("budget.history")}</p>
      <div className="relative flex h-32 items-end gap-2.5">
        <div className="absolute inset-x-0 border-t border-dashed border-line2" style={{ bottom: 20 + (row.budget.limit / max) * 96 }}><span className="absolute -top-5 end-0 text-[10.5px] text-ink3">{t("budget.limit")}</span></div>
        {hist.map((h) => (
          <div key={h.m} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full flex-1 items-end"><motion.div className="w-full rounded-t-md" style={{ background: h.m === month ? catColor(cat) : "var(--surface-3)" }} initial={{ height: 0 }} animate={{ height: Math.max(4, (h.v / max) * 96) }} transition={{ duration: 0.7 }} /></div>
            <span className="text-[10.5px] text-ink3">{formatMonthKey(h.m, lang)}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex gap-2.5">
        <button className="btn" onClick={onEdit}><Pencil size={15} /> {t("common.edit")}</button>
        <button className="btn btn-danger" onClick={onDelete}><Trash2 size={15} /> {t("common.delete")}</button>
      </div>

      <p className="eyebrow mb-1 mt-8">{t("budget.txs")} · {txs.length}</p>
      {txs.length === 0 ? <p className="text-[13px] text-ink3">{t("tx.emptyFiltered")}</p> : (
        <ul className="-mx-3">{txs.map((x, i) => <TransactionRow key={x.id} tx={x} index={i} showAccount={false} onOpen={(tx) => router.push(`/transactions?tx=${tx.id}`)} />)}</ul>
      )}
    </div>
  );
}
