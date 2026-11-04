"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useI18n } from "@/store/prefs";
import { useMediaQuery } from "./hooks";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  variant?: "modal" | "drawer";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Eyebrow shown above the title, e.g. "DEMO" */
  eyebrow?: string;
  headerExtra?: React.ReactNode;
}

const WIDTH = { sm: "md:w-[420px]", md: "md:w-[520px]", lg: "md:w-[640px]" };

export function Overlay({
  open,
  onClose,
  title,
  description,
  variant = "modal",
  size = "md",
  children,
  footer,
  eyebrow,
  headerExtra,
}: Props) {
  const { dir, t } = useI18n();
  const desktop = useMediaQuery("(min-width: 768px)");
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const returnTo = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const node = ref.current;
    const first = node?.querySelector<HTMLElement>("[data-autofocus]") ?? node?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? node)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const a = items[0];
      const z = items[items.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      returnTo.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (typeof document === "undefined") return null;

  const hidden = variant === "drawer" ? { x: dir === "rtl" ? "-100%" : "100%" } : { opacity: 0, scale: 0.96, y: 14 };
  const sheet = { y: "100%" };
  const from = desktop ? hidden : sheet;
  const to = desktop ? { x: 0, opacity: 1, scale: 1, y: 0 } : { y: 0 };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-[80] flex items-end ${variant === "drawer" ? "md:items-stretch md:justify-end" : "md:items-center md:justify-center"}`}
        >
          <motion.div
            className="absolute inset-0"
            style={{ background: "var(--scrim)", backdropFilter: "blur(3px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={from}
            animate={to}
            exit={from}
            transition={{ type: "spring", stiffness: 420, damping: 38, mass: 0.9 }}
            className={`relative flex w-full flex-col outline-none ${WIDTH[size]} max-h-[92dvh] rounded-t-[28px] border border-line2 bg-surface shadow-[var(--shadow)] ${
              variant === "drawer" ? "md:max-h-none md:h-full md:rounded-none md:border-y-0 md:border-e-0" : "md:max-h-[88dvh] md:rounded-[24px]"
            }`}
          >
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-line2 md:hidden" aria-hidden />
            <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-4 md:pt-6">
              <div className="min-w-0">
                {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
                <h2 id={titleId} className="text-xl font-bold tracking-tight">
                  {title}
                </h2>
                {description && <p className="mt-1 text-[13px] text-ink2">{description}</p>}
              </div>
              <div className="flex items-center gap-1">
                {headerExtra}
                <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label={t("common.close")}>
                  <X size={18} />
                </button>
              </div>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-2">{children}</div>
            {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-6 py-4">{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
