"use server";

import { authCallbackUrl } from "@/app/auth/app-url";
import type { AuthFormState } from "@/app/auth/safe-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const NEUTRAL_MESSAGE =
  "If an account exists for that address, we sent a link to reset your password. It expires in an hour.";

export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const value = formData.get("email");
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address.", values: { email } };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authCallbackUrl("/reset-password")
  });

  // Never reveal whether the address has an account; only surface throttling.
  if (error && /rate limit|too many|security purposes/i.test(error.message)) {
    return { ok: false, error: "Too many requests. Wait a minute and try again.", values: { email } };
  }

  return { ok: true, message: NEUTRAL_MESSAGE };
}
