import type { Lang } from "../types";
import { en } from "./en";
import { ar } from "./ar";

export type Dict = Record<string, string>;
export const dictionaries: Record<Lang, Dict> = { en, ar };

/**
 * Looks up `key` and interpolates `{param}` placeholders.
 * - `category` params are resolved to the localised category label.
 * - In Arabic, a `<name>Ar` param (seed content) wins over `<name>`.
 */
export function translate(dict: Dict, key: string, params?: Record<string, string | number>, lang: Lang = "en"): string {
  const raw = dict[key] ?? en[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => {
    let v = lang === "ar" && params[`${name}Ar`] !== undefined ? params[`${name}Ar`] : params[name];
    if (v === undefined) return `{${name}}`;
    if (name === "category" && typeof v === "string" && dict[`cat.${v}`]) v = dict[`cat.${v}`];
    return String(v);
  });
}
