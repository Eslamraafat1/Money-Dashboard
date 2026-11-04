import type {
  Account,
  AppData,
  AppNotification,
  Budget,
  Category,
  ExpenseCategory,
  Goal,
  Liability,
  RecurringPayment,
  Transaction,
  VirtualCard,
} from "./types";
import { DATA_START, DEMO_MONTH, DEMO_TODAY } from "./constants";
import { addMonths, clampDay, monthKey, monthsBetween } from "./dates";

/* ───────── deterministic PRNG so server & client agree ───────── */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface M {
  en: string;
  ar: string;
  d: string;
  dar: string;
}
const m = (en: string, ar: string, d: string, dar: string): M => ({ en, ar, d, dar });

const MERCHANTS: Partial<Record<ExpenseCategory, M[]>> = {
  food: [
    m("Carrefour Maadi", "كارفور المعادي", "Groceries", "مشتريات البقالة"),
    m("Spinneys", "سبينيس", "Weekly groceries", "بقالة الأسبوع"),
    m("Talabat", "طلبات", "Food delivery", "توصيل طعام"),
    m("Cilantro Café", "سيلانترو كافيه", "Coffee & brunch", "قهوة وبرانش"),
    m("Zooba", "زوبا", "Lunch", "غداء"),
    m("Abou El Sid", "أبو السيد", "Dinner out", "عشاء في الخارج"),
  ],
  transport: [
    m("Uber", "أوبر", "Ride", "رحلة"),
    m("Careem", "كريم", "Ride", "رحلة"),
    m("Total Energies", "توتال إنرجيز", "Fuel", "وقود"),
    m("Cairo Metro", "مترو القاهرة", "Metro top-up", "شحن بطاقة المترو"),
  ],
  shopping: [
    m("Noon", "نون", "Online order", "طلب أونلاين"),
    m("Zara City Stars", "زارا سيتي ستارز", "Clothing", "ملابس"),
    m("IKEA Cairo", "إيكيا القاهرة", "Home items", "مستلزمات منزلية"),
    m("Amazon.eg", "أمازون مصر", "Online order", "طلب أونلاين"),
  ],
  entertainment: [
    m("VOX Cinemas", "فوكس سينما", "Movie night", "سهرة سينما"),
    m("PlayStation Store", "متجر بلايستيشن", "Game purchase", "شراء لعبة"),
    m("Cairo Jazz Club", "كايرو جاز كلوب", "Live music", "موسيقى حية"),
  ],
  health: [
    m("El Ezaby Pharmacy", "صيدلية العزبي", "Pharmacy", "صيدلية"),
    m("Cleopatra Clinic", "عيادة كليوباترا", "Check-up", "كشف طبي"),
  ],
  utilities: [m("Cairo Electricity", "كهرباء القاهرة", "Electricity bill", "فاتورة الكهرباء")],
  travel: [
    m("EgyptAir", "مصر للطيران", "Flights", "تذاكر طيران"),
    m("Sunset Resort Dahab", "منتجع صن ست دهب", "Hotel stay", "إقامة فندقية"),
    m("Egyptian Railways", "السكة الحديد", "Train tickets", "تذاكر قطار"),
  ],
};

