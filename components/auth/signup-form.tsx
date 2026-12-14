"use client";

import { useActionState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { signUp } from "@/app/signup/actions";
import { FormAlert } from "@/components/auth/form-alert";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignupForm({ next, loginHref }: { next: string; loginHref: string }) {
  const [state, action, pending] = useActionState(signUp, null);

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border bg-card p-6 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MailCheck className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-base font-medium">Check your email</p>
          <p className="text-sm text-muted-foreground" role="status">
            We sent a confirmation link to <span className="font-medium text-foreground">{state.message}</span>.
            Open it to finish setting up your account.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href={loginHref}>Back to sign in</Link>
        </Button>
      </div>
    );
  }

  const error = state && !state.ok ? state.error : null;
  const values = state && !state.ok ? state.values : undefined;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {error ? <FormAlert>{error}</FormAlert> : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="fullName">
          Full name <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input id="fullName" name="fullName" autoComplete="name" placeholder="Jordan Rivera" maxLength={120} defaultValue={values?.fullName} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Work email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required defaultValue={values?.email} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="text-xs text-muted-foreground">
          At least 8 characters.
        </p>
      </div>

      <SubmitButton className="mt-1 w-full" pending={pending} pendingLabel="Creating account…">
        Create account
      </SubmitButton>
      <p className="text-center text-xs text-muted-foreground">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
