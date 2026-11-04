"use client";

import { useMemo, useState } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { DATA_START, DEMO_MONTH, DEMO_TODAY } from "@/lib/constants";
import { addDays, addMonths, monthEnd, monthStart } from "@/lib/dates";
import { downloadFile, toCsv } from "@/lib/finance";
import { formatDate } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n, usePrefs } from "@/store/prefs";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { EmptyState } from "@/components/ui/misc";
import { REPORT_TYPES, buildReport, type ReportType } from "./build";

const PRESETS = ["thisMonth", "lastMonth", "last3", "last6", "all"] as const;

export function ReportsView() {
  const { t, lang, pick } = useI18n();
  const { prefs } = usePrefs();
  const { data } = useData();
  const toast = useToast();
  const [type, setType] = useState<ReportType>("summary");
  const [from, setFrom] = useState(monthStart(addMonths(DEMO_MONTH, -2)));
  const [to, setTo] = useState(monthEnd(DEMO_MONTH));
  const [accountId, setAccountId] = useState("all");

  const preset = (p: (typeof PRESETS)[number]) => {
    if (p === "thisMonth") { setFrom(monthStart(DEMO_MONTH)); setTo(monthEnd(DEMO_MONTH)); }
    if (p === "lastMonth") { const m = addMonths(DEMO_MONTH, -1); setFrom(monthStart(m)); setTo(monthEnd(m)); }
    if (p === "last3") { setFrom(monthStart(addMonths(DEMO_MONTH, -2))); setTo(monthEnd(DEMO_MONTH)); }
    if (p === "last6") { setFrom(monthStart(addMonths(DEMO_MONTH, -5))); setTo(monthEnd(DEMO_MONTH)); }
    if (p === "all") { setFrom(DATA_START); setTo(monthEnd(DEMO_MONTH)); }
  };
  const valid = from && to && from <= to;
  const report = useMemo(
    () => (valid ? buildReport(type, { data, from, to, accountId, lang, currency: prefs.currency, t, pick }) : null),
    [valid, type, data, from, to, accountId, lang, prefs.currency, t, pick],
  );

  const exportCsv = () => {
    if (!report) return;
    const rows: (string | number)[][] = [[`PULSE report: ${type}`, `${from} → ${to}`, prefs.currency], report.columns, ...report.raw];
    downloadFile(`pulse-${type}-${from}_${to}.csv`, toCsv(rows));
    toast("success", t("report.csvDone"), `${report.raw.length} ${t("report.rows")}`);
  };

  return (
    <div>
      <PageHeader eyebrow={t("nav.insights")} title={t("nav.reports")} sub={t("report.pageSub")} actions={
        <>
          <button className="btn" onClick={exportCsv} disabled={!report || !report.raw.length}><Download size={16} /> {t("report.csv")}</button>
          <button className="btn btn-primary" onClick={() => window.print()} disabled={!report}><Printer size={16} /> {t("report.pdf")}</button>
        </>
      } />

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-5">
          <div className="panel p-5">
            <p className="eyebrow mb-3">{t("report.type")}</p>
            <div role="radiogroup" aria-label={t("report.type")} className="space-y-1">
              {REPORT_TYPES.map((r) => (
                <button key={r} role="radio" aria-checked={type === r} onClick={() => setType(r)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[13.5px] font-semibold transition-colors" style={{ background: type === r ? "var(--accent-soft)" : "transparent", color: type === r ? "var(--accent-ink)" : "var(--text)" }}>
                  <FileText size={16} /> {t(`report.t.${r}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="panel space-y-4 p-5">
            <p className="eyebrow">{t("report.range")}</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => <button key={p} className="chip !px-3 !py-1 hover:bg-hover" onClick={() => preset(p)}>{t(`report.p.${p}`)}</button>)}
            </div>
            <label className="block text-[12px] font-semibold text-ink2">{t("report.from")}<input type="date" className="input mt-1" value={from} max={DEMO_TODAY} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="block text-[12px] font-semibold text-ink2">{t("report.to")}<input type="date" className="input mt-1" value={to} max={addDays(DEMO_TODAY, 31)} onChange={(e) => setTo(e.target.value)} /></label>
            {!valid && <p role="alert" className="text-[12.5px] text-neg">{t("report.invalidRange")}</p>}
            <label className="block text-[12px] font-semibold text-ink2">{t("tx.account")}
              <select className="input mt-1" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                <option value="all">{t("an.allAccounts")}</option>
                {data.accounts.map((a) => <option key={a.id} value={a.id}>{pick(a.name, a.ar?.name)}</option>)}
              </select>
            </label>
          </div>
        </aside>

        <div className="overflow-x-auto rounded-[22px] bg-surface3 p-3 md:p-8">
          {report ? (
            <article id="report-paper" className="mx-auto min-w-[560px] max-w-[820px] rounded-lg p-8 shadow-[var(--shadow)] md:p-12" style={{ background: "var(--paper)", color: "var(--paper-ink)" }}>
              <header className="flex items-start justify-between border-b-2 pb-5" style={{ borderColor: "var(--paper-ink)" }}>
                <div>
                  <p className="text-[22px] font-black tracking-[0.2em]" dir="ltr">PULSE®</p>
                  <h3 className="mt-3 text-2xl font-extrabold">{t(`report.t.${type}`)}</h3>
                  <p className="mt-1 text-[13px] opacity-70">{formatDate(from, lang, "medium")} – {formatDate(to, lang, "medium")}</p>
                </div>
                <div className="text-end text-[12px] opacity-70">
                  <p className="font-bold">{prefs.profile.name}</p>
                  <p>{accountId === "all" ? t("an.allAccounts") : pick(data.accounts.find((a) => a.id === accountId)?.name ?? "")}</p>
                  <p>{prefs.currency}</p>
                </div>
              </header>
              <dl className="my-6 grid grid-cols-3 gap-4">
                {report.highlights.map((h) => (
                  <div key={h.label} className="rounded-lg border p-3" style={{ borderColor: "rgba(16,22,38,.15)" }}>
                    <dt className="text-[10.5px] font-bold uppercase tracking-wider opacity-60">{h.label}</dt>
                    <dd className="mt-1 text-[17px] font-extrabold">{h.value}</dd>
                  </div>
                ))}
              </dl>
              {report.rows.length === 0 ? (
                <EmptyState compact icon={<FileText size={24} />} title={t("report.empty")} body={t("tx.emptyFilteredBody")} />
              ) : (
                <table className="w-full border-collapse text-[12.5px]">
                  <thead>
                    <tr>{report.columns.map((c, i) => <th key={c + i} scope="col" className={`border-b-2 px-2 py-2 text-[10.5px] font-bold uppercase tracking-wider ${report.numericCols.includes(i) ? "text-end" : "text-start"}`} style={{ borderColor: "var(--paper-ink)" }}>{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {report.rows.map((r, ri) => (
                      <tr key={ri} className="border-b" style={{ borderColor: "rgba(16,22,38,.12)" }}>
                        {r.map((cell, i) => <td key={i} className={`px-2 py-2 ${report.numericCols.includes(i) ? "num text-end font-semibold" : ""}`} dir={report.numericCols.includes(i) ? "ltr" : undefined}>{cell}</td>)}
                      </tr>
                    ))}
                  </tbody>
                  {report.totals && (
                    <tfoot>
                      <tr>{report.totals.map((c, i) => <td key={i} className={`border-t-2 px-2 py-2.5 font-extrabold ${report.numericCols.includes(i) ? "num text-end" : ""}`} style={{ borderColor: "var(--paper-ink)" }} dir={report.numericCols.includes(i) ? "ltr" : undefined}>{c}</td>)}</tr>
                    </tfoot>
                  )}
                </table>
              )}
              <footer className="mt-8 border-t pt-4 text-[10.5px] opacity-60" style={{ borderColor: "rgba(16,22,38,.2)" }}>
                {t("report.footer", { date: formatDate(DEMO_TODAY, lang, "long") })}
              </footer>
            </article>
          ) : (
            <EmptyState icon={<FileText size={26} />} title={t("report.invalidRange")} />
          )}
        </div>
      </div>
    </div>
  );
}
