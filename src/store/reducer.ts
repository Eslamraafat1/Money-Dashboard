import type {
  Account,
  AppData,
  AppNotification,
  Budget,
  Goal,
  GoalContribution,
  RecurringPayment,
  Transaction,
  VirtualCard,
} from "@/lib/types";
import { applyTx, round2 } from "@/lib/finance";

export type Action =
  | { type: "hydrate"; data: AppData }
  | { type: "reset"; data: AppData }
  | { type: "tx/add"; tx: Transaction }
  | { type: "tx/delete"; id: string }
  | { type: "account/add"; account: Account }
  | { type: "account/update"; id: string; patch: Partial<Account> }
  | { type: "card/add"; card: VirtualCard }
  | { type: "card/update"; id: string; patch: Partial<VirtualCard> }
  | { type: "budget/upsert"; budget: Budget }
  | { type: "budget/delete"; id: string }
  | { type: "goal/upsert"; goal: Goal }
  | { type: "goal/delete"; id: string }
  | { type: "goal/contribute"; goalId: string; contribution: GoalContribution; tx?: Transaction }
  | { type: "goal/uncontribute"; goalId: string; contributionId: string }
  | { type: "notif/add"; notification: AppNotification }
  | { type: "notif/read"; id: string }
  | { type: "notif/readAll" }
  | { type: "notif/delete"; id: string }
  | { type: "rec/upsert"; payment: RecurringPayment }
  | { type: "rec/delete"; id: string }
  | { type: "rec/toggle"; id: string };

const sortTx = (a: Transaction, b: Transaction) =>
  a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1;

export function reducer(s: AppData, a: Action): AppData {
  switch (a.type) {
    case "hydrate":
    case "reset":
      return a.data;
    case "tx/add":
      return { ...s, transactions: [a.tx, ...s.transactions].sort(sortTx), accounts: applyTx(s.accounts, a.tx, 1) };
    case "tx/delete": {
      const tx = s.transactions.find((t) => t.id === a.id);
      if (!tx) return s;
      return {
        ...s,
        transactions: s.transactions.filter((t) => t.id !== a.id),
        accounts: applyTx(s.accounts, tx, -1),
        goals: s.goals.map((g) => ({
          ...g,
          contributions: g.contributions.map((c) => (c.txId === a.id ? { ...c, txId: undefined } : c)),
        })),
      };
    }
    case "account/add":
      return { ...s, accounts: [...s.accounts, a.account] };
    case "account/update":
      return { ...s, accounts: s.accounts.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) };
    case "card/add":
      return { ...s, cards: [...s.cards, a.card] };
    case "card/update":
      return { ...s, cards: s.cards.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) };
    case "budget/upsert": {
      const exists = s.budgets.some((b) => b.id === a.budget.id);
      return {
        ...s,
        budgets: exists ? s.budgets.map((b) => (b.id === a.budget.id ? a.budget : b)) : [...s.budgets, a.budget],
      };
    }
    case "budget/delete":
      return { ...s, budgets: s.budgets.filter((b) => b.id !== a.id) };
    case "goal/upsert": {
      const exists = s.goals.some((g) => g.id === a.goal.id);
      return { ...s, goals: exists ? s.goals.map((g) => (g.id === a.goal.id ? a.goal : g)) : [...s.goals, a.goal] };
    }
    case "goal/delete":
      return { ...s, goals: s.goals.filter((g) => g.id !== a.id) };
    case "goal/contribute": {
      const goals = s.goals.map((g) =>
        g.id === a.goalId
          ? { ...g, current: round2(g.current + a.contribution.amount), contributions: [a.contribution, ...g.contributions] }
          : g,
      );
      if (!a.tx) return { ...s, goals };
      return { ...s, goals, transactions: [a.tx, ...s.transactions].sort(sortTx), accounts: applyTx(s.accounts, a.tx, 1) };
    }
    case "goal/uncontribute": {
      const goal = s.goals.find((g) => g.id === a.goalId);
      const c = goal?.contributions.find((x) => x.id === a.contributionId);
      if (!goal || !c) return s;
      const tx = c.txId ? s.transactions.find((t) => t.id === c.txId) : undefined;
      return {
        ...s,
        goals: s.goals.map((g) =>
          g.id === a.goalId
            ? {
                ...g,
                current: Math.max(0, round2(g.current - c.amount)),
                contributions: g.contributions.filter((x) => x.id !== c.id),
              }
            : g,
        ),
        transactions: tx ? s.transactions.filter((t) => t.id !== tx.id) : s.transactions,
        accounts: tx ? applyTx(s.accounts, tx, -1) : s.accounts,
      };
    }
    case "notif/add":
      return { ...s, notifications: [a.notification, ...s.notifications] };
    case "notif/read":
      return { ...s, notifications: s.notifications.map((n) => (n.id === a.id ? { ...n, read: true } : n)) };
    case "notif/readAll":
      return { ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) };
    case "notif/delete":
      return { ...s, notifications: s.notifications.filter((n) => n.id !== a.id) };
    case "rec/upsert": {
      const exists = s.recurring.some((r) => r.id === a.payment.id);
      return {
        ...s,
        recurring: exists ? s.recurring.map((r) => (r.id === a.payment.id ? a.payment : r)) : [...s.recurring, a.payment],
      };
    }
    case "rec/delete":
      return { ...s, recurring: s.recurring.filter((r) => r.id !== a.id) };
    case "rec/toggle":
      return { ...s, recurring: s.recurring.map((r) => (r.id === a.id ? { ...r, active: !r.active } : r)) };
    default:
      return s;
  }
}
