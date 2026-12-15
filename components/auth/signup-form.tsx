"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { signUp } from "@/app/signup/actions";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { MagicLinkForm } from "@/components/auth/magic-link-form";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignupForm({ next, loginHref }: { next: string; loginHref: string }) {
  const [state, action, pending] = useActionState(signUp, null);
  const [magicLinkOpen, setMagicLinkOpen] = useState(false);
  const authBud = useAuthBud();
  const error = state && !state.ok ? state.error : null;

  useEffect(() => {
    if (state?.ok) authBud?.setMood("found");
    else if (error) authBud?.flashMood("oops", 1200);
  }, [state?.ok, error, authBud]);

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border-[3px] border-border bg-card p-6 text-center bb-shadow">
        <span className="flex size-12 items-center justify-center rounded-lg border-[3px] border-border bg-[var(--bb-green)] text-[#152232]">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1.5">
          <p className="text-xl font-black tracking-[-0.02em]">Check your email</p>
          <p className="text-[15px] text-muted-foreground" role="status">
            We sent a confirmation link to <span className="font-extrabold text-foreground">{state.message}</span>.
            Open it to finish setting up your account.
          </p>
        </div>
        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href={loginHref}>Back to sign in</Link>
        </Button>
      </div>
    );
  }

  const values = state && !state.ok ? state.values : undefined;

  return (
    <div className="flex flex-col gap-5">
      <SocialAuthButtons
        next={next}
        mode="signup"
        magicLinkOpen={magicLinkOpen}
        onToggleMagicLink={() => setMagicLinkOpen((open) => !open)}
      />

      {magicLinkOpen ? (
        <MagicLinkForm
          next={next}
          mode="signup"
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
              <Label htmlFor="fullName">
                Full name <span className="font-medium text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="fullName"
                name="fullName"
                autoComplete="name"
                placeholder="Jordan Rivera"
                maxLength={120}
                defaultValue={values?.fullName}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                required
                defaultValue={values?.email}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="new-password"
                minLength={8}
                required
                aria-describedby="password-hint"
              />
              <p id="password-hint" className="text-sm text-muted-foreground">
                At least 8 characters.
              </p>
            </div>

            <SubmitButton size="lg" className="mt-1 min-h-13 w-full" pending={pending} pendingLabel="Creating account…">
              Create account
            </SubmitButton>
          </form>
        </>
      )}

      <p className="text-sm text-muted-foreground">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="font-extrabold text-foreground underline decoration-2 underline-offset-3">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="font-extrabold text-foreground underline decoration-2 underline-offset-3">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
