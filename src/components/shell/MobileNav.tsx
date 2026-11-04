"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CreditCard, Eye, EyeOff, Languages, LayoutDashboard, MoreHorizontal, Moon, Plus, Receipt, Sun } from "lucide-react";
import { ALL_NAV } from "@/lib/nav";
import { useI18n, usePrefs } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { Overlay } from "@/components/ui/Overlay";

const TABS = [
  { href: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard },
  { href: "/transactions", key: "nav.transactions", icon: Receipt },
  { href: "/cards", key: "nav.cards", icon: CreditCard },
];

export function MobileNav() {
  const path = usePathname();
  const router = useRouter();
  const { t, lang } = useI18n();
  const { prefs, update, resolvedTheme } = usePrefs();
  const ui = useUI();

  const tab = (tb: (typeof TABS)[number]) => {
    const active = path.startsWith(tb.href);
    const Icon = tb.icon;
    return (
      <Link
        key={tb.href}
        href={tb.href}
        aria-current={active ? "page" : undefined}
        className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-bold ${active ? "text-ink" : "text-ink3"}`}
      >
        {active && <motion.span layoutId="mob-active" className="absolute top-0 h-[3px] w-8 rounded-full bg-accent" />}
        <Icon size={21} className={active ? "text-accentink" : ""} />
        <span className="truncate">{t(tb.key)}</span>
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label={t("nav.primary")}
        className="fixed inset-x-0 bottom-0 z-50 flex items-stretch border-t border-line bg-bg/92 px-2 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)", height: "calc(64px + env(safe-area-inset-bottom))" }}
      >
        {tab(TABS[0])}
        {tab(TABS[1])}
        <div className="relative flex flex-1 items-center justify-center">
          <button
            onClick={() => ui.openTx()}
            aria-label={t("tx.add")}
            className="-mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-accent text-accentfg shadow-[0_10px_30px_-8px_var(--accent)] transition-transform active:scale-90"
          >
            <Plus size={26} strokeWidth={2.6} />
          </button>
        </div>
        {tab(TABS[2])}
        <button
          onClick={() => ui.setMore(true)}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-bold text-ink3"
          aria-haspopup="dialog"
        >
          <MoreHorizontal size={21} />
          <span>{t("nav.more")}</span>
        </button>
      </nav>

      <Overlay open={ui.more} onClose={() => ui.setMore(false)} title={t("nav.more")}>
        <div className="grid grid-cols-3 gap-2.5">
          {ALL_NAV.map((n) => {
            const Icon = n.icon;
            const active = path.startsWith(n.href);
            return (
              <button
                key={n.href}
                onClick={() => {
                  ui.setMore(false);
                  router.push(n.href);
                }}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-3.5 text-[12px] font-bold ${active ? "border-accent bg-accentsoft" : "border-line bg-surface2"}`}
              >
                <Icon size={22} className={active ? "text-accentink" : "text-ink2"} />
                {t(n.key)}
              </button>
            );
          })}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <button className="btn flex-col gap-1 py-3" style={{ minHeight: 72 }} onClick={() => update({ lang: lang === "en" ? "ar" : "en" })}>
            <Languages size={20} />
            <span className="text-[12px]">{lang === "en" ? "العربية" : "English"}</span>
          </button>
          <button className="btn flex-col gap-1 py-3" style={{ minHeight: 72 }} onClick={() => update({ theme: resolvedTheme === "dark" ? "light" : "dark" })}>
            {resolvedTheme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            <span className="text-[12px]">{t("theme.toggle")}</span>
          </button>
          <button className="btn flex-col gap-1 py-3" style={{ minHeight: 72 }} onClick={() => update({ hideBalances: !prefs.hideBalances })}>
            {prefs.hideBalances ? <EyeOff size={20} /> : <Eye size={20} />}
            <span className="text-[12px]">{t("privacy.hide")}</span>
          </button>
        </div>
      </Overlay>
    </>
  );
}
