import type { Currency } from "./types";

/** The demo is anchored to a fixed "today" so every figure is reproducible. */
export const DEMO_TODAY = "2026-10-31";
export const DEMO_MONTH = "2026-10";
export const DATA_START = "2025-05-01";

/** Clearly fictional demo exchange rate: 1 USD = 48.50 EGP. */
export const USD_EGP = 48.5;
export const CURRENCIES: Currency[] = ["EGP", "USD"];

/** Simulated transfer fee schedule (demo). */
export const TRANSFER_FEE_RATE = 0.0025;
export const TRANSFER_FEE_MIN = 5;
export const TRANSFER_FEE_MAX = 75;

export const STORAGE_DATA = "pulse.v1.data";
export const STORAGE_PREFS = "pulse.v1.prefs";
