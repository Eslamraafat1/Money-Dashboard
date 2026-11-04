"use client";

import { useEffect, useRef, useState } from "react";

export function useMediaQuery(query: string, initial = false) {
  const [match, setMatch] = useState(initial);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

export function usePrefersReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

const easeOutExpo = (x: number) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));

/** Tweens a number; the first run counts up from 0, later changes ease from the previous value. */
export function useCountUp(target: number, duration = 1100) {
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState(0);
  const from = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    if (reduced) {
      setValue(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const origin = first.current ? 0 : from.current;
    const dur = first.current ? duration : 520;
    first.current = false;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const v = origin + (target - origin) * easeOutExpo(p);
      from.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);
  return value;
}
