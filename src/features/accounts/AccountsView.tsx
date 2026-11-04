"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Landmark, Plus, Send, Snowflake } from "lucide-react";
import type { Account } from "@/lib/types";
import { DEMO_MONTH } from "@/lib/constants";
import { accountSeries, monthSummary, toEgp, totals } from "@/lib/finance";
import { ACCOUNT_COLOR, ACCOUNT_ICON } from "@/lib/meta";
import { formatDate, formatPercent } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { PageHeader } from "@/components/PageHeader";
import { Overlay } from "@/components/ui/Overlay";
import { Money } from "@/components/ui/Money";
import { Sparkline, SimpleArea } from "@/components/charts/Charts";
import { SectionTitle } from "@/components/ui/misc";
import { useToast } from "@/components/ui/Toast";
import { TransactionRow } from "@/features/transactions/parts";

export function AccountsView() {
  const { t, lang, pick, native } = useI18n();
  const { data } = useData();
  const ui = useUI();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const tot = totals(data);
  const selected = data.accounts.find((a) => a.id === params.get("id")) ?? null;

  return (
    <div>
      <PageHeader
        eyebrow={t("nav.money")}
        title={t("nav.accounts")}
        sub={t("account.pageSub")}
        actions={<button className="btn btn-primary" onClick={ui.openAccount}><Plus size={17} /> {t("account.add")}</button>}
      />

      <section className="panel mb-6 p-5 md:p-7" aria-label={t("account.allocation")}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t("dash.assets")}</p>
            <p className="mt-2 text-[34px] font-extrabold tracking-tight md:text-[44px]"><Money egp={tot.assets} opts={{ decimals: 0 }} /></p>
          </div>
          <p className="max-w-xs text-[12.5px] text-ink3">{t("account.simNote")}</p>
        </div>
        <div className="mt-6 flex h-3.5 gap-1 overflow-hidden rounded-full" role="img" aria-label={t("account.allocation")}>
          {data.accounts.map((a) => (
            <motion.div key={a.id} className="h-full first:rounded-s-full last:rounded-e-full" style={{ background: ACCOUNT_COLOR[a.type] }} initial={{ width: 0 }} animate={{ width: `${(toEgp(a.balance, a.currency) / tot.assets) * 100}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-ink2">
          {data.accounts.map((a) => (
            <li key={a.id} className="flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: ACCOUNT_COLOR[a.type] }} />{pick(a.name, a.ar?.name)} <b className="num text-ink">{formatPercent((toEgp(a.balance, a.currency) / tot.assets) * 100, lang, 1)}</b></li>
          ))}
        </ul>
      </section>

      <ul className="grid gap-4 md:grid-cols-2">
        {data.accounts.map((a, i) => (
          <AccountCard key={a.id} a={a} i={i} onOpen={() => router.push(`${path}?id=${a.id}`, { scroll: false })} />
        ))}
      </ul>

      <AccountDetailsDrawer account={selected} onClose={() => router.replace(path, { scroll: false })} />
      <span className="hidden">{native(0, "EGP")}{formatDate("2026-01-01", lang)}</span>
    </div>
  );
}

function AccountCard({ a, i, onOpen }: { a: Account; i: number; onOpen: () => void }) {
  const { t, pick, lang } = useI18n();
  const { data } = useData();
  const Icon = ACCOUNT_ICON[a.type];
  const color = ACCOUNT_COLOR[a.type];
  const tot = totals(data).assets;
  const pts = accountSeries(a, data.transactions, 45);
  return (
    <motion.li initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <button onClick={onOpen} className="group relative block w-full overflow-hidden rounded-[22px] border border-line bg-surface p-5 text-start transition-colors hover:border-line2 md:p-6">
        <span className="absolute inset-y-0 start-0 w-1" style={{ background: color }} aria-hidden />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}><Icon size={23} /></span>
            <div className="min-w-0">
              <p className="truncate text-[16px] font-extrabold">{pick(a.name, a.ar?.name)}</p>
              <p className="mono text-[12px] text-ink3">{a.mask} · {pick(a.institution, a.institutionAr)}</p>
            </div>
          </div>
          <span className="chip shrink-0" style={a.status === "frozen" ? { color: "var(--cyan)" } : { color: "var(--positive)" }}>
            {a.status === "frozen" ? <Snowflake size={12} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            {t(`account.status.${a.status}`)}
          </span>
        </div>
        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t("account.available")}</p>
            <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight"><Money amount={a.balance} currency={a.currency} /></p>
            <p className="mt-2 text-[11.5px] text-ink3">{t(`account.type.${a.type}`)} · {a.currency} · {formatPercent((toEgp(a.balance, a.currency) / tot) * 100, lang, 1)}</p>
          </div>
          <div className="w-[42%] max-w-[180px]"><Sparkline points={pts} color={color} height={52} /></div>
        </div>
      </button>
    </motion.li>
  );
}

function AccountDetailsDrawer({ account, onClose }: { account: Account | null; onClose: () => void }) {
  const { t, lang, pick, native } = useI18n();
  const { data, dispatch } = useData();
  const ui = useUI();
  const toast = useToast();
  const router = useRouter();
  const a = account;
  const sum = a ? monthSummary(data, DEMO_MONTH, a.id) : null;
  const txs = a ? data.transactions.filter((x) => x.accountId === a.id || x.toAccountId === a.id) : [];
  const series = a ? accountSeries(a, data.transactions, 90) : [];

  return (
    <Overlay open={!!a} onClose={onClose} variant="drawer" size="lg" title={a ? pick(a.name, a.ar?.name) : ""} eyebrow={a ? t(`account.type.${a.type}`) : undefined}>
      {a && sum && (
        <div>
          <p className="eyebrow">{t("account.available")}</p>
          <p className="mt-1 text-[40px] font-extrabold tracking-tight"><Money amount={a.balance} currency={a.currency} /></p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-surface2 p-4">
              <p className="eyebrow">{t("dash.income")}</p>
              <p className="mt-1 text-lg font-extrabold text-pos"><Money egp={sum.income} opts={{ decimals: 0 }} /></p>
            </div>
            <div className="rounded-2xl border border-line bg-surface2 p-4">
              <p className="eyebrow">{t("dash.expenses")}</p>
              <p className="mt-1 text-lg font-extrabold"><Money egp={sum.expenses} opts={{ decimals: 0 }} /></p>
            </div>
          </div>

          <div className="mt-6">
            <SectionTitle title={t("account.activity")} sub={t("account.last90")} />
            <SimpleArea
              points={series.map((p) => ({ x: p.date, label: formatDate(p.date, lang, "long"), value: p.value }))}
              color={a.type === "savings" ? "var(--accent)" : "var(--cyan)"}
              height={190}
              xFormat={(d) => formatDate(d, lang, "dayMonth")}
              valueFormat={(v) => native(v, a.currency, { decimals: 0 })}
              label={t("account.available")}
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button className="btn btn-primary" onClick={() => { onClose(); ui.openTransfer(a.id); }}><Send size={16} /> {t("account.transferFrom")}</button>
            <button className="btn" onClick={() => { dispatch({ type: "account/update", id: a.id, patch: { status: a.status === "frozen" ? "active" : "frozen" } }); toast("info", a.status === "frozen" ? t("account.unfrozen") : t("account.frozen")); }}>
              <Snowflake size={16} /> {a.status === "frozen" ? t("account.unfreeze") : t("account.freeze")}
            </button>
          </div>

          <div className="mt-8">
            <SectionTitle title={t("dash.recent")} action={<Link href={`/transactions?account=${a.id}`} className="text-[12.5px] font-bold text-accentink hover:underline">{t("common.viewAll")}</Link>} />
            {txs.length === 0 ? <p className="text-[13px] text-ink3">{t("tx.emptyFiltered")}</p> : (
              <ul className="-mx-3">{txs.slice(0, 6).map((x, i) => <TransactionRow key={x.id} tx={x} index={i} showAccount={false} onOpen={(tx) => router.push(`/transactions?tx=${tx.id}`)} />)}</ul>
            )}
          </div>

          <dl className="mt-8 divide-y divide-[var(--border)] border-y border-line text-[13.5px]">
            {[
              [t("account.institution"), pick(a.institution, a.institutionAr)],
              [t("account.number"), <span key="n" className="mono" dir="ltr">{a.mask}</span>],
              [t("account.iban"), <span key="i" className="mono text-[12px]" dir="ltr">{a.iban}</span>],
              [t("tx.currency"), a.currency],
              [t("account.opened"), formatDate(a.opened, lang, "medium")],
              [t("tx.status"), t(`account.status.${a.status}`)],
            ].map(([k, v], i) => (
              <div key={i} className="flex justify-between gap-4 py-3"><dt className="text-ink2">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-4 flex items-start gap-2 text-[11.5px] text-ink3"><Landmark size={14} className="mt-0.5 shrink-0" />{t("account.simNote")}</p>
        </div>
      )}
    </Overlay>
  );
}
