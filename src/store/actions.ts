"use client";

import { useMemo } from "react";
import type { Account, Currency, Goal, Transaction, TxType } from "@/lib/types";
import { DEMO_TODAY, TRANSFER_FEE_MAX, TRANSFER_FEE_MIN, TRANSFER_FEE_RATE } from "@/lib/constants";
import { convert, round2, toEgp } from "@/lib/finance";
import { useData } from "./data";

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

export const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const code = (p: string) =>
  `${p}-` + Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

/** Simulated fee: only cross-currency moves pay a 0.25% FX service fee (EGP 5–75). */
export function transferFee(amountSrc: number, from: Currency, to: Currency): number {
  if (from === to) return 0;
  const egp = Math.min(TRANSFER_FEE_MAX, Math.max(TRANSFER_FEE_MIN, toEgp(amountSrc, from) * TRANSFER_FEE_RATE));
  return round2(convert(egp, "EGP", from));
}

export interface NewTxInput {
  type: TxType;
  description: string;
  amount: number;
  currency: Currency;
  category: string;
  accountId: string;
  date: string;
  notes?: string;
}

export interface TransferInput {
  fromId: string;
  toId: string;
  amount: number;
  currency: Currency;
  note?: string;
  goalId?: string;
}

export function quoteTransfer(from: Account, to: Account, amount: number, currency: Currency) {
  const amountSrc = round2(convert(amount, currency, from.currency));
  const fee = transferFee(amountSrc, from.currency, to.currency);
  const toAmount = round2(convert(amountSrc, from.currency, to.currency));
  return { amountSrc, fee, toAmount, total: round2(amountSrc + fee), cross: from.currency !== to.currency };
}

export function useActions() {
  const { data, dispatch } = useData();
  return useMemo(() => {
    const acc = (id: string) => data.accounts.find((a) => a.id === id);

    const buildTransfer = (i: TransferInput): Result<Transaction> => {
      const from = acc(i.fromId);
      const to = acc(i.toId);
      if (!from || !to || from.id === to.id) return { ok: false, error: "err.sameAccount" };
      if (!(i.amount > 0)) return { ok: false, error: "err.amount" };
      if (from.status === "frozen") return { ok: false, error: "err.frozen" };
      const q = quoteTransfer(from, to, i.amount, i.currency);
      if (q.total > from.balance + 1e-9) return { ok: false, error: "err.insufficient" };
      const tx: Transaction = {
        id: uid("tx"),
        merchant: `Transfer to ${to.name}`,
        description: i.note?.trim() || (i.goalId ? "Goal contribution" : "Transfer between accounts"),
        ar: {
          merchant: `تحويل إلى ${to.ar?.name ?? to.name}`,
          description: i.note?.trim() || (i.goalId ? "مساهمة في هدف ادخار" : "تحويل بين الحسابات"),
        },
        amount: q.amountSrc,
        currency: from.currency,
        date: DEMO_TODAY,
        category: "transfer",
        accountId: from.id,
        toAccountId: to.id,
        toAmount: q.toAmount,
        fee: q.fee,
        type: "transfer",
        status: "completed",
        reference: code("TRF"),
        goalId: i.goalId,
      };
      return { ok: true, value: tx };
    };

    return {
      addTransaction(i: NewTxInput): Result<Transaction> {
        const a = acc(i.accountId);
        if (!a) return { ok: false, error: "err.required" };
        if (a.status === "frozen") return { ok: false, error: "err.frozen" };
        if (i.type === "expense" && convert(i.amount, i.currency, a.currency) > a.balance + 1e-9)
          return { ok: false, error: "err.insufficient" };
        const tx: Transaction = {
          id: uid("tx"),
          merchant: i.description.trim(),
          description: i.description.trim(),
          amount: round2(i.amount),
          currency: i.currency,
          date: i.date,
          category: i.category as Transaction["category"],
          accountId: i.accountId,
          type: i.type,
          status: "completed",
          reference: code("PLS"),
          notes: i.notes?.trim() || undefined,
        };
        dispatch({ type: "tx/add", tx });
        return { ok: true, value: tx };
      },
      deleteTransaction(id: string) {
        dispatch({ type: "tx/delete", id });
      },
      transfer(i: TransferInput): Result<Transaction> {
        const r = buildTransfer(i);
        if (r.ok) dispatch({ type: "tx/add", tx: r.value });
        return r;
      },
      contribute(goal: Goal, fromId: string, amountEgp: number): Result<undefined> {
        if (!(amountEgp > 0)) return { ok: false, error: "err.amount" };
        const contribId = uid("gc");
        if (fromId === goal.accountId) {
          dispatch({
            type: "goal/contribute",
            goalId: goal.id,
            contribution: { id: contribId, amount: round2(amountEgp), date: DEMO_TODAY, accountId: fromId },
          });
          return { ok: true, value: undefined };
        }
        const from = acc(fromId);
        if (!from) return { ok: false, error: "err.required" };
        const r = buildTransfer({
          fromId,
          toId: goal.accountId,
          amount: amountEgp,
          currency: "EGP",
          goalId: goal.id,
          note: `Goal: ${goal.name}`,
        });
        if (!r.ok) return r;
        dispatch({
          type: "goal/contribute",
          goalId: goal.id,
          contribution: { id: contribId, amount: round2(amountEgp), date: DEMO_TODAY, accountId: fromId, txId: r.value.id },
          tx: r.value,
        });
        return { ok: true, value: undefined };
      },
    };
  }, [data, dispatch]);
}
