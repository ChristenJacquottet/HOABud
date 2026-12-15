"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { signIn } from "@/app/login/actions";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { MagicLinkForm } from "@/components/auth/magic-link-form";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ next, notice }: { next: string; notice?: string | null }) {
  const [state, action, pending] = useActionState(signIn, null);
  const [magicLinkOpen, setMagicLinkOpen] = useState(false);
  const authBud = useAuthBud();
  const error = state && !state.ok ? state.error : null;
  const values = state && !state.ok ? state.values : undefined;

  useEffect(() => {
    if (error) authBud?.flashMood("oops", 1200);
  }, [error, authBud]);

  return (
    <div className="flex flex-col gap-5">
      {notice && !error ? <FormAlert variant="info">{notice}</FormAlert> : null}

      <SocialAuthButtons
        next={next}
        mode="login"
        magicLinkOpen={magicLinkOpen}
        onToggleMagicLink={() => setMagicLinkOpen((open) => !open)}
      />

      {magicLinkOpen ? (
        <MagicLinkForm
          next={next}
          mode="login"
          defaultEmail={values?.email}
          onBackToPassword={() => setMagicLinkOpen(false)}
        />
      ) : (
        <>
          <div className="flex items-center gap-3" role="separator">
            <span className="h-[2px] flex-1 bg-border/30" aria-hidden="true" />
            <span className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
              or use email &amp; password
            </span>
            <span className="h-[2px] flex-1 bg-border/30" aria-hidden="true" />
          </div>

          <form action={action} className="flex flex-col gap-4.5">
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

            <SubmitButton size="lg" className="mt-1 min-h-13 w-full" pending={pending} pendingLabel="Signing in…">
              Sign in
            </SubmitButton>
          </form>
        </>
      )}
    </div>
  );
}
