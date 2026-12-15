"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { signIn } from "@/app/login/actions";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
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
    <div className="flex flex-col gap-5">
      {notice && !error ? <FormAlert variant="info">{notice}</FormAlert> : null}

      <SocialAuthButtons next={next} />

      <div className="my-0.5 flex items-center gap-3" role="separator">
        <span className="h-[2px] flex-1 bg-border/25" aria-hidden="true" />
        <span className="rounded-[6px] border-2 border-border/20 bg-secondary px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
          or use email &amp; password
        </span>
        <span className="h-[2px] flex-1 bg-border/25" aria-hidden="true" />
      </div>

      <form action={action} className="flex flex-col gap-3.5">
        <input type="hidden" name="next" value={next} />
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
            defaultValue={values?.email}
            aria-invalid={Boolean(error) || undefined}
            className="h-11"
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
            className="h-11"
          />
        </div>

        <SubmitButton size="lg" className="mt-1 min-h-12 w-full" pending={pending} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
    </div>
  );
}
