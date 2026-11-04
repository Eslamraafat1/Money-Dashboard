"use client";

import { motion } from "motion/react";
import { useI18n } from "@/store/prefs";
import { Overlay } from "./Overlay";

export function EmptyState({
  icon,
  title,
  body,
  action,
  compact,
}: {
  icon: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col items-center justify-center text-center ${compact ? "py-8" : "py-16"}`}
    >
      <div className="relative mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-line2 bg-surface2 text-ink2">
        <span className="absolute inset-0 rounded-2xl" style={{ boxShadow: "0 0 0 8px var(--accent-soft)", opacity: 0.6 }} />
        {icon}
      </div>
      <h3 className="text-[17px] font-bold">{title}</h3>
      {body && <p className="mt-1.5 max-w-sm text-[13.5px] text-ink2">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

export function Skeleton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" style={{ borderRadius: 20 }} />
        <Skeleton className="h-72" style={{ borderRadius: 20 }} />
      </div>
      <Skeleton className="h-64" style={{ borderRadius: 20 }} />
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  danger = true,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn" onClick={onClose} data-autofocus>
            {t("common.cancel")}
          </button>
          <button
            className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-[14px] text-ink2">{body}</p>
    </Overlay>
  );
}

export function SectionTitle({
  index,
  title,
  action,
  sub,
}: {
  index?: string;
  title: string;
  action?: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="eyebrow flex items-center gap-2">
          {index && <span className="mono text-accentink">{index}</span>}
          <span className="truncate">{title}</span>
        </p>
        {sub && <p className="mt-1 text-[12.5px] text-ink3">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function DemoBadge({ label }: { label: string }) {
  return (
    <span className="chip" style={{ background: "var(--accent-soft)", color: "var(--accent-ink)" }}>
      <span className="pulse-dot" style={{ width: 6, height: 6 }} />
      {label}
    </span>
  );
}

/** Circular progress used for savings rate & goals. */
export function Ring({
  value,
  size = 96,
  stroke = 8,
  color = "var(--accent)",
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}
