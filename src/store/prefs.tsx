"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Currency, Prefs } from "@/lib/types";
import { DEFAULT_PROFILE } from "@/lib/seed";
import { STORAGE_PREFS } from "@/lib/constants";
import { convert } from "@/lib/finance";
import { formatMoney, type MoneyOpts } from "@/lib/format";
import { dictionaries, translate } from "@/lib/i18n";

export const DEFAULT_PREFS: Prefs = {
  theme: "dark",
  lang: "en",
  currency: "EGP",
  density: "comfortable",
  hideBalances: false,
  sidebarCollapsed: false,
  profile: DEFAULT_PROFILE,
  notif: { income: true, bills: true, budget: true, goals: true, alerts: true, email: false, push: true },
  security: { twoFactor: true, biometric: false, loginAlerts: true },
  privacy: { analytics: false, personalisation: true },
};

interface PrefsCtx {
  prefs: Prefs;
  update: (patch: Partial<Prefs>) => void;
  resetPrefs: () => void;
  ready: boolean;
  resolvedTheme: "dark" | "light";
}
const Ctx = createContext<PrefsCtx | null>(null);

export function applyDom(p: Prefs): "dark" | "light" {
  const root = document.documentElement;
  const resolved: "dark" | "light" =
    p.theme === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : p.theme;
  root.dataset.theme = resolved;
  root.lang = p.lang;
  root.dir = p.lang === "ar" ? "rtl" : "ltr";
  root.dataset.density = p.density;
  root.dataset.privacy = String(p.hideBalances);
  return resolved;
}

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const [resolvedTheme, setResolved] = useState<"dark" | "light">("dark");
  const loaded = useRef(false);

  useEffect(() => {
    let p = DEFAULT_PREFS;
    try {
      const raw = localStorage.getItem(STORAGE_PREFS);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Prefs>;
        p = {
          ...DEFAULT_PREFS,
          ...s,
          profile: { ...DEFAULT_PREFS.profile, ...s.profile },
          notif: { ...DEFAULT_PREFS.notif, ...s.notif },
          security: { ...DEFAULT_PREFS.security, ...s.security },
          privacy: { ...DEFAULT_PREFS.privacy, ...s.privacy },
        };
      }
    } catch {
      /* ignore */
    }
    loaded.current = true;
    setPrefs(p);
    setResolved(applyDom(p));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    setResolved(applyDom(prefs));
    try {
      localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
      localStorage.setItem(
        "pulse.v1.boot",
        JSON.stringify({ theme: prefs.theme, lang: prefs.lang, density: prefs.density, hide: prefs.hideBalances }),
      );
    } catch {
      /* ignore */
    }
  }, [prefs]);

  useEffect(() => {
    if (prefs.theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: light)");
    const on = () => setResolved(applyDom(prefs));
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [prefs]);

  const update = useCallback((patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch })), []);
  const resetPrefs = useCallback(() => setPrefs(DEFAULT_PREFS), []);
  const value = useMemo(
    () => ({ prefs, update, resetPrefs, ready, resolvedTheme }),
    [prefs, update, resetPrefs, ready, resolvedTheme],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePrefs outside PrefsProvider");
  return c;
}

/** Translation + locale-aware formatting bound to the current preferences. */
export function useI18n() {
  const { prefs } = usePrefs();
  const lang = prefs.lang;
  const currency = prefs.currency;
  return useMemo(() => {
    const dict = dictionaries[lang];
    const t = (key: string, params?: Record<string, string | number>) => translate(dict, key, params, lang);
    const pick = (en: string, ar?: string) => (lang === "ar" && ar ? ar : en);
    /** Format an EGP-based figure in the user's preferred display currency. */
    const base = (egp: number, o?: MoneyOpts) => formatMoney(convert(egp, "EGP", currency), currency, lang, o);
    const native = (amount: number, c: Currency, o?: MoneyOpts) => formatMoney(amount, c, lang, o);
    const toDisplay = (egp: number) => convert(egp, "EGP", currency);
    return { t, lang, dir: lang === "ar" ? ("rtl" as const) : ("ltr" as const), pick, base, native, toDisplay, currency };
  }, [lang, currency]);
}
