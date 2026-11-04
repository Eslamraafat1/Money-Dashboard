"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Bell, CheckCheck, CircleDollarSign, Receipt, Target, Trash2, Wallet } from "lucide-react";
import type { AppNotification, NotificationCategory } from "@/lib/types";
import { formatDate, formatRelativeDay } from "@/lib/format";
import { DEMO_TODAY } from "@/lib/constants";
import { useData } from "@/store/data";
import { useI18n } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { Overlay } from "@/components/ui/Overlay";
import { EmptyState } from "@/components/ui/misc";

const ICON = { income: CircleDollarSign, bills: Receipt, budget: Wallet, goals: Target, alerts: AlertTriangle };
const TONE: Record<NotificationCategory, string> = {
  income: "var(--mint)",
  bills: "var(--cyan)",
  budget: "var(--amber)",
  goals: "var(--accent-ink)",
  alerts: "var(--coral)",
};
const FILTERS: Array<NotificationCategory | "all"> = ["all", "income", "bills", "budget", "goals", "alerts"];

export function useNotificationText() {
  const { t, lang, base } = useI18n();
  return (n: AppNotification) => {
    const p: Record<string, string | number> = { ...n.params };
    if (typeof p.amount === "number") p.amount = base(p.amount, { decimals: 0 });
    if (typeof p.date === "string") p.date = formatDate(p.date, lang, "dayMonth");
    return { title: t(n.titleKey, p), body: t(n.bodyKey, p) };
  };
}

export function NotificationCenter() {
  const ui = useUI();
  const { t, lang } = useI18n();
  const { data, dispatch } = useData();
  const [filter, setFilter] = useState<NotificationCategory | "all">("all");
  const text = useNotificationText();
  const list = useMemo(
    () => data.notifications.filter((n) => filter === "all" || n.category === filter),
    [data.notifications, filter],
  );
  const unread = data.notifications.filter((n) => !n.read).length;

  return (
    <Overlay
      open={ui.notifs}
      onClose={() => ui.setNotifs(false)}
      variant="drawer"
      size="sm"
      title={t("notif.title")}
      description={unread ? t("notif.unread", { n: unread }) : t("notif.allCaughtUp")}
      headerExtra={
        <button
          className="btn btn-ghost btn-sm"
          disabled={!unread}
          onClick={() => dispatch({ type: "notif/readAll" })}
        >
          <CheckCheck size={16} /> {t("notif.markAll")}
        </button>
      }
    >
      <div className="scroll-x -mx-1 mb-4 flex gap-1.5 px-1" role="tablist" aria-label={t("notif.filter")}>
        {FILTERS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className="chip shrink-0 !px-3 !py-1 transition-colors"
            style={filter === f ? { background: "var(--accent)", color: "var(--accent-fg)" } : undefined}
          >
            {t(`notif.cat.${f}`)}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState compact icon={<Bell size={26} />} title={t("notif.empty")} body={t("notif.emptyBody")} />
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {list.map((n) => {
              const I = ICON[n.category];
              const { title, body } = text(n);
              return (
                <motion.li
                  key={n.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: lang === "ar" ? -30 : 30, transition: { duration: 0.18 } }}
                  className={`relative rounded-2xl border p-3.5 ${n.read ? "border-line bg-transparent" : "border-line2 bg-surface2"}`}
                >
                  <div className="flex gap-3">
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                      style={{ background: `color-mix(in srgb, ${TONE[n.category]} 16%, transparent)`, color: TONE[n.category] }}
                    >
                      <I size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13.5px] font-bold">
                          {!n.read && <span className="sr-only">{t("notif.new")}: </span>}
                          {title}
                        </p>
                        {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />}
                      </div>
                      <p className="mt-0.5 text-[12.5px] leading-snug text-ink2">{body}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11.5px] text-ink3">{formatRelativeDay(n.date.slice(0, 10), DEMO_TODAY, lang)}</span>
                        <span className="flex gap-1">
                          {!n.read && (
                            <button className="btn btn-ghost btn-sm" onClick={() => dispatch({ type: "notif/read", id: n.id })}>
                              {t("notif.markRead")}
                            </button>
                          )}
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            aria-label={t("common.delete")}
                            onClick={() => dispatch({ type: "notif/delete", id: n.id })}
                          >
                            <Trash2 size={15} />
                          </button>
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </Overlay>
  );
}
