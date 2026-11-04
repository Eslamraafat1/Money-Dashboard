import {
  BarChart3,
  CreditCard,
  FileText,
  Landmark,
  LayoutDashboard,
  Receipt,
  Send,
  Settings,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  key: string;
  icon: LucideIcon;
  keywords: string;
}
export interface NavSection {
  key: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  { key: "nav.overview", items: [{ href: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard, keywords: "home overview main الرئيسية" }] },
  {
    key: "nav.money",
    items: [
      { href: "/transactions", key: "nav.transactions", icon: Receipt, keywords: "activity payments history المعاملات" },
      { href: "/accounts", key: "nav.accounts", icon: Landmark, keywords: "bank balance wallet الحسابات" },
      { href: "/cards", key: "nav.cards", icon: CreditCard, keywords: "virtual debit credit البطاقات" },
      { href: "/transfers", key: "nav.transfers", icon: Send, keywords: "send move recurring التحويلات" },
    ],
  },
  {
    key: "nav.planning",
    items: [
      { href: "/budgets", key: "nav.budgets", icon: Wallet, keywords: "spending limit الميزانيات" },
      { href: "/goals", key: "nav.goals", icon: Target, keywords: "savings target الأهداف" },
    ],
  },
  {
    key: "nav.insights",
    items: [
      { href: "/analytics", key: "nav.analytics", icon: BarChart3, keywords: "charts trends التحليلات" },
      { href: "/reports", key: "nav.reports", icon: FileText, keywords: "export csv pdf التقارير" },
    ],
  },
  { key: "nav.preferences", items: [{ href: "/settings", key: "nav.settings", icon: Settings, keywords: "profile theme language الإعدادات" }] },
];

export const ALL_NAV: NavItem[] = NAV.flatMap((s) => s.items);
