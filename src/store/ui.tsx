"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { NewTxInput } from "./actions";

interface UIState {
  txForm: { open: boolean; preset?: Partial<NewTxInput> };
  budgetForm: { open: boolean; budgetId?: string };
  goalForm: { open: boolean; goalId?: string };
  accountForm: boolean;
  transfer: { open: boolean; fromId?: string; toId?: string };
  palette: boolean;
  notifs: boolean;
  more: boolean;
  assistant: boolean;
  shortcuts: boolean;
}
interface UICtx extends UIState {
  openTx: (preset?: Partial<NewTxInput>) => void;
  closeTx: () => void;
  openBudget: (id?: string) => void;
  closeBudget: () => void;
  openGoal: (id?: string) => void;
  closeGoal: () => void;
  openAccount: () => void;
  closeAccount: () => void;
  openTransfer: (fromId?: string, toId?: string) => void;
  closeTransfer: () => void;
  setPalette: (v: boolean) => void;
  setNotifs: (v: boolean) => void;
  setMore: (v: boolean) => void;
  setAssistant: (v: boolean) => void;
  setShortcuts: (v: boolean) => void;
}
const Ctx = createContext<UICtx | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [txForm, setTx] = useState<UIState["txForm"]>({ open: false });
  const [budgetForm, setBudget] = useState<UIState["budgetForm"]>({ open: false });
  const [goalForm, setGoal] = useState<UIState["goalForm"]>({ open: false });
  const [accountForm, setAccount] = useState(false);
  const [transfer, setTransfer] = useState<UIState["transfer"]>({ open: false });
  const [palette, setPalette] = useState(false);
  const [notifs, setNotifs] = useState(false);
  const [more, setMore] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);

  const openTx = useCallback((preset?: Partial<NewTxInput>) => setTx({ open: true, preset }), []);
  const closeTx = useCallback(() => setTx((s) => ({ ...s, open: false })), []);
  const openBudget = useCallback((budgetId?: string) => setBudget({ open: true, budgetId }), []);
  const closeBudget = useCallback(() => setBudget((s) => ({ ...s, open: false })), []);
  const openGoal = useCallback((goalId?: string) => setGoal({ open: true, goalId }), []);
  const closeGoal = useCallback(() => setGoal((s) => ({ ...s, open: false })), []);
  const openAccount = useCallback(() => setAccount(true), []);
  const closeAccount = useCallback(() => setAccount(false), []);
  const openTransfer = useCallback((fromId?: string, toId?: string) => setTransfer({ open: true, fromId, toId }), []);
  const closeTransfer = useCallback(() => setTransfer((s) => ({ ...s, open: false })), []);

  const value = useMemo<UICtx>(
    () => ({
      txForm, budgetForm, goalForm, accountForm, transfer, palette, notifs, more, assistant, shortcuts,
      openTx, closeTx, openBudget, closeBudget, openGoal, closeGoal, openAccount, closeAccount,
      openTransfer, closeTransfer, setPalette, setNotifs, setMore, setAssistant, setShortcuts,
    }),
    [txForm, budgetForm, goalForm, accountForm, transfer, palette, notifs, more, assistant, shortcuts, openTx, closeTx, openBudget, closeBudget, openGoal, closeGoal, openAccount, closeAccount, openTransfer, closeTransfer],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUI() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useUI outside UIProvider");
  return c;
}
