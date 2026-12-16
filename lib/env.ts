import "server-only";
import { z } from "zod";
import type { PriceCatalog } from "@/lib/billing/plans";

const optionalString = z.string().min(1).optional();
const positiveInt = (fallback: number) => z.coerce.number().int().positive().default(fallback);

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,

  OPENAI_API_KEY: optionalString,
  OPENAI_CHAT_MODEL: z.string().default("gpt-4.1-mini"),
  OPENAI_EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),

  // OCR for scanned PDFs (see lib/ingestion/ocr.ts). "auto" prefers Mistral,
  // then falls back to OpenAI vision; "none" indexes text-layer pages only.
  HOABUD_OCR_PROVIDER: z.enum(["auto", "mistral", "openai", "none"]).default("auto"),
  MISTRAL_API_KEY: optionalString,
  MISTRAL_OCR_MODEL: z.string().default("mistral-ocr-latest"),
  OPENAI_OCR_MODEL: z.string().default("gpt-4.1-mini"),

  HOABUD_JOB_SECRET: z.string().min(16).optional(),
  CRON_SECRET: z.string().min(16).optional(),
  HOABUD_CHUNK_SIZE: positiveInt(1400),
  HOABUD_CHUNK_OVERLAP: positiveInt(220),

  // Plan limits live in lib/billing/plans.ts; only the trial length is configurable.
  HOABUD_TRIAL_DAYS: positiveInt(14),

  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  STRIPE_SECRET_KEY: optionalString,
  STRIPE_WEBHOOK_SECRET: optionalString,
  STRIPE_PRICE_BOARD_MONTHLY: optionalString,
  STRIPE_PRICE_BOARD_ANNUAL: optionalString,
  STRIPE_PRICE_PORTFOLIO_MONTHLY: optionalString,
  STRIPE_PRICE_PORTFOLIO_ANNUAL: optionalString,
  STRIPE_PRICE_FIRM_MONTHLY: optionalString,
  STRIPE_PRICE_FIRM_ANNUAL: optionalString
});

const blankToUndefined = (value: string | undefined) => (value === "" ? undefined : value);

export const env = serverEnvSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: blankToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: blankToUndefined(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ),
  SUPABASE_SERVICE_ROLE_KEY: blankToUndefined(
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  ),
  OPENAI_API_KEY: blankToUndefined(process.env.OPENAI_API_KEY),
  OPENAI_CHAT_MODEL: blankToUndefined(process.env.OPENAI_CHAT_MODEL),
  OPENAI_EMBEDDING_MODEL: blankToUndefined(process.env.OPENAI_EMBEDDING_MODEL),
  HOABUD_OCR_PROVIDER: blankToUndefined(process.env.HOABUD_OCR_PROVIDER),
  MISTRAL_API_KEY: blankToUndefined(process.env.MISTRAL_API_KEY),
  OPENAI_OCR_MODEL: blankToUndefined(process.env.OPENAI_OCR_MODEL),
  MISTRAL_OCR_MODEL: blankToUndefined(process.env.MISTRAL_OCR_MODEL),
  HOABUD_JOB_SECRET: blankToUndefined(process.env.HOABUD_JOB_SECRET),
  CRON_SECRET: blankToUndefined(process.env.CRON_SECRET),
  HOABUD_CHUNK_SIZE: blankToUndefined(process.env.HOABUD_CHUNK_SIZE),
  HOABUD_CHUNK_OVERLAP: blankToUndefined(process.env.HOABUD_CHUNK_OVERLAP),
  HOABUD_TRIAL_DAYS: blankToUndefined(process.env.HOABUD_TRIAL_DAYS),
  NEXT_PUBLIC_APP_URL: blankToUndefined(process.env.NEXT_PUBLIC_APP_URL),
  STRIPE_SECRET_KEY: blankToUndefined(process.env.STRIPE_SECRET_KEY),
  STRIPE_WEBHOOK_SECRET: blankToUndefined(process.env.STRIPE_WEBHOOK_SECRET),
  STRIPE_PRICE_BOARD_MONTHLY: blankToUndefined(process.env.STRIPE_PRICE_BOARD_MONTHLY),
  STRIPE_PRICE_BOARD_ANNUAL: blankToUndefined(process.env.STRIPE_PRICE_BOARD_ANNUAL),
  STRIPE_PRICE_PORTFOLIO_MONTHLY: blankToUndefined(process.env.STRIPE_PRICE_PORTFOLIO_MONTHLY),
  STRIPE_PRICE_PORTFOLIO_ANNUAL: blankToUndefined(process.env.STRIPE_PRICE_PORTFOLIO_ANNUAL),
  STRIPE_PRICE_FIRM_MONTHLY: blankToUndefined(process.env.STRIPE_PRICE_FIRM_MONTHLY),
  STRIPE_PRICE_FIRM_ANNUAL: blankToUndefined(process.env.STRIPE_PRICE_FIRM_ANNUAL)
});

export function hasSupabaseConfig() {
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export function hasSupabaseAdminConfig() {
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Stripe price ids per self-serve plan and interval. */
export function stripePriceCatalog(): PriceCatalog {
  return {
    board: { month: env.STRIPE_PRICE_BOARD_MONTHLY, year: env.STRIPE_PRICE_BOARD_ANNUAL },
    portfolio: { month: env.STRIPE_PRICE_PORTFOLIO_MONTHLY, year: env.STRIPE_PRICE_PORTFOLIO_ANNUAL },
    firm: { month: env.STRIPE_PRICE_FIRM_MONTHLY, year: env.STRIPE_PRICE_FIRM_ANNUAL }
  };
}

/** Checkout needs the secret key and at least one configured price. */
export function hasStripeConfig() {
  const catalog = stripePriceCatalog();
  return Boolean(
    env.STRIPE_SECRET_KEY && Object.values(catalog).some((prices) => prices?.month || prices?.year)
  );
}

export function requireSupabaseConfig() {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Supabase public environment variables are not configured.");
  }

  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  };
}

export function requireServiceRoleKey() {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  }

  return env.SUPABASE_SERVICE_ROLE_KEY;
}

export function requireOpenAiKey() {
  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  return env.OPENAI_API_KEY;
}

/** Secrets accepted by the background ingestion route (Vercel Cron sends CRON_SECRET). */
export function jobSecrets() {
  return [env.HOABUD_JOB_SECRET, env.CRON_SECRET].filter((value): value is string => Boolean(value));
}
