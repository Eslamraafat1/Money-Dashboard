"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Send, Sparkles } from "lucide-react";
import { DEMO_MONTH } from "@/lib/constants";
import { answer } from "@/lib/assistant";
import { formatMonthKey } from "@/lib/format";
import { useData } from "@/store/data";
import { useI18n, usePrefs } from "@/store/prefs";
import { useUI } from "@/store/ui";
import { Overlay } from "@/components/ui/Overlay";

interface Msg {
  id: number;
  from: "me" | "bot";
  text: string;
  typing?: boolean;
}

function Typed({ text, onTick }: { text: string; onTick: () => void }) {
  const [n, setN] = useState(0);
  const words = text.split(" ");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(words.length);
      return;
    }
    if (n >= words.length) return;
    const id = setTimeout(() => {
      setN((x) => x + 1);
      onTick();
    }, 38);
    return () => clearTimeout(id);
  }, [n, words.length, onTick]);
  return <>{words.slice(0, n || (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? words.length : 0)).join(" ")}</>;
}

/** "Ask PULSE" — a local, rule-based assistant that answers from the demo ledger. */
export function Assistant() {
  const ui = useUI();
  const { t, lang, base, native, pick } = useI18n();
  const { prefs } = usePrefs();
  const { data } = useData();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const scroll = () => end.current?.scrollIntoView({ block: "end" });

  useEffect(() => {
    if (ui.assistant && msgs.length === 0) setMsgs([{ id: ++seq.current, from: "bot", text: t("asst.hello", { name: prefs.profile.name.split(" ")[0] }) }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.assistant]);
  useEffect(() => {
    scroll();
  }, [msgs.length]);

  const ask = (text: string) => {
    const query = text.trim();
    if (!query || busy) return;
    setQ("");
    setBusy(true);
    setMsgs((m) => [...m, { id: ++seq.current, from: "me", text: query }]);
    const a = answer(query, data, (e) => base(e, { decimals: 0 }), (n, c) => native(n, c, { decimals: 0 }), formatMonthKey(DEMO_MONTH, lang, "long"), pick);
    const reply = t(a.key, a.params);
    setTimeout(() => {
      setMsgs((m) => [...m, { id: ++seq.current, from: "bot", text: reply, typing: true }]);
      setBusy(false);
    }, 550);
  };

  const chips = ["food", "afford", "networth", "top", "goal"].map((k) => t(`asst.q.${k}`));

  return (
    <>
      <motion.button
        onClick={() => ui.setAssistant(true)}
        aria-label={t("asst.title")}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-[88px] end-4 z-[60] grid h-14 w-14 place-items-center rounded-2xl bg-accent text-accentfg shadow-[0_12px_34px_-8px_var(--accent)] md:bottom-6 md:end-6"
      >
        <span className="absolute inset-0 rounded-2xl" style={{ boxShadow: "0 0 0 0 var(--accent)", animation: "pulse-ring 2.6s var(--ease-pulse) infinite" }} aria-hidden />
        <Sparkles size={24} />
      </motion.button>

      <Overlay open={ui.assistant} onClose={() => ui.setAssistant(false)} variant="drawer" size="sm" title={t("asst.title")} description={t("asst.sub")} eyebrow={t("demo.badge")}>
        <div className="flex min-h-[55dvh] flex-col">
          <ul className="flex-1 space-y-3" aria-live="polite">
            <AnimatePresence initial={false}>
              {msgs.map((m) => (
                <motion.li key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                  <span
                    className="max-w-[88%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed"
                    style={m.from === "me" ? { background: "var(--accent)", color: "var(--accent-fg)", borderEndEndRadius: 6 } : { background: "var(--surface-2)", border: "1px solid var(--border)", borderEndStartRadius: 6 }}
                  >
                    {m.typing ? <Typed text={m.text} onTick={scroll} /> : m.text}
                  </span>
                </motion.li>
              ))}
              {busy && (
                <motion.li key="dots" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-1.5 px-2" aria-label={t("asst.thinking")}>
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-ink3" style={{ animation: `pulse-ring 1s ${i * 0.15}s infinite` }} />)}
                </motion.li>
              )}
            </AnimatePresence>
            <div ref={end} />
          </ul>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <button key={c} className="chip !px-3 !py-1.5 text-start hover:bg-hover" onClick={() => ask(c)}>{c}</button>
            ))}
          </div>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
            <input data-autofocus className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("asst.placeholder")} aria-label={t("asst.placeholder")} />
            <button className="btn btn-primary btn-icon" type="submit" aria-label={t("asst.send")} disabled={busy || !q.trim()}><Send size={17} className="rtl:-scale-x-100" /></button>
          </form>
        </div>
      </Overlay>
    </>
  );
}
