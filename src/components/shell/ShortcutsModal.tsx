"use client";

import { useUI } from "@/store/ui";
import { useI18n } from "@/store/prefs";
import { Overlay } from "@/components/ui/Overlay";

const ROWS: [string[], string][] = [
  [["Ctrl", "K"], "kbd.palette"],
  [["/"], "kbd.search"],
  [["N"], "kbd.new"],
  [["T"], "kbd.transfer"],
  [["A"], "kbd.assistant"],
  [["G", "D"], "kbd.goDash"],
  [["G", "T"], "kbd.goTx"],
  [["G", "C"], "kbd.goCards"],
  [["G", "B"], "kbd.goBudgets"],
  [["?"], "kbd.help"],
];

export function ShortcutsModal() {
  const ui = useUI();
  const { t } = useI18n();
  return (
    <Overlay open={ui.shortcuts} onClose={() => ui.setShortcuts(false)} size="sm" title={t("kbd.title")} description={t("kbd.sub")}>
      <ul className="divide-y divide-[var(--border)]">
        {ROWS.map(([keys, label]) => (
          <li key={label} className="flex items-center justify-between gap-4 py-3 text-[13.5px]">
            <span>{t(label)}</span>
            <span className="flex gap-1.5" dir="ltr">
              {keys.map((k, i) => (
                <kbd key={i} className="mono min-w-7 rounded-lg border border-line2 bg-surface2 px-2 py-1 text-center text-[12px] font-bold">{k}</kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Overlay>
  );
}
