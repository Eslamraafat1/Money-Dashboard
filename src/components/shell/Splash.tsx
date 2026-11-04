"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import gsap from "gsap";
import { LogoMark } from "./Logo";
import { useI18n } from "@/store/prefs";

/** Brand entrance: the signal line draws itself, the mark pulses, then the app is revealed. */
export function Splash({ show }: { show: boolean }) {
  const { t } = useI18n();
  const line = useRef<SVGPathElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!show || !line.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const len = line.current.getTotalLength();
    gsap.set(line.current, { strokeDasharray: len, strokeDashoffset: len });
    const tl = gsap.timeline();
    tl.to(line.current, { strokeDashoffset: 0, duration: 1.1, ease: "power3.inOut" }).fromTo(
      "[data-splash-word]",
      { opacity: 0, y: 10, letterSpacing: "0.4em" },
      { opacity: 1, y: 0, letterSpacing: "0.18em", duration: 0.7, ease: "expo.out" },
      0.35,
    );
    return () => {
      tl.kill();
    };
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          ref={root}
          className="fixed inset-0 z-[200] grid place-items-center bg-bg"
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          role="status"
          aria-label={t("common.loading")}
        >
          <div className="flex flex-col items-center gap-6">
            <LogoMark size={64} />
            <svg width="240" height="40" viewBox="0 0 240 40" fill="none" aria-hidden>
              <path
                ref={line}
                d="M0 20h70l10-16 14 32 12-24 8 8h126"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p data-splash-word className="text-[22px] font-extrabold tracking-[0.18em]" dir="ltr" style={{ opacity: 0 }}>
              PULSE®
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