/* Recurring definitions double as the source of the monthly fixed payments */
const FIXED: Array<{
  id: string;
  en: string;
  ar: string;
  d: string;
  dar: string;
  amount: number;
  cat: ExpenseCategory;
  day: number;
  card?: string;
}> = [
  { id: "rec_rent", en: "Nile Residence Rent", ar: "إيجار نايل ريزيدنس", d: "Monthly rent", dar: "الإيجار الشهري", amount: 9500, cat: "housing", day: 3 },
  { id: "rec_net", en: "WE Home Internet", ar: "المصرية للاتصالات - إنترنت", d: "Home internet", dar: "إنترنت المنزل", amount: 450, cat: "utilities", day: 10 },
  { id: "rec_phone", en: "Vodafone Egypt", ar: "فودافون مصر", d: "Mobile plan", dar: "باقة المحمول", amount: 320, cat: "utilities", day: 12 },
  { id: "rec_netflix", en: "Netflix", ar: "نتفليكس", d: "Streaming subscription", dar: "اشتراك بث", amount: 299, cat: "subscriptions", day: 18, card: "card_silver" },
  { id: "rec_spotify", en: "Spotify", ar: "سبوتيفاي", d: "Music subscription", dar: "اشتراك موسيقى", amount: 129, cat: "subscriptions", day: 20, card: "card_silver" },
  { id: "rec_icloud", en: "iCloud+", ar: "آي كلاود+", d: "Cloud storage", dar: "مساحة تخزين سحابية", amount: 99, cat: "subscriptions", day: 22, card: "card_silver" },
  { id: "rec_shahid", en: "Shahid VIP", ar: "شاهد VIP", d: "Streaming subscription", dar: "اشتراك بث", amount: 190, cat: "subscriptions", day: 24, card: "card_silver" },
  { id: "rec_adobe", en: "Adobe Creative Cloud", ar: "أدوبي كرييتف كلاود", d: "Design suite", dar: "حزمة التصميم", amount: 403, cat: "subscriptions", day: 28, card: "card_silver" },
  { id: "rec_gym", en: "Gold's Gym Zamalek", ar: "جولدز جيم الزمالك", d: "Gym membership", dar: "اشتراك النادي", amount: 600, cat: "health", day: 25 },
];

/** Variable monthly budget baseline (October 2026 lands exactly on these). */
const VARIABLE: Array<{ cat: ExpenseCategory; total: number; n: number }> = [
  { cat: "utilities", total: 610, n: 1 },
  { cat: "food", total: 7400, n: 13 },
  { cat: "transport", total: 2900, n: 8 },
  { cat: "shopping", total: 3700, n: 3 },
  { cat: "entertainment", total: 1650, n: 4 },
  { cat: "health", total: 700, n: 2 },
  { cat: "travel", total: 2500, n: 2 },
];

function splitInt(total: number, n: number, rng: () => number): number[] {
  if (total <= 0) return [];
  const k = Math.min(n, Math.max(1, Math.floor(total / 20)));
  const w = Array.from({ length: k }, () => 0.5 + rng());
  const sum = w.reduce((a, b) => a + b, 0);
  const parts = w.map((x) => Math.max(1, Math.floor((total * x) / sum)));
  const diff = total - parts.reduce((a, b) => a + b, 0);
  parts[parts.length - 1] += diff;
  return parts;
}

export function buildAccounts(): Account[] {
  return [
    { id: "acc_current", name: "Pulse Current", ar: { name: "الحساب الجاري" }, type: "current", institution: "Nile Demo Bank", institutionAr: "بنك النيل التجريبي", currency: "EGP", balance: 78450, mask: "•••• 4821", iban: "DEMO EG00 0000 0000 4821", status: "active", opened: "2023-02-14" },
    { id: "acc_savings", name: "Pulse Savings", ar: { name: "حساب الادخار" }, type: "savings", institution: "Nile Demo Bank", institutionAr: "بنك النيل التجريبي", currency: "EGP", balance: 267990, mask: "•••• 7305", iban: "DEMO EG00 0000 0000 7305", status: "active", opened: "2023-02-14" },
    { id: "acc_wallet", name: "Cash Wallet", ar: { name: "المحفظة النقدية" }, type: "wallet", institution: "Pulse Wallet", institutionAr: "محفظة بالس", currency: "EGP", balance: 9750, mask: "•••• 0192", iban: "DEMO WL00 0000 0000 0192", status: "active", opened: "2024-01-09" },
    { id: "acc_invest", name: "Growth Portfolio", ar: { name: "محفظة النمو" }, type: "investment", institution: "Delta Demo Securities", institutionAr: "دلتا التجريبية للأوراق المالية", currency: "USD", balance: 2660, mask: "•••• 6618", iban: "DEMO US00 0000 0000 6618", status: "active", opened: "2024-06-20" },
  ];
}

