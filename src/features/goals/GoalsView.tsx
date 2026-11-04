"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import gsap from "gsap";
import { Minus, Pencil, PartyPopper, Plus, Target, Trash2 } from "lucide-react";
import type { Goal } from "@/lib/types";
import { DEMO_TODAY } from "@/lib/constants";
import { diffDays } from "@/lib/dates";
import { contributionSchema } from "@/lib/schemas";
import { GOAL_ICON, HUE_VAR } from "@/lib/meta";
import { formatDate, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { useActions } from "@/store/actions";
import { PageHeader } from "@/components/PageHeader";
import { Overlay } from "@/components/ui/Overlay";
import { ConfirmDialog, EmptyState, Ring } from "@/components/ui/misc";
import { Field, validate } from "@/components/ui/form";
import { Money } from "@/components/ui/Money";
import { useToast } from "@/components/ui/Toast";

function burst(origin: HTMLElement | null) {
  if (!origin || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = origin.getBoundingClientRect();
  const colors = ["#C8F169", "#71E6BD", "#66C7F2", "#9A8CFF", "#F5B95E"];
  for (let i = 0; i < 36; i++) {
    const d = document.createElement("span");
    d.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:8px;height:8px;border-radius:2px;background:${colors[i % 5]};z-index:300;pointer-events:none`;
    document.body.appendChild(d);
    gsap.to(d, { x: (Math.random() - 0.5) * 420, y: (Math.random() - 0.7) * 380, rotation: Math.random() * 540, opacity: 0, duration: 1.2 + Math.random() * 0.6, ease: "power3.out", onComplete: () => d.remove() });
  }
}

export function GoalsView() {
  const { t, pick } = useI18n();
  const { data, dispatch } = useData();
  const ui = useUI();
  const toast = useToast();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [contrib, setContrib] = useState<Goal | null>(null);
  const [del, setDel] = useState<Goal | null>(null);
  const selected = data.goals.find((g) => g.id === params.get("id")) ?? null;
  const total = data.goals.reduce((s, g) => s + g.current, 0);
  const target = data.goals.reduce((s, g) => s + g.target, 0);

  return (
    <div>
      <PageHeader eyebrow={t("nav.planning")} title={t("nav.goals")} sub={t("goal.pageSub")} actions={<button className="btn btn-primary" onClick={() => ui.openGoal()}><Plus size={17} /> {t("goal.create")}</button>} />
      {data.goals.length === 0 ? (
        <div className="panel"><EmptyState icon={<Target size={28} />} title={t("goal.empty")} body={t("goal.emptyBody")} action={<button className="btn btn-primary" onClick={() => ui.openGoal()}>{t("goal.create")}</button>} /></div>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 divide-x divide-[var(--border)] rounded-2xl border border-line bg-surface rtl:divide-x-reverse">
            <div className="min-w-0 p-4 md:p-5"><p className="eyebrow">{t("goal.saved")}</p><p className="mt-1 text-[19px] md:text-[26px] font-extrabold"><Money egp={total} opts={{ decimals: 0 }} /></p></div>
            <div className="min-w-0 p-4 md:p-5"><p className="eyebrow">{t("goal.totalTarget")}</p><p className="mt-1 text-[19px] md:text-[26px] font-extrabold"><Money egp={target} opts={{ decimals: 0 }} /></p></div>
          </div>
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.goals.map((g, i) => (
              <GoalCard key={g.id} g={g} i={i} onOpen={() => router.push(`${path}?id=${g.id}`, { scroll: false })} onContribute={() => setContrib(g)} />
            ))}
          </ul>
        </>
      )}

      <ContributeModal goal={contrib} onClose={() => setContrib(null)} />
      <Overlay open={!!selected} onClose={() => router.replace(path, { scroll: false })} variant="drawer" size="md" title={selected ? pick(selected.name, selected.ar?.name) : ""} eyebrow={t("nav.goals")}>
        {selected && <GoalDetail goal={selected} onContribute={() => setContrib(selected)} onEdit={() => ui.openGoal(selected.id)} onDelete={() => setDel(selected)} />}
      </Overlay>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title={t("goal.delete")} body={t("goal.deleteBody", { name: del ? pick(del.name, del.ar?.name) : "" })} confirmLabel={t("common.delete")} onConfirm={() => { if (del) { dispatch({ type: "goal/delete", id: del.id }); router.replace(path, { scroll: false }); toast("success", t("goal.deleted")); } }} />
    </div>
  );
}

function GoalCard({ g, i, onOpen, onContribute }: { g: Goal; i: number; onOpen: () => void; onContribute: () => void }) {
  const { t, lang, pick } = useI18n();
  const Icon = GOAL_ICON[g.icon] ?? Target;
  const p = g.current / g.target;
  const done = p >= 1;
  const color = HUE_VAR[g.hue];
  const months = Math.max(1, Math.round(diffDays(g.targetDate, DEMO_TODAY) / 30));
  const need = Math.max(0, g.target - g.current) / months;
  return (
    <motion.li initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      <div className="relative h-full overflow-hidden rounded-[24px] border border-line bg-surface p-6">
        <div className="pointer-events-none absolute -end-16 -top-16 h-44 w-44 rounded-full opacity-[0.14] blur-2xl" style={{ background: color }} aria-hidden />
        <div className="relative flex items-start justify-between">
          <button onClick={onOpen} className="text-start">
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${color} 18%, transparent)`, color }}><Icon size={21} /></span>
            <p className="text-[17px] font-extrabold">{pick(g.name, g.ar?.name)}</p>
            <p className="mt-0.5 text-[12px] text-ink3">{t("goal.by", { date: formatDate(g.targetDate, lang, "monthYear") })}</p>
          </button>
          <Ring value={p} size={88} stroke={8} color={color}>
            {done ? <PartyPopper size={22} style={{ color }} /> : <span className="num text-[17px] font-extrabold">{formatPercent(p * 100, lang, 0)}</span>}
          </Ring>
        </div>
        <div className="relative mt-6 flex items-baseline justify-between">
          <p className="text-[22px] font-extrabold tracking-tight"><Money egp={g.current} opts={{ decimals: 0 }} /></p>
          <p className="text-[12px] text-ink3">/ <Money egp={g.target} opts={{ decimals: 0 }} /></p>
        </div>
        <p className="relative mt-1 text-[12px] text-ink2">{done ? t("goal.reached") : <>{t("goal.remaining")}: <Money egp={g.target - g.current} opts={{ decimals: 0 }} className="font-bold text-ink" /> · {t("goal.perMonth", { amount: "" })} <Money egp={need} opts={{ decimals: 0 }} className="font-bold text-ink" /></>}</p>
        <button className="btn mt-5 w-full" onClick={onContribute}><Plus size={16} /> {t("goal.contribute")}</button>
      </div>
    </motion.li>
  );
}

