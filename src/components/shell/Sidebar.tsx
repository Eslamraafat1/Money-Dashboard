"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { NAV } from "@/lib/nav";
import { useI18n, usePrefs } from "@/store/prefs";
import { useMediaQuery } from "@/components/ui/hooks";
import { LogoMark, Wordmark } from "./Logo";

export function Sidebar() {
  const path = usePathname();
  const { t, dir } = useI18n();
  const { prefs, update } = usePrefs();
  const wide = useMediaQuery("(min-width: 1280px)", true);
  const collapsed = prefs.sidebarCollapsed || !wide;
  const Chev = (dir === "rtl") === collapsed ? ChevronsLeft : ChevronsRight;

  return (
    <motion.aside
      aria-label={t("nav.primary")}
      className="sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-e border-line bg-sunk md:flex"
      animate={{ width: collapsed ? 76 : 264 }}
      initial={false}
      transition={{ type: "spring", stiffness: 380, damping: 40 }}
    >
      <div className="flex h-[72px] items-center gap-3 px-[22px]">
        <LogoMark size={32} />
        {!collapsed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }}>
            <Wordmark />
          </motion.div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV.map((section) => (
          <div key={section.key} className="mt-4 first:mt-1">
            {collapsed ? (
              <div className="mx-4 mb-2 h-px bg-line" aria-hidden />
            ) : (
              <p className="eyebrow mb-1.5 px-3">{t(section.key)}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = path === item.href || path.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      aria-label={collapsed ? t(item.key) : undefined}
                      className={`group relative flex h-11 items-center gap-3 rounded-xl px-3.5 text-[14px] font-semibold transition-colors ${active ? "text-ink" : "text-ink2 hover:bg-hover hover:text-ink"}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-active"
                          className="absolute inset-0 rounded-xl bg-surface2"
                          style={{ boxShadow: "inset 0 0 0 1px var(--border)" }}
                          transition={{ type: "spring", stiffness: 500, damping: 40 }}
                        />
                      )}
                      {active && (
                        <motion.span
                          layoutId="nav-bar"
                          className="absolute inset-y-2.5 start-0 w-[3px] rounded-full bg-accent"
                          transition={{ type: "spring", stiffness: 500, damping: 40 }}
                        />
                      )}
                      <Icon size={19} className={`relative z-10 shrink-0 ${active ? "text-accentink" : ""}`} />
                      {!collapsed && <span className="relative z-10 truncate">{t(item.key)}</span>}
                      {collapsed && (
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute start-[calc(100%+10px)] z-50 whitespace-nowrap rounded-lg border border-line2 bg-surface2 px-2.5 py-1.5 text-[12.5px] font-semibold opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                        >
                          {t(item.key)}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        {!collapsed && (
          <div className="mb-3 rounded-xl border border-line bg-surface p-3 text-[12px] leading-relaxed text-ink2">
            <span className="mb-1 flex items-center gap-2 font-bold text-ink">
              <span className="pulse-dot" /> {t("demo.badge")}
            </span>
            {t("demo.sidebarNote")}
          </div>
        )}
        {wide && (
          <button
            className="btn btn-ghost w-full justify-center"
            onClick={() => update({ sidebarCollapsed: !prefs.sidebarCollapsed })}
            aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
            aria-pressed={collapsed}
          >
            <Chev size={18} />
            {!collapsed && <span>{t("nav.collapse")}</span>}
          </button>
        )}
      </div>
    </motion.aside>
  );
}
