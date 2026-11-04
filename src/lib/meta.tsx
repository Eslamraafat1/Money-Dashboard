import {
  Banknote,
  Briefcase,
  Car,
  Clapperboard,
  Coins,
  HeartPulse,
  Home,
  Landmark,
  LineChart,
  PiggyBank,
  Plane,
  Repeat,
  Shield,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
  ArrowLeftRight,
  type LucideIcon,
} from "lucide-react";
import type { AccountType, Category, Goal } from "./types";

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  housing: Home,
  utilities: Zap,
  food: Utensils,
  transport: Car,
  shopping: ShoppingBag,
  entertainment: Clapperboard,
  health: HeartPulse,
  subscriptions: Repeat,
  travel: Plane,
  salary: Banknote,
  freelance: Briefcase,
  other_income: Coins,
  transfer: ArrowLeftRight,
};
export const catColor = (c: string) => `var(--cat-${c})`;

export const ACCOUNT_ICON: Record<AccountType, LucideIcon> = {
  current: Landmark,
  savings: PiggyBank,
  wallet: Wallet,
  investment: LineChart,
};
export const ACCOUNT_COLOR: Record<AccountType, string> = {
  current: "var(--cyan)",
  savings: "var(--accent)",
  wallet: "var(--amber)",
  investment: "var(--violet)",
};

export const GOAL_ICON: Record<string, LucideIcon> = {
  home: Home,
  shield: Shield,
  plane: Plane,
  car: Car,
  trending: TrendingUp,
  piggy: PiggyBank,
};
export const GOAL_ICON_KEYS = Object.keys(GOAL_ICON);
export const HUE_VAR: Record<Goal["hue"], string> = {
  lime: "var(--accent)",
  mint: "var(--mint)",
  cyan: "var(--cyan)",
  violet: "var(--violet)",
  amber: "var(--amber)",
  coral: "var(--coral)",
};