function buildCards(): VirtualCard[] {
  const holder = "ALEX MORGAN";
  return [
    { id: "card_black", nickname: "Pulse Black", ar: { name: "بالس الأسود" }, style: "midnight", holder, number: "9402 5511 0873 2204", expiry: "09/29", cvv: "314", network: "PULSE·NET", limit: 40000, currency: "EGP", frozen: false, accountId: "acc_current" },
    { id: "card_violet", nickname: "Aurora", ar: { name: "أورورا" }, style: "violet", holder, number: "9402 6620 4417 9981", expiry: "03/28", cvv: "872", network: "PULSE·NET", limit: 15000, currency: "EGP", frozen: false, accountId: "acc_current" },
    { id: "card_silver", nickname: "Subscriptions", ar: { name: "الاشتراكات" }, style: "silver", holder, number: "9402 7733 1050 6612", expiry: "11/27", cvv: "506", network: "PULSE·NET", limit: 5000, currency: "EGP", frozen: false, accountId: "acc_current" },
    { id: "card_metal", nickname: "Titanium Travel", ar: { name: "تيتانيوم للسفر" }, style: "metal", holder, number: "9402 8841 2299 3350", expiry: "06/30", cvv: "129", network: "PULSE·NET", limit: 60000, currency: "EGP", frozen: true, accountId: "acc_current" },
  ];
}

const CARD_BY_CAT: Partial<Record<ExpenseCategory, string>> = {
  food: "card_black",
  transport: "card_black",
  shopping: "card_violet",
  entertainment: "card_violet",
  travel: "card_metal",
};

function buildTransactions(): Transaction[] {
  const rng = mulberry32(20261031);
  const months = monthsBetween(monthKey(DATA_START), DEMO_MONTH);
  const txs: Transaction[] = [];
  let seq = 0;
  const ref = () =>
    "PLS-" +
    Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(rng() * 32)]).join("");
  const push = (t: Omit<Transaction, "id" | "reference" | "status"> & { status?: Transaction["status"] }) => {
    seq += 1;
    txs.push({ status: "completed", ...t, id: `tx_${String(seq).padStart(4, "0")}`, reference: ref() });
  };

  months.forEach((mk, idx) => {
    const last = mk === DEMO_MONTH;
    // income
    push({ merchant: "Orbit Labs Payroll", description: "Monthly salary", ar: { merchant: "رواتب أوربت لابز", description: "الراتب الشهري" }, amount: 85000, currency: "EGP", date: `${mk}-01`, category: "salary", accountId: "acc_current", type: "income" });
    if (!last && idx % 3 === 1 && mk < addMonths(DEMO_MONTH, -1)) {
      push({ merchant: "Studio Nadir", description: "Freelance design project", ar: { merchant: "ستوديو نادر", description: "مشروع تصميم حر" }, amount: 6000 + Math.floor(rng() * 8) * 1000, currency: "EGP", date: clampDay(mk, 15), category: "freelance", accountId: "acc_current", type: "income" });
    }
    // monthly savings transfers (staged: the habit builds up over time)
    const toSavings = idx >= 5 ? 20000 : 0;
    const toInvest = idx >= 9 ? 12300 : 0;
    if (toSavings) push({ merchant: "Monthly savings", description: "Automatic transfer to savings", ar: { merchant: "ادخار شهري", description: "تحويل تلقائي إلى الادخار" }, amount: toSavings, currency: "EGP", date: `${mk}-02`, category: "transfer", accountId: "acc_current", toAccountId: "acc_savings", toAmount: toSavings, fee: 0, type: "transfer" });
    if (toInvest) push({ merchant: "Investment top-up", description: "Transfer to Growth Portfolio", ar: { merchant: "إيداع استثماري", description: "تحويل إلى محفظة النمو" }, amount: toInvest, currency: "EGP", date: `${mk}-02`, category: "transfer", accountId: "acc_current", toAccountId: "acc_invest", toAmount: 253.61, fee: 0, type: "transfer" });

    // fixed recurring
    FIXED.forEach((f) =>
      push({ merchant: f.en, description: f.d, ar: { merchant: f.ar, description: f.dar }, amount: f.amount, currency: "EGP", date: clampDay(mk, f.day), category: f.cat, accountId: "acc_current", type: "expense", cardId: f.card }),
    );

    // variable spending
    VARIABLE.forEach((v) => {
      let factor = 1;
      if (!last) {
        factor = v.cat === "travel" ? [0, 0, 0.4, 0.8, 1.6, 2.4][Math.floor(rng() * 6)] : 0.84 + rng() * 0.32;
      }
      const total = Math.round(v.total * factor);
      const parts = splitInt(total, v.n, rng);
      const list = MERCHANTS[v.cat] ?? [];
      parts.forEach((amt) => {
        const mer = list[Math.floor(rng() * list.length)];
        const day = 1 + Math.floor(rng() * (last ? 30 : 27));
        const wallet = v.cat === "transport" && rng() < 0.3;
        push({
          merchant: mer.en,
          description: mer.d,
          ar: { merchant: mer.ar, description: mer.dar },
          amount: amt,
          currency: "EGP",
          date: clampDay(mk, day),
          category: v.cat,
          accountId: wallet ? "acc_wallet" : "acc_current",
          type: "expense",
          cardId: wallet ? undefined : CARD_BY_CAT[v.cat],
        });
      });
    });
  });

  // external commitments (family support, loan repayments): keeps long-run net worth realistic
  months.forEach((mk, idx) => {
    const inc = txs.filter((x) => x.date.startsWith(mk) && x.type === "income").reduce((a, x) => a + x.amount, 0);
    const exp = txs.filter((x) => x.date.startsWith(mk) && x.type === "expense").reduce((a, x) => a + x.amount, 0);
    const saved = (idx >= 5 ? 20000 : 0) + (idx >= 9 ? 12300 : 0);
    const out = Math.round(inc - exp - Math.max(saved, 2000));
    if (out > 0)
      push({ merchant: "Family & debt payments", description: "Support and loan repayments", ar: { merchant: "دعم الأسرة وسداد القروض", description: "مساعدات وأقساط" }, amount: out, currency: "EGP", date: `${mk}-05`, category: "transfer", accountId: "acc_current", type: "transfer", fee: 0 });
  });

  // a declined payment that must never count towards totals
  push({ merchant: "Careem", description: "Ride (card declined)", ar: { merchant: "كريم", description: "رحلة (تم رفض البطاقة)" }, amount: 180, currency: "EGP", date: "2026-10-12", category: "transport", accountId: "acc_current", type: "expense", status: "failed", cardId: "card_black" });

  // newest two days stay pending, like a real ledger
  txs.forEach((t) => {
    if (t.date >= "2026-10-30" && t.type === "expense" && t.status === "completed") t.status = "pending";
  });

  return txs.sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
}

