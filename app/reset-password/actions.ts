"use server";

import { redirect } from "next/navigation";
import { DEFAULT_AFTER_AUTH, type AuthFormState } from "@/app/auth/safe-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MIN_PASSWORD_LENGTH = 8;

export async function updatePassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const password = formData.get("password");
  const confirm = formData.get("confirmPassword");

  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` };
  }
  if (password !== confirm) return { ok: false, error: "The passwords don't match." };

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Your reset link has expired. Request a new one to continue." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (/different from the old|same_password/i.test(error.message)) {
      return { ok: false, error: "Choose a password you haven't used before." };
    }
    if (/password/i.test(error.message)) return { ok: false, error: error.message };
    return { ok: false, error: "We couldn't update your password. Try again in a moment." };
  }

  redirect(DEFAULT_AFTER_AUTH);
}
