"use server";

import { redirect } from "next/navigation";
import { authCallbackUrl } from "@/app/auth/app-url";
import { safeRedirectPath, type AuthFormState } from "@/app/auth/safe-redirect";
import { ensureUserProfile } from "@/lib/profiles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = text(formData, "email").toLowerCase();
  const fullName = text(formData, "fullName").slice(0, 120);
  const rawPassword = formData.get("password");
  const password = typeof rawPassword === "string" ? rawPassword : "";
  const next = safeRedirectPath(text(formData, "next"));

  const values = { email, fullName };

  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: "Enter a valid email address.", values };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`, values };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: authCallbackUrl(next),
      data: fullName ? { full_name: fullName } : undefined
    }
  });

  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      return { ok: false, error: "An account with this email already exists. Sign in instead.", values };
    }
    if (/password/i.test(error.message)) return { ok: false, error: error.message, values };
    if (/rate limit|too many/i.test(error.message)) {
      return { ok: false, error: "Too many attempts. Wait a minute and try again.", values };
    }
    return { ok: false, error: "We couldn't create your account. Try again in a moment.", values };
  }

  // With email confirmation disabled, sign-up returns a session immediately.
  if (data.session && data.user) {
    await ensureUserProfile(data.user);
    redirect(next);
  }

  return {
    ok: true,
    message: email
  };
}