function ContributeModal({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const { t, pick, native } = useI18n();
  const { data } = useData();
  const actions = useActions();
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [from, setFrom] = useState("acc_current");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (goal) { setAmount(""); setFrom(data.accounts.find((a) => a.id !== goal.accountId && a.currency === "EGP")?.id ?? data.accounts[0].id); setErrors({}); setFormErr(""); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal?.id]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal) return;
    const v = validate(contributionSchema, { amount, accountId: from });
    if (!v.ok) return setErrors(v.errors);
    const wasDone = goal.current >= goal.target;
    const r = actions.contribute(goal, v.data.accountId, Number(v.data.amount));
    if (!r.ok) return setFormErr(r.error);
    const nowDone = goal.current + Number(v.data.amount) >= goal.target;
    onClose();
    if (nowDone && !wasDone) { toast("success", t("goal.completed"), pick(goal.name, goal.ar?.name)); burst(document.body.querySelector("main")); }
    else toast("success", t("goal.contributed"), native(Number(v.data.amount), "EGP", { decimals: 0 }));
  };

  return (
    <Overlay open={!!goal} onClose={onClose} title={t("goal.contribute")} description={goal ? pick(goal.name, goal.ar?.name) : undefined} size="sm" footer={<><button className="btn" onClick={onClose}>{t("common.cancel")}</button><button type="submit" form="contrib-form" className="btn btn-primary">{t("goal.addMoney")}</button></>}>
      <div ref={ref}>
        <form id="contrib-form" onSubmit={submit} noValidate className="space-y-4">
          <Field label={t("tx.amount")} error={errors.amount && t(errors.amount)} hint="EGP">{(p) => <input {...p} data-autofocus className="input mono !min-h-[52px] !text-xl" dir="ltr" inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value.replace(/[^0-9.]/g, "")); setErrors({}); setFormErr(""); }} placeholder="0" />}</Field>
          <Field label={t("goal.fromAccount")} error={errors.accountId && t(errors.accountId)}>{(p) => <select {...p} className="input" value={from} onChange={(e) => setFrom(e.target.value)}>{data.accounts.map((a) => <option key={a.id} value={a.id}>{pick(a.name, a.ar?.name)} · {native(a.balance, a.currency, { decimals: 0 })}</option>)}</select>}</Field>
          {goal && from === goal.accountId && <p className="text-[12px] text-ink3">{t("goal.sameAccountNote")}</p>}
          {formErr && <p role="alert" className="rounded-xl border border-neg/40 bg-neg/10 p-3 text-[13px] text-neg">{t(formErr)}</p>}
        </form>
      </div>
    </Overlay>
  );
}

