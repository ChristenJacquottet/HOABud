"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { signIn } from "@/app/login/actions";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ next, notice }: { next: string; notice?: string | null }) {
  const [state, action, pending] = useActionState(signIn, null);
  const authBud = useAuthBud();
  const error = state && !state.ok ? state.error : null;
  const values = state && !state.ok ? state.values : undefined;

  useEffect(() => {
    if (error) authBud?.flashMood("oops", 1200);
  }, [error, authBud]);

  return (
    <form action={action} className="flex flex-col gap-4.5">
      <input type="hidden" name="next" value={next} />
      {error ? <FormAlert>{error}</FormAlert> : notice ? <FormAlert variant="info">{notice}</FormAlert> : null}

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
          defaultValue={values?.email}
          aria-invalid={Boolean(error) || undefined}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          <Link
            href="/forgot-password"
            className="text-sm font-extrabold text-foreground underline decoration-2 underline-offset-3 hover:opacity-80"
          >
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(error) || undefined}
        />
      </div>

      <SubmitButton size="lg" className="mt-1 w-full" pending={pending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
