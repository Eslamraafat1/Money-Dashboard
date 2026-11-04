"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Check, Copy, Eye, EyeOff, RotateCw, Settings2, Snowflake } from "lucide-react";
import type { VirtualCard } from "@/lib/types";
import { DEMO_MONTH } from "@/lib/constants";
import { counts, toEgp } from "@/lib/finance";
import { cardLimitSchema, nicknameSchema } from "@/lib/schemas";
import { formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { PageHeader } from "@/components/PageHeader";
import { Overlay } from "@/components/ui/Overlay";
import { Field, ProgressBar } from "@/components/ui/form";
import { Money } from "@/components/ui/Money";
import { SectionTitle } from "@/components/ui/misc";
import { useToast } from "@/components/ui/Toast";
import { TransactionRow } from "@/features/transactions/parts";
import { NewCardButton } from "./NewCardModal";
import { VirtualBankCard } from "./VirtualBankCard";

function useCardUsage(card: VirtualCard) {
  const { data } = useData();
  const txs = data.transactions.filter((x) => x.cardId === card.id);
  const spent = txs.filter((x) => x.type === "expense" && counts(x) && x.date.startsWith(DEMO_MONTH)).reduce((s, x) => s + toEgp(x.amount, x.currency), 0);
  return { txs, spent, available: Math.max(0, card.limit - spent), pct: card.limit ? spent / card.limit : 0 };
}

export function CardsView() {
  const { t } = useI18n();
  const { data } = useData();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const selected = data.cards.find((c) => c.id === params.get("id")) ?? null;
  return (
    <div>
      <PageHeader eyebrow={t("nav.money")} title={t("nav.cards")} sub={t("card.pageSub")} actions={<><NewCardButton /><span className="chip" style={{ background: "var(--accent-soft)", color: "var(--accent-ink)" }}><span className="pulse-dot" style={{ width: 6, height: 6 }} />{t("card.fictional")}</span></>} />
      <ul className="grid gap-x-8 gap-y-12 md:grid-cols-2">
        {data.cards.map((c, i) => (
          <CardTile key={c.id} card={c} i={i} onManage={() => router.push(`${path}?id=${c.id}`, { scroll: false })} />
        ))}
      </ul>
      <CardDrawer card={selected} onClose={() => router.replace(path, { scroll: false })} />
    </div>
  );
}

function CardTile({ card, i, onManage }: { card: VirtualCard; i: number; onManage: () => void }) {
  const { t, pick } = useI18n();
  const { dispatch } = useData();
  const toast = useToast();
  const [flipped, setFlipped] = useState(false);
  const u = useCardUsage(card);
  return (
    <motion.li initial={{ opacity: 0, y: 24, rotateX: 12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: i * 0.09, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      <VirtualBankCard card={card} flipped={flipped} onClick={() => setFlipped((f) => !f)} />
      <div className="mt-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-extrabold">{pick(card.nickname, card.ar?.name)}</p>
          <p className="text-[12.5px] text-ink3">{t("card.available")}: <Money amount={u.available} currency="EGP" opts={{ decimals: 0 }} className="font-bold text-ink" /> / <Money amount={card.limit} currency="EGP" opts={{ decimals: 0 }} /></p>
        </div>
        <span className="chip shrink-0" style={{ color: card.frozen ? "var(--cyan)" : "var(--positive)" }}>
          {card.frozen ? <Snowflake size={12} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          {card.frozen ? t("card.frozen") : t("card.active")}
        </span>
      </div>
      <div className="mt-3"><ProgressBar value={u.pct} color={u.pct > 0.9 ? "var(--amber)" : "var(--accent)"} label={t("card.limit")} /></div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-sm" onClick={() => setFlipped((f) => !f)}><RotateCw size={14} /> {t("card.flip")}</button>
        <button className="btn btn-sm" onClick={() => { dispatch({ type: "card/update", id: card.id, patch: { frozen: !card.frozen } }); toast("info", card.frozen ? t("card.unfrozenToast") : t("card.frozenToast"), pick(card.nickname, card.ar?.name)); }}>
          <Snowflake size={14} /> {card.frozen ? t("card.unfreeze") : t("card.freeze")}
        </button>
        <button className="btn btn-sm" onClick={onManage}><Settings2 size={14} /> {t("card.manage")}</button>
      </div>
    </motion.li>
  );
}

function CardDrawer({ card, onClose }: { card: VirtualCard | null; onClose: () => void }) {
  const { t, pick, lang } = useI18n();
  const { dispatch } = useData();
  const toast = useToast();
  const router = useRouter();
  const [reveal, setReveal] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [nick, setNick] = useState("");
  const [limit, setLimit] = useState("");
  const [errs, setErrs] = useState<{ nick?: string; limit?: string }>({});
  const u = useCardUsage(card ?? ({ id: "", limit: 0 } as VirtualCard));

  useEffect(() => {
    if (card) {
      setNick(pick(card.nickname, card.ar?.name));
      setLimit(String(card.limit));
      setReveal(false);
      setFlipped(false);
      setErrs({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id]);

  if (!card) return <Overlay open={false} onClose={onClose} title="">{null}</Overlay>;

  const saveNick = () => {
    const r = nicknameSchema.safeParse(nick);
    if (!r.success) return setErrs((e) => ({ ...e, nick: r.error.issues[0].message }));
    dispatch({ type: "card/update", id: card.id, patch: { nickname: r.data, ar: undefined } });
    setErrs((e) => ({ ...e, nick: undefined }));
    toast("success", t("card.nickSaved"));
  };
  const saveLimit = () => {
    const r = cardLimitSchema.safeParse(limit);
    if (!r.success) return setErrs((e) => ({ ...e, limit: r.error.issues[0].message }));
    dispatch({ type: "card/update", id: card.id, patch: { limit: Number(r.data) } });
    setErrs((e) => ({ ...e, limit: undefined }));
    toast("success", t("card.limitSaved"), `${Number(r.data).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} EGP`);
  };
  const copy = () => {
    const text = reveal ? card.number : `•••• •••• •••• ${card.number.slice(-4)}`;
    navigator.clipboard?.writeText(text);
    toast("info", t("common.copied"), reveal ? t("card.copiedDemo") : t("card.copiedMasked"));
  };

  return (
    <Overlay open onClose={onClose} variant="drawer" size="lg" title={pick(card.nickname, card.ar?.name)} eyebrow={t("card.fictional")}>
      <VirtualBankCard card={card} flipped={flipped} reveal={reveal} onClick={() => setFlipped((f) => !f)} />
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="btn btn-sm" onClick={() => setReveal((v) => !v)} aria-pressed={reveal}>{reveal ? <EyeOff size={14} /> : <Eye size={14} />} {reveal ? t("card.hideNumber") : t("card.showNumber")}</button>
        <button className="btn btn-sm" onClick={copy}><Copy size={14} /> {t("card.copy")}</button>
        <button className="btn btn-sm" onClick={() => setFlipped((f) => !f)}><RotateCw size={14} /> {t("card.flip")}</button>
        <button className="btn btn-sm" onClick={() => { dispatch({ type: "card/update", id: card.id, patch: { frozen: !card.frozen } }); toast("info", card.frozen ? t("card.unfrozenToast") : t("card.frozenToast")); }}>
          <Snowflake size={14} /> {card.frozen ? t("card.unfreeze") : t("card.freeze")}
        </button>
      </div>

      <div className="mt-7 rounded-2xl border border-line bg-surface2 p-5">
        <div className="flex items-baseline justify-between"><p className="eyebrow">{t("card.monthUsage")}</p><p className="num text-[13px] font-bold">{formatPercent(u.pct * 100, lang, 0)}</p></div>
        <p className="mt-1 text-2xl font-extrabold"><Money amount={u.spent} currency="EGP" opts={{ decimals: 0 }} /> <span className="text-[14px] font-medium text-ink3">/ <Money amount={card.limit} currency="EGP" opts={{ decimals: 0 }} /></span></p>
        <div className="mt-3"><ProgressBar value={u.pct} color={u.pct > 0.9 ? "var(--amber)" : "var(--accent)"} label={t("card.limit")} /></div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label={t("card.nickname")} error={errs.nick && t(errs.nick)}>
          {(p) => (
            <div className="flex gap-2">
              <input {...p} className="input" value={nick} maxLength={24} onChange={(e) => setNick(e.target.value)} />
              <button className="btn btn-icon" onClick={saveNick} aria-label={t("common.save")}><Check size={17} /></button>
            </div>
          )}
        </Field>
        <Field label={t("card.setLimit")} error={errs.limit && t(errs.limit)} hint="EGP">
          {(p) => (
            <div className="flex gap-2">
              <input {...p} className="input mono" dir="ltr" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^0-9.]/g, ""))} />
              <button className="btn btn-icon" onClick={saveLimit} aria-label={t("common.save")}><Check size={17} /></button>
            </div>
          )}
        </Field>
      </div>

      <div className="mt-8">
        <SectionTitle title={t("card.transactions")} />
        {u.txs.length === 0 ? <p className="text-[13px] text-ink3">{t("tx.emptyFiltered")}</p> : (
          <ul className="-mx-3">{u.txs.slice(0, 8).map((x, i) => <TransactionRow key={x.id} tx={x} index={i} showAccount={false} onOpen={(tx) => router.push(`/transactions?tx=${tx.id}`)} />)}</ul>
        )}
      </div>
      <p className="mt-6 text-[11.5px] text-ink3">{t("card.disclaimer")}</p>
    </Overlay>
  );
}
