"use client";

import { motion } from "motion/react";

export function PageHeader({
  eyebrow,
  title,
  sub,
  actions,
  display,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  actions?: React.ReactNode;
  display?: boolean;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9"
    >
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className={display ? "display text-[40px] leading-[1.05] md:text-[56px]" : "text-[28px] font-extrabold leading-tight tracking-tight md:text-[34px]"}>{title}</h2>
        {sub && <p className="mt-2 max-w-2xl text-[14.5px] text-ink2">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.header>
  );
}
