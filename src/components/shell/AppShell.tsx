"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useData } from "@/store/data";
import { usePrefs } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileNav } from "./MobileNav";
import { Splash } from "./Splash";
import { NotificationCenter } from "./NotificationCenter";
import { CommandPalette } from "./CommandPalette";
import { PageSkeleton } from "@/components/ui/misc";
import { TransactionFormModal } from "@/features/forms/TransactionFormModal";
import { BudgetFormModal } from "@/features/forms/BudgetFormModal";
import { GoalFormModal } from "@/features/forms/GoalFormModal";
import { AccountFormModal } from "@/features/forms/AccountFormModal";
import { Assistant } from "./Assistant";
import { ShortcutsModal } from "./ShortcutsModal";
import { TransferModal } from "@/features/transfers/TransferModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { hydrated } = useData();
  const { ready } = usePrefs();
  const [splash, setSplash] = useState(true);
  const router = useRouter();
  const ui = useUI();

  useEffect(() => {
    if (!(hydrated && ready)) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem("pulse.splash") === "1";
      sessionStorage.setItem("pulse.splash", "1");
    } catch {
      /* ignore */
    }
    const id = setTimeout(() => setSplash(false), seen ? 120 : 1500);
    return () => clearTimeout(id);
  }, [hydrated, ready]);

  /* cursor spotlight on panels */
  useEffect(() => {
    const on = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(".panel") as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sx", `${e.clientX - r.left}px`);
      el.style.setProperty("--sy", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", on, { passive: true });
    return () => document.removeEventListener("pointermove", on);
  }, []);

  /* keyboard shortcuts: N new tx · T transfer · / search · G then D/T/A/C/B/O/N/R/S navigation */
  useEffect(() => {
    let g = 0;
    const map: Record<string, string> = { d: "/dashboard", t: "/transactions", a: "/accounts", c: "/cards", f: "/transfers", b: "/budgets", o: "/goals", n: "/analytics", r: "/reports", s: "/settings" };
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable || document.querySelector('[role="dialog"]')) return;
      const k = e.key.toLowerCase();
      if (g && Date.now() - g < 1200 && map[k]) { g = 0; router.push(map[k]); return; }
      g = 0;
      if (k === "g") g = Date.now();
      else if (k === "n") { e.preventDefault(); ui.openTx(); }
      else if (k === "t") { e.preventDefault(); ui.openTransfer(); }
      else if (k === "/") { e.preventDefault(); ui.setPalette(true); }
      else if (k === "a") { e.preventDefault(); ui.setAssistant(true); }
      else if (k === "?") { e.preventDefault(); ui.setShortcuts(true); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [router, ui]);

  return (
    <div className="flex min-h-dvh">
      <Splash show={splash} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[300] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-accentfg">
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main" className="mx-auto w-full max-w-[1480px] flex-1 px-4 pb-[110px] pt-6 md:px-8 md:pb-16 md:pt-9" tabIndex={-1}>
          {hydrated && ready ? (
            <motion.div key={path} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}>
              <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
            </motion.div>
          ) : (
            <PageSkeleton />
          )}
        </main>
      </div>
      <MobileNav />
      <NotificationCenter />
      <CommandPalette />
      <TransactionFormModal />
      <BudgetFormModal />
      <GoalFormModal />
      <AccountFormModal />
      <TransferModal />
      <Assistant />
      <ShortcutsModal />
    </div>
  );
}
