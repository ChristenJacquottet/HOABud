"use client";

import { useState, type ReactNode } from "react";
import { Loader2, Mail } from "lucide-react";
import { useAuthBud } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type SocialProviderId = "google" | "azure" | "apple" | "facebook";

type SocialProviderConfig = {
  id: SocialProviderId;
  label: string;
  scopes?: string;
  icon: ReactNode;
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.28a12 12 0 0 0 0 10.76l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.09C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="9.5" height="9.5" fill="#F25022" />
      <rect x="12.5" y="2" width="9.5" height="9.5" fill="#7FBA00" />
      <rect x="2" y="12.5" width="9.5" height="9.5" fill="#00A4EF" />
      <rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#FFB900" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0 fill-current" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        fill="#FFFFFF"
        d="M15.65 15.17 16.17 12h-3.04V9.94c0-.87.43-1.72 1.8-1.72h1.39V5.52s-1.26-.22-2.47-.22c-2.52 0-4.17 1.53-4.17 4.29V12H6.89v3.17h2.79v7.66c.56.09 1.13.14 1.72.14.59 0 1.17-.05 1.73-.14v-7.66h2.52Z"
      />
    </svg>
  );
}

const PROVIDERS: readonly SocialProviderConfig[] = [
  { id: "google", label: "Google", icon: <GoogleIcon /> },
  { id: "azure", label: "Microsoft", scopes: "email profile openid", icon: <MicrosoftIcon /> },
  { id: "apple", label: "Apple", icon: <AppleIcon /> },
  { id: "facebook", label: "Facebook", icon: <FacebookIcon /> }
];

/** Builds an absolute same-origin callback URL, defaulting generic sign-ins to /dashboard. */
export function buildAuthCallbackUrl(next: string) {
  const origin = window.location.origin;
  const target = next && next !== "/chat" ? next : "/dashboard";
  return `${origin}/auth/callback?next=${encodeURIComponent(target)}`;
}

async function isProviderEnabledInSupabase(provider: SocialProviderId): Promise<boolean | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !publishableKey) return false;

  try {
    const response = await fetch(`${url.replace(/\/+$/, "")}/auth/v1/settings`, {
      headers: { apikey: publishableKey },
      cache: "no-store"
    });
    if (!response.ok) return null;
    const settings = (await response.json()) as { external?: Record<string, boolean> };
    if (settings?.external && typeof settings.external[provider] === "boolean") {
      return settings.external[provider];
    }
    return null;
  } catch {
    return null;
  }
}

function friendlyOAuthError(providerLabel: string, message: string) {
  if (/not enabled|unsupported provider|not configured|environment/i.test(message)) {
    return `${providerLabel} sign-in isn't enabled in this environment yet. Use an email sign-in link or email and password below.`;
  }
  if (/rate limit|too many/i.test(message)) {
    return "Too many sign-in attempts. Wait a minute and try again.";
  }
  if (/network|fetch/i.test(message)) {
    return `We couldn't reach ${providerLabel}. Check your connection or use an email sign-in link below.`;
  }
  return `We couldn't start ${providerLabel} sign-in right now. Try an email sign-in link or email and password below.`;
}

type SocialAuthButtonsProps = {
  next: string;
  mode: "login" | "signup";
  magicLinkOpen: boolean;
  onToggleMagicLink: () => void;
};

/**
 * Frictionless sign-in grid for older HOA board members and property managers:
 * four clearly labeled Bold Buddy OAuth squares (Google, Microsoft, Apple, Facebook)
 * paired with one larger full-width passwordless email-link button.
 */
export function SocialAuthButtons({ next, mode, magicLinkOpen, onToggleMagicLink }: SocialAuthButtonsProps) {
  const authBud = useAuthBud();
  const [loadingProvider, setLoadingProvider] = useState<SocialProviderId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleProviderClick(provider: SocialProviderConfig) {
    setError(null);
    setLoadingProvider(provider.id);
    authBud?.setMood("thinking");

    try {
      const enabled = await isProviderEnabledInSupabase(provider.id);
      if (enabled === false) {
        setLoadingProvider(null);
        setError(
          `${provider.label} sign-in isn't configured in this environment yet. Use an email sign-in link or email and password below.`
        );
        authBud?.flashMood("oops", 1200);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: provider.id,
        options: {
          redirectTo: buildAuthCallbackUrl(next),
          ...(provider.scopes ? { scopes: provider.scopes } : {}),
          skipBrowserRedirect: true
        }
      });

      if (oauthError) {
        setLoadingProvider(null);
        setError(friendlyOAuthError(provider.label, oauthError.message));
        authBud?.flashMood("oops", 1200);
        return;
      }

      if (!data?.url) {
        setLoadingProvider(null);
        setError(
          `${provider.label} sign-in isn't configured in this environment yet. Use an email sign-in link or email and password below.`
        );
        authBud?.flashMood("oops", 1200);
        return;
      }

      window.location.assign(data.url);
    } catch (caught) {
      setLoadingProvider(null);
      const message = caught instanceof Error ? caught.message : "Provider not configured";
      setError(friendlyOAuthError(provider.label, message));
      authBud?.flashMood("oops", 1200);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? <FormAlert>{error}</FormAlert> : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Quick sign-in providers">
        {PROVIDERS.map((provider) => {
          const isLoading = loadingProvider === provider.id;
          return (
            <button
              key={provider.id}
              type="button"
              disabled={loadingProvider !== null}
              aria-busy={isLoading}
              aria-label={`Continue with ${provider.label}`}
              onClick={() => void handleProviderClick(provider)}
              className={cn(
                "flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-[3px] border-border bg-card px-2 py-3 text-card-foreground outline-none select-none bb-shadow-sm bb-press-sm",
                "focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring",
                "disabled:pointer-events-none disabled:translate-x-0 disabled:translate-y-0 disabled:opacity-45 disabled:shadow-none"
              )}
            >
              {isLoading ? (
                <Loader2 className="size-6 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                provider.icon
              )}
              <span className="text-[13px] leading-none font-extrabold tracking-[-0.01em]">
                {isLoading ? "Opening…" : provider.label}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={loadingProvider !== null}
        aria-expanded={magicLinkOpen}
        aria-pressed={magicLinkOpen}
        onClick={() => {
          setError(null);
          onToggleMagicLink();
        }}
        className={cn(
          "flex min-h-[60px] w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border-[3px] border-border px-4 py-2.5 text-center outline-none select-none bb-shadow bb-press",
          "bg-[var(--bb-blue)] text-[#152232]",
          "focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring",
          "disabled:pointer-events-none disabled:translate-x-0 disabled:translate-y-0 disabled:opacity-45 disabled:shadow-none"
        )}
      >
        <span className="flex items-center justify-center gap-2 text-base leading-tight font-extrabold">
          <Mail className="size-5 shrink-0" aria-hidden="true" />
          <span>{mode === "signup" ? "Continue with an email link" : "Email me a sign-in link"}</span>
        </span>
        <span className="text-[13px] leading-tight font-bold opacity-90">
          {magicLinkOpen ? "Enter your email below — no password needed" : "One click in your inbox — no password needed"}
        </span>
      </button>
    </div>
  );
}
