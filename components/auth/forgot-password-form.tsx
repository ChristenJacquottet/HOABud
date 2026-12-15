"use client";

import { useActionState, useEffect } from "react";
import { requestPasswordReset } from "@/app/forgot-password/actions";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  const authBud = useAuthBud();
  const error = state && !state.ok ? state.error : null;

  useEffect(() => {
    if (state?.ok) authBud?.setMood("found");
    else if (error) authBud?.flashMood("oops", 1200);
  }, [state?.ok, error, authBud]);

  return (
    <form action={action} className="flex flex-col gap-4.5">
      {state?.ok ? <FormAlert variant="success">{state.message}</FormAlert> : null}
      {error ? <FormAlert>{error}</FormAlert> : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          autoFocus
          defaultValue={state && !state.ok ? state.values?.email : undefined}
        />
      </div>

      <SubmitButton size="lg" className="w-full" pending={pending} pendingLabel="Sending link…">
        {state?.ok ? "Send another link" : "Send reset link"}
      </SubmitButton>
    </form>
  );
}
