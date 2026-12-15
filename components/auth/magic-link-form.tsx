"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { buildAuthCallbackUrl } from "@/components/auth/social-auth-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function friendlyMagicLinkError(message: string) {
  if (/rate limit|too many|security purposes|after \d+ seconds/i.test(message)) {
    return "Please wait a minute before requesting another sign-in link.";
  }
  if (/invalid.*email|unable to validate email/i.test(message)) {
    return "Enter a valid email address so we know where to send your link.";
  }
  if (/signups not allowed|not allowed/i.test(message)) {
    return "Email link sign-in isn't enabled for new accounts right now. Use email and password below.";
  }
  if (/not configured|environment/i.test(message)) {
    return "Email sign-in isn't configured in this environment yet.";
  }
  return "We couldn't send that sign-in link right now. Try again in a moment, or use email and password.";
}

type MagicLinkFormProps = {
  next: string;
  mode: "login" | "signup";
  defaultEmail?: string;
  onBackToPassword: () => void;
};

/** One-field passwordless email sign-in form built for zero-friction access. */
export function MagicLinkForm({ next, mode, defaultEmail = "", onBackToPassword }: MagicLinkFormProps) {
  const authBud = useAuthBud();
  const [email, setEmail] = useState(defaultEmail);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function sendLink(targetEmail: string) {
    const normalized = targetEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalized)) {
      setError("Enter a valid email address.");
      authBud?.flashMood("oops", 1200);
      return;
    }

    setError(null);
    setPending(true);
    authBud?.setMood("thinking");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: normalized,
        options: {
          emailRedirectTo: buildAuthCallbackUrl(next),
          shouldCreateUser: true
        }
      });

      if (otpError) {
        setError(friendlyMagicLinkError(otpError.message));
        authBud?.flashMood("oops", 1200);
        return;
      }

      setSentTo(normalized);
      authBud?.setMood("found");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Not configured";
      setError(friendlyMagicLinkError(message));
      authBud?.flashMood("oops", 1200);
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendLink(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border-[3px] border-border bg-card p-6 text-center bb-shadow">
        <span className="flex size-12 items-center justify-center rounded-lg border-[3px] border-border bg-[var(--bb-green)] text-[#152232]">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1.5">
          <p className="text-xl font-black tracking-[-0.02em]">Check your inbox</p>
          <p className="text-[15px] leading-relaxed text-muted-foreground" role="status">
            We sent a one-click sign-in link to{" "}
            <span className="font-extrabold text-foreground">{sentTo}</span>. Open that email and tap the button to
            continue — no password needed.
          </p>
          <p className="text-sm text-muted-foreground">Don&apos;t see it? Check your spam or junk folder.</p>
        </div>

        {error ? <FormAlert className="w-full text-left">{error}</FormAlert> : null}

        <div className="flex w-full flex-col gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="min-h-12 w-full"
            disabled={pending}
            aria-busy={pending}
            onClick={() => void sendLink(sentTo)}
          >
            {pending ? (
              <>
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Sending another link…
              </>
            ) : (
              "Send another link"
            )}
          </Button>
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setError(null);
              authBud?.setMood("idle");
              onBackToPassword();
            }}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 text-[15px] font-extrabold text-foreground underline decoration-2 underline-offset-3 hover:opacity-80"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Use email &amp; password instead
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-lg border-[3px] border-border bg-card p-5 bb-shadow"
    >
      <div className="flex flex-col gap-1">
        <p className="text-lg leading-tight font-black tracking-[-0.02em]">
          {mode === "signup" ? "Create your account with an email link" : "Sign in without a password"}
        </p>
        <p className="text-[15px] leading-snug text-muted-foreground">
          Enter your email and we&apos;ll send a one-click link straight to your inbox.
        </p>
      </div>

      {error ? <FormAlert>{error}</FormAlert> : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="magic-link-email">{mode === "signup" ? "Work or board email" : "Email address"}</Label>
        <Input
          id="magic-link-email"
          name="magicEmail"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(error) || undefined}
        />
      </div>

      <Button type="submit" size="lg" className="min-h-13 w-full" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Sending sign-in link…
          </>
        ) : (
          "Send my sign-in link"
        )}
      </Button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          authBud?.setMood("idle");
          onBackToPassword();
        }}
        className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 text-[15px] font-extrabold text-foreground underline decoration-2 underline-offset-3 hover:opacity-80"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Use email &amp; password instead
      </button>
    </form>
  );
}