function buildGoals(): Goal[] {
  const c = (id: string, amount: number, date: string) => ({ id, amount, date, accountId: "acc_current" });
  return [
    { id: "goal_home", name: "New Apartment", ar: { name: "شقة جديدة" }, icon: "home", target: 600000, current: 180000, targetDate: "2028-06-30", accountId: "acc_savings", hue: "lime", createdAt: "2025-05-10", contributions: [c("gc_h1", 60000, "2026-03-02"), c("gc_h2", 60000, "2026-06-02"), c("gc_h3", 60000, "2026-09-02")] },
    { id: "goal_emergency", name: "Emergency Fund", ar: { name: "صندوق الطوارئ" }, icon: "shield", target: 150000, current: 90000, targetDate: "2027-03-31", accountId: "acc_savings", hue: "mint", createdAt: "2025-05-10", contributions: [c("gc_e1", 40000, "2026-01-02"), c("gc_e2", 30000, "2026-05-02"), c("gc_e3", 20000, "2026-10-02")] },
    { id: "goal_travel", name: "Summer Travel", ar: { name: "رحلة الصيف" }, icon: "plane", target: 40000, current: 18500, targetDate: "2027-06-15", accountId: "acc_savings", hue: "cyan", createdAt: "2026-02-01", contributions: [c("gc_t1", 10000, "2026-04-02"), c("gc_t2", 8500, "2026-08-02")] },
    { id: "goal_car", name: "New Car", ar: { name: "سيارة جديدة" }, icon: "car", target: 400000, current: 35000, targetDate: "2028-01-31", accountId: "acc_savings", hue: "violet", createdAt: "2026-03-15", contributions: [c("gc_c1", 20000, "2026-05-02"), c("gc_c2", 15000, "2026-09-02")] },
    { id: "goal_invest", name: "Investment Reserve", ar: { name: "احتياطي الاستثمار" }, icon: "trending", target: 100000, current: 45000, targetDate: "2027-12-31", accountId: "acc_invest", hue: "amber", createdAt: "2025-11-01", contributions: [c("gc_i1", 25000, "2026-02-02"), c("gc_i2", 20000, "2026-07-02")] },
  ];
}

