"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Eye, EyeOff, Languages, Moon, Plus, Search, Sun } from "lucide-react";
import { ALL_NAV } from "@/lib/nav";
import { useData } from "@/store/data";
import { useI18n, usePrefs } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { LogoMark } from "./Logo";

export function Topbar() {
  const path = usePathname();
  const { t, lang } = useI18n();
  const { prefs, update, resolvedTheme } = usePrefs();
  const { data } = useData();
  const ui = useUI();
  const unread = data.notifications.filter((n) => !n.read).length;
  const current = ALL_NAV.find((n) => path === n.href || path.startsWith(n.href + "/"));
  const initials = prefs.profile.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 flex h-[64px] items-center gap-2 border-b border-line bg-bg/85 px-4 backdrop-blur-xl md:h-[72px] md:gap-3 md:px-8">
      <Link href="/dashboard" className="me-1 md:hidden" aria-label="PULSE">
        <LogoMark size={30} />
      </Link>
      <h1 className="hidden min-w-0 truncate text-[15px] font-bold md:block lg:w-48">
        {current ? t(current.key) : "PULSE"}
      </h1>

      <button
        onClick={() => ui.setPalette(true)}
        className="group flex h-10 w-0 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-start text-[13.5px] text-ink3 transition-colors hover:border-line2 md:max-w-[460px] md:flex-none md:grow"
        aria-label={t("search.open")}
        aria-keyshortcuts="Control+K Meta+K"
      >
        <Search size={17} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate">{t("search.placeholder")}</span>
        <kbd className="mono hidden rounded-md border border-line2 px-1.5 py-0.5 text-[11px] text-ink3 sm:block" dir="ltr">
          Ctrl K
        </kbd>
      </button>

      <div className="ms-auto flex shrink-0 items-center gap-0.5 md:gap-1">
        <button
          className="btn btn-primary hidden md:inline-flex"
          onClick={() => ui.openTx()}
        >
          <Plus size={17} /> {t("tx.add")}
        </button>
        <button
          className="btn btn-ghost btn-icon hidden sm:inline-flex"
          onClick={() => update({ hideBalances: !prefs.hideBalances })}
          aria-pressed={prefs.hideBalances}
          aria-label={t("privacy.hide")}
          title={t("privacy.hide")}
        >
          {prefs.hideBalances ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
        <button
          className="btn btn-ghost btn-icon hidden sm:inline-flex"
          onClick={() => update({ lang: lang === "en" ? "ar" : "en" })}
          aria-label={t("lang.switch")}
          title={t("lang.switch")}
        >
          <Languages size={19} />
        </button>
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => update({ theme: resolvedTheme === "dark" ? "light" : "dark" })}
          aria-label={t("theme.toggle")}
          title={t("theme.toggle")}
        >
          {resolvedTheme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <button className="btn btn-ghost btn-icon relative" onClick={() => ui.setNotifs(true)} aria-label={`${t("notif.title")} (${unread})`}>
          <Bell size={19} />
          {unread > 0 && (
            <span className="absolute end-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-extrabold text-accentfg">
              {unread}
            </span>
          )}
        </button>
        <Link
          href="/settings"
          className="ms-1 grid h-9 w-9 shrink-0 md:h-10 md:w-10 place-items-center rounded-full border border-line2 bg-surface2 text-[13px] font-extrabold"
          aria-label={t("nav.settings")}
        >
          {initials}
        </Link>
      </div>
    </header>
  );
}
