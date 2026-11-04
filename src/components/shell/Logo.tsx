export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden>
      <rect width="40" height="40" rx="11" fill="var(--accent)" />
      <path
        d="M5 21h7.5l3-9 5 18 4-13 2.5 4H35"
        stroke="var(--accent-fg)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  return (
    <span className="flex items-baseline font-extrabold tracking-[0.14em]" style={{ fontSize: size }} dir="ltr">
      PULSE<sup className="ms-0.5 text-[0.5em] font-semibold tracking-normal text-ink3">®</sup>
    </span>
  );
}
