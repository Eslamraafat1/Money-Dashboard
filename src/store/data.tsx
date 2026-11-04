"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { AppData } from "@/lib/types";
import { buildSeed } from "@/lib/seed";
import { STORAGE_DATA } from "@/lib/constants";
import { reducer, type Action } from "./reducer";

interface Ctx {
  data: AppData;
  dispatch: React.Dispatch<Action>;
  hydrated: boolean;
  reset: () => void;
}
const DataContext = createContext<Ctx | null>(null);

function isValid(d: unknown): d is AppData {
  const x = d as AppData;
  return (
    !!x &&
    Array.isArray(x.accounts) &&
    Array.isArray(x.transactions) &&
    Array.isArray(x.cards) &&
    Array.isArray(x.budgets) &&
    Array.isArray(x.goals) &&
    Array.isArray(x.notifications) &&
    Array.isArray(x.recurring) &&
    Array.isArray(x.liabilities)
  );
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, buildSeed);
  const [hydrated, setHydrated] = useState(false);
  const ready = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DATA);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValid(parsed)) dispatch({ type: "hydrate", data: parsed });
      }
    } catch {
      /* corrupted storage falls back to the seed */
    }
    ready.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!ready.current) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_DATA, JSON.stringify(data));
      } catch {
        /* storage full or blocked */
      }
    }, 150);
    return () => clearTimeout(id);
  }, [data]);

  const reset = useCallback(() => {
    dispatch({ type: "reset", data: buildSeed() });
  }, []);

  const value = useMemo(() => ({ data, dispatch, hydrated, reset }), [data, hydrated, reset]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const c = useContext(DataContext);
  if (!c) throw new Error("useData outside DataProvider");
  return c;
}
