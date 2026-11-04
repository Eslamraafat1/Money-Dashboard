"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { z } from "zod";

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: (p: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}
export function Field({ label, error, hint, className = "", children }: FieldProps) {
  const id = useId();
  const msg = `${id}-msg`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[12.5px] font-semibold text-ink2">
        {label}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error || hint ? msg : undefined })}
      {(error || hint) && (
        <p id={msg} className={`mt-1.5 text-[12px] ${error ? "text-neg" : "text-ink3"}`} role={error ? "alert" : undefined}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

interface SegProps<T extends string> {
  options: { value: T; label: React.ReactNode; aria?: string }[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
  id: string;
  size?: "sm" | "md";
  className?: string;
}
export function Segmented<T extends string>({ options, value, onChange, ariaLabel, id, size = "md", className = "" }: SegProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex rounded-xl border border-line bg-surface2 p-0.5 ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            aria-label={o.aria}
            onClick={() => onChange(o.value)}
            className={`relative rounded-[10px] font-semibold transition-colors ${size === "sm" ? "px-2.5 py-1 text-[12px]" : "px-3.5 py-1.5 text-[13px]"} ${active ? "text-accentfg" : "text-ink2 hover:text-ink"}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-[10px] bg-accent"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative z-10">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-[14px] font-semibold">
          {label}
        </label>
        {description && <p className="text-[12.5px] text-ink3">{description}</p>}
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative h-7 w-12 shrink-0 rounded-full border border-line2 transition-colors"
        style={{ background: checked ? "var(--accent)" : "var(--surface-3)" }}
      >
        <span
          className={`absolute top-0.5 block h-[22px] w-[22px] rounded-full transition-transform duration-200 [transition-timing-function:cubic-bezier(.22,1,.36,1)] ${checked ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0"}`}
          style={{ background: checked ? "var(--accent-fg)" : "var(--text-2)", insetInlineStart: 2 }}
        />
      </button>
    </div>
  );
}

export function ProgressBar({
  value,
  color = "var(--accent)",
  height = 6,
  track = "var(--surface-3)",
  label,
}: {
  value: number;
  color?: string;
  height?: number;
  track?: string;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      className="w-full overflow-hidden rounded-full"
      style={{ height, background: track }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

/** Zod helper: returns { ok, data } or a flat map of field → i18n error key. */
export function validate<S extends z.ZodTypeAny>(
  schema: S,
  values: unknown,
): { ok: true; data: z.infer<S> } | { ok: false; errors: Record<string, string> } {
  const r = schema.safeParse(values);
  if (r.success) return { ok: true, data: r.data };
  const errors: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}
