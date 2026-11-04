"use client";

/** Shared, readable tooltip shell used by every chart. */
export function TooltipCard({
  title,
  rows,
  footer,
}: {
  title: string;
  rows: { label: string; value: string; color?: string; strong?: boolean }[];
  footer?: React.ReactNode;
}) {
  return (
    <div
      className="min-w-[170px] rounded-xl border border-line2 px-3.5 py-3 text-[12.5px] shadow-[var(--shadow)]"
      style={{ background: "var(--surface-2)", color: "var(--text)" }}
    >
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink3">{title}</p>
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-2 text-ink2">
              {r.color && <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />}
              {r.label}
            </span>
            <span className={`money ${r.strong ? "text-[14px] font-extrabold" : "font-semibold"}`} data-private>
              {r.value}
            </span>
          </div>
        ))}
      </div>
      {footer && <div className="mt-2 border-t border-line pt-2">{footer}</div>}
    </div>
  );
}
