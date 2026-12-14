"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/app/forgot-password/actions";
import { FormAlert } from "@/components/auth/form-alert";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      {state?.ok ? <FormAlert variant="success">{state.message}</FormAlert> : null}
      {state && !state.ok ? <FormAlert>{state.error}</FormAlert> : null}

      <div className="flex flex-col gap-2">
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

      <SubmitButton className="w-full" pending={pending} pendingLabel="Sending link…">
        {state?.ok ? "Send another link" : "Send reset link"}
      </SubmitButton>
    </form>
  );
}