function GoalDetail({ goal, onContribute, onEdit, onDelete }: { goal: Goal; onContribute: () => void; onEdit: () => void; onDelete: () => void }) {
  const { t, lang, pick } = useI18n();
  const { dispatch } = useData();
  const toast = useToast();
  const [rm, setRm] = useState<string | null>(null);
  const p = goal.current / goal.target;
  const color = HUE_VAR[goal.hue];
  return (
    <div>
      <div className="flex items-center gap-5">
        <Ring value={p} size={120} stroke={11} color={color}><span className="num text-2xl font-extrabold">{formatPercent(p * 100, lang, 0)}</span></Ring>
        <div>
          <p className="text-[30px] font-extrabold tracking-tight"><Money egp={goal.current} opts={{ decimals: 0 }} /></p>
          <p className="text-[13px] text-ink2">{t("goal.target")}: <Money egp={goal.target} opts={{ decimals: 0 }} className="font-bold text-ink" /></p>
          <p className="text-[13px] text-ink2">{t("goal.remaining")}: <Money egp={Math.max(0, goal.target - goal.current)} opts={{ decimals: 0 }} className="font-bold text-ink" /></p>
          <p className="text-[12px] text-ink3">{t("goal.by", { date: formatDate(goal.targetDate, lang, "long") })}</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <button className="btn btn-primary" onClick={onContribute}><Plus size={16} /> {t("goal.contribute")}</button>
        <button className="btn" onClick={onEdit}><Pencil size={15} /> {t("common.edit")}</button>
        <button className="btn btn-danger" onClick={onDelete}><Trash2 size={15} /> {t("common.delete")}</button>
      </div>
      <p className="eyebrow mb-2 mt-8">{t("goal.history")} · {goal.contributions.length}</p>
      {goal.contributions.length === 0 ? <p className="text-[13px] text-ink3">{t("goal.noContrib")}</p> : (
        <ul className="divide-y divide-[var(--border)]">
          {goal.contributions.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div><p className="text-[13.5px] font-bold"><Money egp={c.amount} opts={{ decimals: 0 }} /></p><p className="text-[11.5px] text-ink3">{formatDate(c.date, lang, "medium")}</p></div>
              <button className="btn btn-sm" onClick={() => setRm(c.id)} aria-label={t("goal.removeContribution")}><Minus size={14} /> {t("common.remove")}</button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={!!rm} onClose={() => setRm(null)} title={t("goal.removeContribution")} body={t("goal.removeBody")} confirmLabel={t("common.remove")} onConfirm={() => { if (rm) { dispatch({ type: "goal/uncontribute", goalId: goal.id, contributionId: rm }); toast("success", t("goal.removed"), pick(goal.name, goal.ar?.name)); } }} />
    </div>
  );
}
