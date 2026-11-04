"use client";

import { useRef } from "react";
import { Nfc, Snowflake } from "lucide-react";
import type { VirtualCard } from "@/lib/types";
import { useI18n } from "@/store/prefs";

const STYLE_CLASS = { midnight: "card-midnight", violet: "card-violet", silver: "card-silver", metal: "card-metal" } as const;

export function maskedNumber(n: string) {
  return `•••• •••• •••• ${n.slice(-4)}`;
}

export function VirtualBankCard({
  card,
  flipped = false,
  reveal = false,
  onClick,
}: {
  card: VirtualCard;
  flipped?: boolean;
  reveal?: boolean;
  onClick?: () => void;
}) {
  const { t, pick } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const cls = STYLE_CLASS[card.style];
  const dark = card.style === "silver";

  const move = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    ref.current?.style.setProperty("--mx", `${x}%`);
    ref.current?.style.setProperty("--my", `${y}%`);
    ref.current?.style.setProperty("transform", `rotateX(${(y - 50) / -14}deg) rotateY(${(x - 50) / 14}deg)`);
  };
  const leave = () => {
    ref.current?.style.removeProperty("transform");
  };

  return (
    <div className="vcard-scene" dir="ltr">
      <div className="transition-transform duration-300 ease-out" ref={ref} onPointerMove={move} onPointerLeave={leave} style={{ transformStyle: "preserve-3d" }}>
        <div
          className="vcard"
          data-flipped={flipped}
          onClick={onClick}
          role={onClick ? "button" : "img"}
          tabIndex={onClick ? 0 : undefined}
          onKeyDown={(e) => onClick && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick())}
          aria-label={`${pick(card.nickname, card.ar?.name)} •••• ${card.number.slice(-4)}`}
          style={{ cursor: onClick ? "pointer" : "default" }}
        >
          {/* front */}
          <div className={`vcard-face ${cls}`} style={{ color: dark ? "#101626" : "#f5f7fa" }}>
            <div className="vcard-noise" />
            <div className="vcard-sheen" />
            <div className="relative flex h-full flex-col justify-between p-[6%]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[clamp(11px,2.6cqw,15px)] font-extrabold tracking-[0.22em]">PULSE<span className="opacity-60">®</span></p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.18em] opacity-60">{pick(card.nickname, card.ar?.name)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-current px-1.5 py-0.5 text-[9px] font-extrabold tracking-widest opacity-70">{t("card.demoTag")}</span>
                  <Nfc size={20} className="opacity-80" />
                </div>
              </div>
              <div>
                <div className="mb-[6%] h-[26px] w-[38px] rounded-[6px]" style={{ background: "linear-gradient(135deg,#e9d9a3,#b69a4f 55%,#e9d9a3)", boxShadow: "inset 0 0 0 1px rgba(0,0,0,.25)" }} />
                <p className="mono text-[clamp(15px,4.4cqw,22px)] font-medium tracking-[0.12em]">{reveal ? card.number : maskedNumber(card.number)}</p>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[8.5px] font-bold uppercase tracking-[0.18em] opacity-55">{t("card.holder")}</p>
                  <p className="text-[13px] font-bold tracking-wider">{card.holder}</p>
                </div>
                <div className="text-end">
                  <p className="text-[8.5px] font-bold uppercase tracking-[0.18em] opacity-55">{t("card.expires")}</p>
                  <p className="mono text-[13px] font-semibold">{card.expiry}</p>
                </div>
                <p className="text-[11px] font-extrabold italic tracking-wider opacity-85">{card.network}</p>
              </div>
            </div>
            {card.frozen && (
              <div className="absolute inset-0 grid place-items-center backdrop-blur-[3px]" style={{ background: "rgba(102,199,242,.22)" }}>
                <div className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-[12px] font-extrabold text-white">
                  <Snowflake size={15} /> {t("card.frozen")}
                </div>
              </div>
            )}
          </div>

          {/* back */}
          <div className={`vcard-face vcard-back ${cls}`} style={{ color: dark ? "#101626" : "#f5f7fa" }}>
            <div className="vcard-noise" />
            <div className="relative flex h-full flex-col">
              <div className="mt-[8%] h-[18%] bg-black/85" />
              <div className="mx-[6%] mt-[5%] flex items-center gap-3">
                <div className="h-8 flex-1 rounded bg-white/85" />
                <div className="rounded bg-white px-3 py-1.5 text-[#101626]">
                  <p className="text-[8px] font-bold uppercase opacity-60">CVV</p>
                  <p className="mono text-[14px] font-bold">{reveal ? card.cvv : "•••"}</p>
                </div>
              </div>
              <p className="mx-[6%] mt-auto mb-[6%] text-[10px] leading-snug opacity-70">{t("card.backNote")}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
