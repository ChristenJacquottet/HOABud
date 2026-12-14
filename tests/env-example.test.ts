import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const entries = new Map(
  readFileSync(".env.example", "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)] as const;
    })
);

test(".env.example documents the required keys", () => {
  for (const key of [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "OPENAI_API_KEY",
    "MISTRAL_API_KEY",
    "HOABUD_OCR_PROVIDER",
    "CRON_SECRET",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "STRIPE_PRICE_BOARD_MONTHLY",
    "STRIPE_PRICE_BOARD_ANNUAL",
    "STRIPE_PRICE_PORTFOLIO_MONTHLY",
    "STRIPE_PRICE_PORTFOLIO_ANNUAL",
    "STRIPE_PRICE_FIRM_MONTHLY",
    "STRIPE_PRICE_FIRM_ANNUAL",
    "HOABUD_TRIAL_DAYS"
  ]) {
    assert.ok(entries.has(key), `missing ${key}`);
  }
});

test(".env.example contains no secrets", () => {
  for (const [key, value] of entries) {
    if (/SECRET|TOKEN|SERVICE_ROLE|API_KEY|DATABASE_URL|PUBLISHABLE_KEY/.test(key)) {
      assert.equal(value, "", `${key} must be blank in .env.example`);
    }
  }
});
