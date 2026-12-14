"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureUserProfile } from "@/lib/profiles";
import { safeRedirectPath, type AuthFormState } from "@/app/auth/safe-redirect";

function getFormValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function friendlySignInError(message: string) {
  if (/email not confirmed/i.test(message)) {
    return "Confirm your email address first. Check your inbox for the link we sent.";
  }
  if (/invalid login credentials/i.test(message)) {
    return "Incorrect email or password.";
  }
  if (/rate limit|too many/i.test(message)) {
    return "Too many attempts. Wait a minute and try again.";
  }
  return "We couldn't sign you in. Try again in a moment.";
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = getFormValue(formData, "email");
  // Passwords are used as typed (no trimming).
  const rawPassword = formData.get("password");
  const password = typeof rawPassword === "string" ? rawPassword : "";
  const next = safeRedirectPath(getFormValue(formData, "next"));

  if (!email || !password) {
    return { ok: false, error: "Enter your email and password.", values: { email } };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { ok: false, error: friendlySignInError(error.message), values: { email } };
  }

  if (data.user) {
    await ensureUserProfile(data.user);
  }

  redirect(next);
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}
