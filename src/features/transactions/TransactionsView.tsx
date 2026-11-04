"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Download, Plus, Receipt, Search, SlidersHorizontal, X } from "lucide-react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type Transaction } from "@/lib/types";
import { DEMO_MONTH, DEMO_TODAY } from "@/lib/constants";
import { addDays, addMonths, monthEnd, monthStart } from "@/lib/dates";
import { counts, downloadFile, toCsv, txEgp } from "@/lib/finance";
import { formatDate } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/ui/misc";
import { Money } from "@/components/ui/Money";
import { useToast } from "@/components/ui/Toast";
import { TransactionRow } from "./parts";
import { TransactionDetailsDrawer } from "./TransactionDetailsDrawer";

const PAGE = 20;
type Sort = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";
type Preset = "all" | "7d" | "30d" | "month" | "lastMonth" | "custom";

export function TransactionsView() {
  const { t, lang, pick } = useI18n();
  const { data } = useData();
  const ui = useUI();
  const toast = useToast();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();

  const [q, setQ] = useState("");
  const [preset, setPreset] = useState<Preset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [cat, setCat] = useState("all");
  const [account, setAccount] = useState(params.get("account") ?? "all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<Sort>("date_desc");
  const [limit, setLimit] = useState(PAGE);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => setLimit(PAGE), [q, preset, from, to, cat, account, type, status, sort]);

  const range = useMemo(() => {
    switch (preset) {
      case "7d": return [addDays(DEMO_TODAY, -6), DEMO_TODAY];
      case "30d": return [addDays(DEMO_TODAY, -29), DEMO_TODAY];
      case "month": return [monthStart(DEMO_MONTH), monthEnd(DEMO_MONTH)];
      case "lastMonth": return [monthStart(addMonths(DEMO_MONTH, -1)), monthEnd(addMonths(DEMO_MONTH, -1))];
      case "custom": return [from || "0000-01-01", to || "9999-12-31"];
      default: return ["0000-01-01", "9999-12-31"];
    }
  }, [preset, from, to]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = data.transactions.filter((x) => {
      if (x.date < range[0] || x.date > range[1]) return false;
      if (cat !== "all" && x.category !== cat) return false;
      if (account !== "all" && x.accountId !== account && x.toAccountId !== account) return false;
      if (type !== "all" && x.type !== type) return false;
      if (status !== "all" && x.status !== status) return false;
      if (term) {
        const hay = `${x.merchant} ${x.description} ${x.ar?.merchant ?? ""} ${x.ar?.description ?? ""} ${x.reference} ${x.notes ?? ""} ${x.amount} ${t(`cat.${x.category}`)}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
    const dir = sort.endsWith("asc") ? 1 : -1;
    return [...list].sort((a, b) =>
      sort.startsWith("date") ? (a.date === b.date ? (a.id < b.id ? -dir : dir) : a.date < b.date ? -dir : dir) : (txEgp(a) - txEgp(b)) * dir,
    );
  }, [data.transactions, q, range, cat, account, type, status, sort, t]);

  const sums = useMemo(() => {
    let inn = 0;
    let out = 0;
    for (const x of filtered) {
      if (!counts(x)) continue;
      if (x.type === "income") inn += txEgp(x);
      else if (x.type === "expense") out += txEgp(x);
    }
    return { inn, out };
  }, [filtered]);

  const activeCount = [preset !== "all", cat !== "all", account !== "all", type !== "all", status !== "all"].filter(Boolean).length;
  const clear = () => {
    setQ(""); setPreset("all"); setFrom(""); setTo(""); setCat("all"); setAccount("all"); setType("all"); setStatus("all");
  };

  const selId = params.get("tx");
  const selected = selId ? data.transactions.find((x) => x.id === selId) ?? null : null;
  const open = (x: Transaction) => router.push(`${path}?tx=${x.id}`, { scroll: false });
  const close = () => router.replace(path, { scroll: false });

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      ["Reference", "Date", "Merchant", "Description", "Type", "Category", "Account", "Amount", "Currency", "Status", "Notes"],
      ...filtered.map((x) => [x.reference, x.date, x.merchant, x.description, x.type, x.category, data.accounts.find((a) => a.id === x.accountId)?.name ?? "", x.amount, x.currency, x.status, x.notes ?? ""]),
    ];
    downloadFile(`pulse-transactions-${DEMO_TODAY}.csv`, toCsv(rows));
    toast("success", t("tx.exported", { n: filtered.length }));
  };

  const visible = filtered.slice(0, limit);
  const allCats = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, "transfer"] as const;

  return (
    <div>
      <PageHeader
        eyebrow={t("nav.money")}
        title={t("nav.transactions")}
        sub={t("tx.pageSub")}
        actions={
          <>
            <button className="btn" onClick={exportCsv} disabled={!filtered.length}><Download size={16} /> {t("tx.exportCsv")}</button>
            <button className="btn btn-primary" onClick={() => ui.openTx()}><Plus size={17} /> {t("tx.add")}</button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-3 divide-x divide-[var(--border)] rounded-2xl border border-line bg-surface rtl:divide-x-reverse">
        <Sum label={t("tx.results")} value={<span className="num text-xl font-extrabold">{filtered.length}</span>} />
        <Sum label={t("dash.income")} value={<Money egp={sums.inn} opts={{ decimals: 0 }} className="text-[15px] font-extrabold text-pos md:text-xl" />} />
        <Sum label={t("dash.expenses")} value={<Money egp={sums.out} opts={{ decimals: 0 }} className="text-[15px] font-extrabold md:text-xl" />} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search size={17} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink3" />
          <input className="input !ps-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("tx.searchPh")} aria-label={t("common.search")} />
          {q && (
            <button className="absolute end-2 top-1/2 -translate-y-1/2 p-1.5 text-ink3 hover:text-ink" onClick={() => setQ("")} aria-label={t("common.clear")}><X size={16} /></button>
          )}
        </div>
        <select className="input !w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t("tx.sort")}>
          <option value="date_desc">{t("tx.sort.newest")}</option>
          <option value="date_asc">{t("tx.sort.oldest")}</option>
          <option value="amount_desc">{t("tx.sort.largest")}</option>
          <option value="amount_asc">{t("tx.sort.smallest")}</option>
        </select>
        <button className="btn" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
          <SlidersHorizontal size={16} /> {t("tx.filters")}
          {activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-extrabold text-accentfg">{activeCount}</span>}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showFilters && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden" transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
            <div className="mb-4 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
              <Sel label={t("tx.date")} value={preset} onChange={(v) => setPreset(v as Preset)} options={[["all", t("range.all")], ["7d", t("range.7d")], ["30d", t("range.30d")], ["month", t("range.thisMonth")], ["lastMonth", t("range.lastMonth")], ["custom", t("range.custom")]]} />
              <Sel label={t("tx.category")} value={cat} onChange={setCat} options={[["all", t("common.all")], ...allCats.map((c) => [c, t(`cat.${c}`)] as [string, string])]} />
              <Sel label={t("tx.account")} value={account} onChange={setAccount} options={[["all", t("common.all")], ...data.accounts.map((a) => [a.id, pick(a.name, a.ar?.name)] as [string, string])]} />
              <Sel label={t("tx.type")} value={type} onChange={setType} options={[["all", t("common.all")], ["income", t("type.income")], ["expense", t("type.expense")], ["transfer", t("type.transfer")]]} />
              <Sel label={t("tx.status")} value={status} onChange={setStatus} options={[["all", t("common.all")], ["completed", t("status.completed")], ["pending", t("status.pending")], ["failed", t("status.failed")]]} />
              {preset === "custom" && (
                <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-5">
                  <label className="text-[12px] font-semibold text-ink2">{t("report.from")}<input type="date" className="input mt-1" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
                  <label className="text-[12px] font-semibold text-ink2">{t("report.to")}<input type="date" className="input mt-1" value={to} onChange={(e) => setTo(e.target.value)} /></label>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="panel overflow-hidden">
        <div className="hidden grid-cols-[auto_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-4 border-b border-line px-4 py-3 md:grid">
          <span className="w-10" />
          <span className="eyebrow">{t("tx.merchant")}</span>
          <span className="eyebrow">{t("tx.category")}</span>
          <span className="eyebrow">{t("tx.date")}</span>
          <span className="eyebrow min-w-[110px] text-end">{t("tx.amount")}</span>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt size={28} />}
            title={data.transactions.length === 0 ? t("tx.emptyAll") : t("tx.emptyFiltered")}
            body={data.transactions.length === 0 ? t("tx.emptyAllBody") : t("tx.emptyFilteredBody")}
            action={data.transactions.length === 0 ? <button className="btn btn-primary" onClick={() => ui.openTx()}><Plus size={16} /> {t("tx.add")}</button> : <button className="btn" onClick={clear}>{t("tx.clearFilters")}</button>}
          />
        ) : (
          <ul className="p-1.5" aria-label={t("nav.transactions")}>
            {visible.map((x, i) => (
              <TransactionRow key={x.id} tx={x} onOpen={open} index={i} />
            ))}
          </ul>
        )}
        {filtered.length > limit && (
          <div className="flex items-center justify-between border-t border-line px-5 py-4">
            <span className="text-[12.5px] text-ink3">{t("tx.showing", { a: visible.length, b: filtered.length })}</span>
            <button className="btn" onClick={() => setLimit((l) => l + PAGE)}>{t("tx.loadMore")}</button>
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-[11.5px] text-ink3">{formatDate(DEMO_TODAY, lang, "long")} · {t("demo.noReal")}</p>

      <TransactionDetailsDrawer tx={selected} onClose={close} />
    </div>
  );
}

function Sum({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="px-3 py-3.5 text-center md:px-6 md:py-4 md:text-start">
      <p className="eyebrow mb-1">{label}</p>
      {value}
    </div>
  );
}
function Sel({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="text-[12px] font-semibold text-ink2">
      {label}
      <select className="input mt-1" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
