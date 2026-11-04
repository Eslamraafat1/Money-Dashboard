"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useI18n } from "@/store/prefs";

type Tone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  tone: Tone;
  title: string;
  body?: string;
}
interface Ctx {
  toast: (tone: Tone, title: string, body?: string) => void;
}
const ToastCtx = createContext<Ctx | null>(null);
let seq = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const { t } = useI18n();
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (tone: Tone, title: string, body?: string) => {
      const id = ++seq;
      setItems((l) => [...l.slice(-3), { id, tone, title, body }]);
      setTimeout(() => dismiss(id), tone === "error" ? 6000 : 4000);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ toast }), [toast]);
  const Icon = { success: CheckCircle2, error: AlertTriangle, info: Info };
  const color = { success: "var(--positive)", error: "var(--negative)", info: "var(--cyan)" };
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[88px] z-[120] flex flex-col items-center gap-2 px-4 md:bottom-24 md:items-end md:px-6"
        role="status"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {items.map((i) => {
            const I = Icon[i.tone];
            return (
              <motion.div
                key={i.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                transition={{ type: "spring", stiffness: 500, damping: 36 }}
                className="pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-2xl border border-line2 bg-surface2 p-3.5 shadow-[var(--shadow)]"
              >
                <I size={20} style={{ color: color[i.tone], flexShrink: 0, marginTop: 1 }} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold">{i.title}</p>
                  {i.body && <p className="mt-0.5 text-[12.5px] text-ink2">{i.body}</p>}
                </div>
                <button className="text-ink3 hover:text-ink" onClick={() => dismiss(i.id)} aria-label={t("common.dismiss")}>
                  <X size={16} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const c = useContext(ToastCtx);
  if (!c) throw new Error("useToast outside ToastProvider");
  return c.toast;
}
