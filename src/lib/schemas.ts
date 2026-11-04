import { z } from "zod";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./types";

const req = "err.required";
const amount = z
  .string()
  .trim()
  .min(1, req)
  .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, "err.amount")
  .refine((v) => Number(v) < 1_000_000_000, "err.amountMax");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "err.date");

export const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"]),
    description: z.string().trim().min(2, req).max(80, "err.tooLong"),
    amount,
    currency: z.enum(["EGP", "USD"]),
    category: z.string().min(1, req),
    accountId: z.string().min(1, req),
    date,
    notes: z.string().max(240, "err.tooLong").optional(),
  })
  .superRefine((v, ctx) => {
    const ok =
      v.type === "income"
        ? (INCOME_CATEGORIES as readonly string[]).includes(v.category)
        : (EXPENSE_CATEGORIES as readonly string[]).includes(v.category);
    if (!ok) ctx.addIssue({ code: "custom", path: ["category"], message: "err.category" });
  });

export const budgetSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES, { error: req }),
  limit: amount,
});

export const goalSchema = z.object({
  name: z.string().trim().min(2, req).max(40, "err.tooLong"),
  target: amount,
  targetDate: date,
  accountId: z.string().min(1, req),
  icon: z.string().min(1),
  hue: z.enum(["lime", "mint", "cyan", "violet", "amber", "coral"]),
});

export const contributionSchema = z.object({ amount, accountId: z.string().min(1, req) });

export const accountSchema = z.object({
  name: z.string().trim().min(2, req).max(40, "err.tooLong"),
  type: z.enum(["current", "savings", "wallet", "investment"]),
  institution: z.string().trim().min(2, req).max(40, "err.tooLong"),
  currency: z.enum(["EGP", "USD"]),
  balance: z
    .string()
    .trim()
    .min(1, req)
    .refine((v) => Number.isFinite(Number(v)) && Number(v) >= 0, "err.amount"),
});

export const recurringSchema = z.object({
  name: z.string().trim().min(2, req).max(40, "err.tooLong"),
  amount,
  currency: z.enum(["EGP", "USD"]),
  category: z.enum(EXPENSE_CATEGORIES, { error: req }),
  accountId: z.string().min(1, req),
  day: z
    .string()
    .refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 28, "err.day"),
});

export const cardLimitSchema = amount;
export const nicknameSchema = z.string().trim().min(2, req).max(24, "err.tooLong");

export const profileSchema = z.object({
  name: z.string().trim().min(2, req).max(50, "err.tooLong"),
  email: z.string().trim().email("err.email"),
  phone: z.string().trim().max(24, "err.tooLong"),
  city: z.string().trim().max(40, "err.tooLong"),
});
