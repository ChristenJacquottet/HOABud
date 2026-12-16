"use client";

import { useActionState, useEffect } from "react";
import { updatePassword } from "@/app/reset-password/actions";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Label } from "@/components/ui/label";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, null);
  const authBud = useAuthBud();
  const error = state && !state.ok ? state.error : null;

  useEffect(() => {
    if (error) authBud?.flashMood("oops", 1200);
  }, [error, authBud]);

  return (
    <form action={action} className="flex flex-col gap-4.5">
      {error ? <FormAlert>{error}</FormAlert> : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">New password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          required
          autoFocus
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="text-sm text-muted-foreground">
          At least 8 characters.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" minLength={8} required />
      </div>

      <SubmitButton size="lg" className="mt-1 w-full" pending={pending} pendingLabel="Saving…">
        Update password
      </SubmitButton>
    </form>
  );
}