function buildBudgets(): Budget[] {
  const limits: Record<ExpenseCategory, number> = {
    housing: 10000,
    utilities: 2000,
    food: 8000,
    transport: 4000,
    shopping: 3500,
    entertainment: 2500,
    health: 2000,
    subscriptions: 1200,
    travel: 3000,
  };
  return (Object.keys(limits) as ExpenseCategory[]).map((category) => ({ id: `bud_${category}`, category, limit: limits[category] }));
}

function buildRecurring(): RecurringPayment[] {
  return FIXED.map((f) => ({ id: f.id, name: f.en, ar: { name: f.ar }, amount: f.amount, currency: "EGP", category: f.cat, accountId: "acc_current", day: f.day, active: true }));
}

function buildLiabilities(): Liability[] {
  return [
    { id: "lia_card", name: "Pulse Black card balance", ar: { name: "رصيد بطاقة بالس الأسود" }, kind: "credit", balance: 12500, currency: "EGP" },
    { id: "lia_car", name: "Auto loan", ar: { name: "قرض السيارة" }, kind: "loan", balance: 30000, currency: "EGP" },
  ];
}

function buildNotifications(): AppNotification[] {
  return [
    { id: "n1", category: "bills", titleKey: "notif.rentDue.title", bodyKey: "notif.rentDue.body", params: { amount: 9500, date: "2026-11-03" }, date: "2026-10-31T09:00:00Z", read: false },
    { id: "n2", category: "budget", titleKey: "notif.budgetNear.title", bodyKey: "notif.budgetNear.body", params: { category: "food", pct: 93 }, date: "2026-10-30T17:40:00Z", read: false },
    { id: "n3", category: "alerts", titleKey: "notif.unusual.title", bodyKey: "notif.unusual.body", params: { merchant: "Noon", merchantAr: "نون", amount: 1850, x: 2.4 }, date: "2026-10-29T20:15:00Z", read: false },
    { id: "n4", category: "goals", titleKey: "notif.goal.title", bodyKey: "notif.goal.body", params: { name: "Emergency Fund", nameAr: "صندوق الطوارئ", pct: 60 }, date: "2026-10-02T10:20:00Z", read: true },
    { id: "n5", category: "income", titleKey: "notif.salary.title", bodyKey: "notif.salary.body", params: { amount: 85000, from: "Orbit Labs", fromAr: "أوربت لابز" }, date: "2026-10-01T08:12:00Z", read: true },
    { id: "n6", category: "bills", titleKey: "notif.sub.title", bodyKey: "notif.sub.body", params: { name: "Adobe Creative Cloud", nameAr: "أدوبي كرييتف كلاود", amount: 403, date: "2026-10-28" }, date: "2026-10-26T12:00:00Z", read: true },
    { id: "n7", category: "alerts", titleKey: "notif.signin.title", bodyKey: "notif.signin.body", params: {}, date: "2026-10-24T22:05:00Z", read: true },
  ];
}

export function buildSeed(): AppData {
  return {
    accounts: buildAccounts(),
    transactions: buildTransactions(),
    cards: buildCards(),
    budgets: buildBudgets(),
    goals: buildGoals(),
    notifications: buildNotifications(),
    recurring: buildRecurring(),
    liabilities: buildLiabilities(),
  };
}

export const DEFAULT_PROFILE = {
  name: "Alex Morgan",
  email: "alex.morgan@demo.pulse",
  phone: "+20 100 000 0000",
  city: "Cairo",
};

export type { Category };
export { DEMO_TODAY };
