export type Currency = "EGP" | "USD";
export type Lang = "en" | "ar";
export type Theme = "dark" | "light" | "system";
export type Density = "comfortable" | "compact";

export type TxType = "income" | "expense" | "transfer";
export type TxStatus = "completed" | "pending" | "failed";

export const EXPENSE_CATEGORIES = [
  "housing",
  "utilities",
  "food",
  "transport",
  "shopping",
  "entertainment",
  "health",
  "subscriptions",
  "travel",
] as const;
export const INCOME_CATEGORIES = ["salary", "freelance", "other_income"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type Category = ExpenseCategory | IncomeCategory | "transfer";

export type AccountType = "current" | "savings" | "wallet" | "investment";
export type AccountStatus = "active" | "frozen";

/** Optional Arabic copies of seeded, user-visible strings. */
export interface ArText {
  name?: string;
  merchant?: string;
  description?: string;
}

export interface Account {
  id: string;
  name: string;
  ar?: ArText;
  type: AccountType;
  institution: string;
  institutionAr?: string;
  currency: Currency;
  balance: number;
  /** Fictional masked number, e.g. "•••• 4821" */
  mask: string;
  iban: string;
  status: AccountStatus;
  opened: string;
}

export interface Transaction {
  id: string;
  merchant: string;
  description: string;
  ar?: ArText;
  /** Always positive. Direction comes from `type`. */
  amount: number;
  currency: Currency;
  date: string; // YYYY-MM-DD
  category: Category;
  accountId: string;
  /** transfers only */
  toAccountId?: string;
  toAmount?: number;
  fee?: number;
  type: TxType;
  status: TxStatus;
  reference: string;
  notes?: string;
  cardId?: string;
  goalId?: string;
}

export type CardStyle = "midnight" | "violet" | "silver" | "metal";
export interface VirtualCard {
  id: string;
  nickname: string;
  ar?: ArText;
  style: CardStyle;
  holder: string;
  /** Fictional demo number (never a valid PAN). */
  number: string;
  expiry: string;
  cvv: string;
  network: string;
  limit: number;
  currency: Currency;
  frozen: boolean;
  accountId: string;
}

export interface Budget {
  id: string;
  category: ExpenseCategory;
  limit: number;
}

export interface GoalContribution {
  id: string;
  amount: number;
  date: string;
  accountId?: string;
  txId?: string;
}
export interface Goal {
  id: string;
  name: string;
  ar?: ArText;
  icon: string;
  target: number;
  current: number;
  targetDate: string;
  accountId: string;
  contributions: GoalContribution[];
  hue: "lime" | "mint" | "cyan" | "violet" | "amber" | "coral";
  createdAt: string;
}

export type NotificationCategory = "income" | "bills" | "budget" | "goals" | "alerts";
export interface AppNotification {
  id: string;
  category: NotificationCategory;
  titleKey: string;
  bodyKey: string;
  params: Record<string, string | number>;
  date: string; // ISO
  read: boolean;
}

export interface RecurringPayment {
  id: string;
  name: string;
  ar?: ArText;
  amount: number;
  currency: Currency;
  category: ExpenseCategory;
  accountId: string;
  /** day of month 1–28 */
  day: number;
  active: boolean;
}

export interface Liability {
  id: string;
  name: string;
  ar?: ArText;
  kind: "credit" | "loan";
  balance: number;
  currency: Currency;
}

export interface AppData {
  accounts: Account[];
  transactions: Transaction[];
  cards: VirtualCard[];
  budgets: Budget[];
  goals: Goal[];
  notifications: AppNotification[];
  recurring: RecurringPayment[];
  liabilities: Liability[];
}

export interface Profile {
  name: string;
  email: string;
  phone: string;
  city: string;
}

export interface NotifPrefs {
  income: boolean;
  bills: boolean;
  budget: boolean;
  goals: boolean;
  alerts: boolean;
  email: boolean;
  push: boolean;
}

export interface Prefs {
  theme: Theme;
  lang: Lang;
  currency: Currency;
  density: Density;
  hideBalances: boolean;
  sidebarCollapsed: boolean;
  profile: Profile;
  notif: NotifPrefs;
  security: { twoFactor: boolean; biometric: boolean; loginAlerts: boolean };
  privacy: { analytics: boolean; personalisation: boolean };
}

export interface Insight {
  id: string;
  tone: "positive" | "neutral" | "warning";
  titleKey: string;
  bodyKey: string;
  params: Record<string, string | number>;
  href?: string;
}
