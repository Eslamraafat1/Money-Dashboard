"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  CornerDownLeft,
  CreditCard,
  Eye,
  Landmark,
  Languages,
  Moon,
  Plus,
  Receipt,
  Search,
  Send,
  Sparkles,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ALL_NAV } from "@/lib/nav";
import { CATEGORY_ICON } from "@/lib/meta";
import { formatDate } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n, usePrefs } from "@/store/prefs";
import { useUI } from "@/store/ui";

interface Item {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords: string;
  run: () => void;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[ً-ٟ]/g, "");

export function CommandPalette() {
  const ui = useUI();
  const open = ui.palette;
  const router = useRouter();
  const { t, lang, pick, native } = useI18n();
  const { prefs, update, resolvedTheme } = usePrefs();
  const { data } = useData();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const base = useId();
  const close = () => ui.setPalette(false);

  /* Ctrl/Cmd+K handler */
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ui.setPalette(!ui.palette);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [ui]);

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      const prev = document.activeElement as HTMLElement | null;
      const id = setTimeout(() => input.current?.focus(), 30);
      return () => {
        clearTimeout(id);
        prev?.focus?.();
      };
    }
  }, [open]);

  const go = (href: string) => () => {
    close();
    router.push(href);
  };

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    const nav = (n: (typeof ALL_NAV)[number]) => ({
      id: `nav-${n.href}`,
      group: t("search.g.nav"),
      label: t(n.key),
      icon: n.icon,
      keywords: `${n.keywords} ${n.href}`,
      run: go(n.href),
    });
    ALL_NAV.forEach((n) => out.push(nav(n)));
    const actions: Item[] = [
      { id: "a-tx", group: t("search.g.actions"), label: t("qa.addTx"), icon: Plus, keywords: "add new income expense transaction إضافة معاملة", run: () => { close(); ui.openTx(); } },
      { id: "a-tr", group: t("search.g.actions"), label: t("qa.transfer"), icon: Send, keywords: "send move money transfer تحويل", run: () => { close(); ui.openTransfer(); } },
      { id: "a-bu", group: t("search.g.actions"), label: t("qa.budget"), icon: Wallet, keywords: "create budget ميزانية", run: () => { close(); ui.openBudget(); } },
      { id: "a-go", group: t("search.g.actions"), label: t("qa.goal"), icon: Target, keywords: "add savings goal هدف", run: () => { close(); ui.openGoal(); } },
      { id: "a-ai", group: t("search.g.actions"), label: t("asst.title"), icon: Sparkles, keywords: "ask assistant ai help question اسأل مساعد", run: () => { close(); ui.setAssistant(true); } },
      { id: "a-th", group: t("search.g.actions"), label: t("theme.toggle"), icon: Moon, keywords: "dark light theme mode مظهر", run: () => { close(); update({ theme: resolvedTheme === "dark" ? "light" : "dark" }); } },
      { id: "a-la", group: t("search.g.actions"), label: t("lang.switch"), icon: Languages, keywords: "language arabic english لغة عربي", run: () => { close(); update({ lang: lang === "en" ? "ar" : "en" }); } },
      { id: "a-pr", group: t("search.g.actions"), label: t("privacy.hide"), icon: Eye, keywords: "privacy hide balances خصوصية", run: () => { close(); update({ hideBalances: !prefs.hideBalances }); } },
    ];
    out.push(...actions);

    const term = norm(q.trim());
    if (term) {
      data.transactions
        .filter((x) => norm(`${x.merchant} ${x.description} ${x.ar?.merchant ?? ""} ${x.ar?.description ?? ""} ${x.reference} ${x.amount} ${x.notes ?? ""}`).includes(term))
        .slice(0, 6)
        .forEach((x) => {
          const Icon = CATEGORY_ICON[x.category];
          out.push({
            id: `tx-${x.id}`,
            group: t("search.g.tx"),
            label: pick(x.merchant, x.ar?.merchant),
            hint: `${formatDate(x.date, lang, "dayMonth")} · ${native(x.amount, x.currency)}`,
            icon: Icon ?? Receipt,
            keywords: `${x.merchant} ${x.description} ${x.ar?.merchant ?? ""} ${x.ar?.description ?? ""} ${x.reference} ${x.amount} ${x.notes ?? ""}`,
            run: go(`/transactions?tx=${x.id}`),
          });
        });
      data.accounts.forEach((a) =>
        out.push({ id: `ac-${a.id}`, group: t("search.g.accounts"), label: pick(a.name, a.ar?.name), hint: `${a.mask} · ${pick(a.institution, a.institutionAr)}`, icon: Landmark, keywords: `${a.name} ${a.ar?.name ?? ""} ${a.institution} ${a.mask} ${a.type}`, run: go(`/accounts?id=${a.id}`) }),
      );
      data.cards.forEach((c) =>
        out.push({ id: `cd-${c.id}`, group: t("search.g.cards"), label: pick(c.nickname, c.ar?.name), hint: `•••• ${c.number.slice(-4)}`, icon: CreditCard, keywords: `${c.nickname} ${c.ar?.name ?? ""} ${c.number.slice(-4)}`, run: go(`/cards?id=${c.id}`) }),
      );
      data.budgets.forEach((b) =>
        out.push({ id: `bu-${b.id}`, group: t("search.g.budgets"), label: t(`cat.${b.category}`), hint: native(b.limit, "EGP", { decimals: 0 }), icon: Wallet, keywords: `${b.category} ${t(`cat.${b.category}`)} budget`, run: go(`/budgets?cat=${b.category}`) }),
      );
      data.goals.forEach((g) =>
        out.push({ id: `go-${g.id}`, group: t("search.g.goals"), label: pick(g.name, g.ar?.name), hint: `${Math.round((g.current / g.target) * 100)}%`, icon: Target, keywords: `${g.name} ${g.ar?.name ?? ""}`, run: go(`/goals?id=${g.id}`) }),
      );
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, q, lang, prefs.hideBalances, resolvedTheme]);

  const filtered = useMemo(() => {
    const term = norm(q.trim());
    if (!term) return items.filter((i) => i.group === t("search.g.nav") || i.group === t("search.g.actions"));
    const words = term.split(/\s+/);
    return items.filter((i) => {
      const hay = norm(`${i.label} ${i.keywords}`);
      return words.every((w) => hay.includes(w));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, q, lang]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: "nearest" });
  }, [idx]);

  const groups = useMemo(() => {
    const map = new Map<string, { item: Item; i: number }[]>();
    filtered.forEach((item, i) => {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group)!.push({ item, i });
    });
    return [...map.entries()];
  }, [filtered]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[idx]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      e.preventDefault();
      input.current?.focus();
    }
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center px-3 pt-[10dvh] md:pt-[14dvh]">
          <motion.div
            className="absolute inset-0"
            style={{ background: "var(--scrim)", backdropFilter: "blur(6px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t("search.dialog")}
            onKeyDown={onKey}
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 520, damping: 40 }}
            className="relative w-full max-w-[640px] overflow-hidden rounded-[22px] border border-line2 bg-surface shadow-[var(--shadow)]"
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search size={19} className="text-ink3" />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                role="combobox"
                aria-expanded="true"
                aria-controls={`${base}-list`}
                aria-activedescendant={filtered[idx] ? `${base}-${idx}` : undefined}
                aria-autocomplete="list"
                placeholder={t("search.placeholder")}
                className="h-14 w-full bg-transparent text-[16px] outline-none placeholder:text-ink3"
              />
              <kbd className="mono rounded-md border border-line2 px-1.5 py-0.5 text-[11px] text-ink3">Esc</kbd>
            </div>

            <div ref={list} id={`${base}-list`} role="listbox" className="max-h-[52dvh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-surface2 text-ink3">
                    <Sparkles size={24} />
                  </div>
                  <p className="font-bold">{t("search.noResults", { q })}</p>
                  <p className="mt-1 text-[13px] text-ink2">{t("search.noResultsHint")}</p>
                </div>
              ) : (
                groups.map(([g, rows]) => (
                  <div key={g} role="group" aria-label={g} className="mb-1">
                    <p className="eyebrow px-3 pb-1 pt-3">{g}</p>
                    {rows.map(({ item, i }) => {
                      const Icon = item.icon;
                      const active = i === idx;
                      return (
                        <div
                          key={item.id}
                          id={`${base}-${i}`}
                          data-idx={i}
                          role="option"
                          aria-selected={active}
                          onMouseMove={() => setIdx(i)}
                          onClick={item.run}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${active ? "bg-surface3" : ""}`}
                          style={active ? { boxShadow: "inset 2px 0 0 var(--accent)" } : undefined}
                        >
                          <span className={`grid h-8 w-8 place-items-center rounded-lg ${active ? "bg-accent text-accentfg" : "bg-surface2 text-ink2"}`}>
                            <Icon size={16} />
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{item.label}</span>
                          {item.hint && <span className="money truncate text-[12px] text-ink3">{item.hint}</span>}
                          {active && <CornerDownLeft size={15} className="text-ink3 rtl:-scale-x-100" />}
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center justify-between border-t border-line px-5 py-2.5 text-[11.5px] text-ink3">
              <span className="flex items-center gap-3">
                <span><kbd className="mono">↑↓</kbd> {t("search.navigate")}</span>
                <span><kbd className="mono">↵</kbd> {t("search.select")}</span>
              </span>
              <span className="flex items-center gap-1"><ArrowRight size={12} className="rtl:-scale-x-100" /> PULSE</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
