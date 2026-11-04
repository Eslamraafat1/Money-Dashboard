/** ISO date helpers that avoid timezone drift (all math in UTC). */
const DAY = 86_400_000;

export const toDate = (iso: string): Date => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
export const toIso = (d: Date): string => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number): string => toIso(new Date(toDate(iso).getTime() + n * DAY));
export const diffDays = (a: string, b: string): number => Math.round((toDate(a).getTime() - toDate(b).getTime()) / DAY);
export const monthKey = (iso: string): string => iso.slice(0, 7);
export const monthStart = (key: string): string => `${key}-01`;
export const daysInMonth = (key: string): number => {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
export const monthEnd = (key: string): string => `${key}-${String(daysInMonth(key)).padStart(2, "0")}`;
export const addMonths = (key: string, n: number): string => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
export const monthsBetween = (from: string, to: string): string[] => {
  const out: string[] = [];
  let k = from;
  while (k <= to) {
    out.push(k);
    k = addMonths(k, 1);
  }
  return out;
};
export const weekday = (iso: string): number => toDate(iso).getUTCDay();
export const clampDay = (key: string, day: number): string =>
  `${key}-${String(Math.min(day, daysInMonth(key))).padStart(2, "0")}`;
