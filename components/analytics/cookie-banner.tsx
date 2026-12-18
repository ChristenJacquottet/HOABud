"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getAnalyticsServerSnapshot,
  getAnalyticsStatusSnapshot,
  setAnalyticsConsent,
  subscribeAnalyticsConsent
} from "@/lib/analytics/posthog";
import { cn } from "@/lib/utils";

/**
 * Non-intrusive Bold Buddy cookie consent banner.
 * Shown only when `NEXT_PUBLIC_POSTHOG_KEY` is configured, Do Not Track is off,
 * and the visitor has not yet saved a choice.
 */
export function CookieBanner() {
  const status = useSyncExternalStore(
    subscribeAnalyticsConsent,
    getAnalyticsStatusSnapshot,
    getAnalyticsServerSnapshot
  );

  if (status !== "unset") return null;

  return (
    <aside
      aria-label="Cookie consent"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-[680px] rounded-lg border-[3px] border-border bg-secondary p-4 text-foreground bb-shadow sm:inset-x-6 sm:bottom-5 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-black tracking-[-0.01em]">
            <ShieldCheck className="size-4 shrink-0 text-[#4198CE]" aria-hidden="true" />
            Essential cookies &amp; optional analytics
          </p>
          <p className="text-[13px] leading-snug font-medium text-muted-foreground">
            We use essential cookies to keep you signed in. With your okay, we also log anonymous feature usage—never
            your HOA documents, questions, or email.{" "}
            <Link
              href="/privacy#cookies"
              className="font-extrabold text-foreground underline decoration-2 underline-offset-3"
            >
              Cookie policy
            </Link>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAnalyticsConsent("denied")}
          >
            Essential only
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => setAnalyticsConsent("granted")}
          >
            Accept analytics
          </Button>
        </div>
      </div>
    </aside>
  );
}

/**
 * Interactive preference control rendered in `/privacy#cookies` so visitors can
 * inspect or update their analytics cookie preference at any time.
 */
export function CookiePreferencesButton({ className }: { className?: string }) {
  const status = useSyncExternalStore(
    subscribeAnalyticsConsent,
    getAnalyticsStatusSnapshot,
    getAnalyticsServerSnapshot
  );

  if (status === "ssr") {
    return (
      <div
        className={cn(
          "rounded-lg border-[3px] border-border bg-secondary p-4 text-foreground bb-shadow-sm",
          className
        )}
      >
        <p className="!mt-0 text-sm font-black">Cookie preferences</p>
        <p className="!mt-1 text-sm font-medium text-muted-foreground">Loading your saved preference…</p>
      </div>
    );
  }

  if (status === "unavailable") {
    return (
      <div
        className={cn(
          "rounded-lg border-[3px] border-border bg-secondary p-4 text-foreground bb-shadow-sm",
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="!mt-0 text-sm font-black">Cookie preferences</p>
          <span className="inline-flex items-center rounded-[6px] border-2 border-border bg-card px-2.5 py-0.5 text-xs font-extrabold text-foreground">
            Essential cookies only
          </span>
        </div>
        <p className="!mt-1.5 text-sm font-medium text-muted-foreground">
          Optional product analytics are not enabled in this deployment, so no analytics cookies are set.
        </p>
      </div>
    );
  }

  if (status === "dnt") {
    return (
      <div
        className={cn(
          "rounded-lg border-[3px] border-border bg-secondary p-4 text-foreground bb-shadow-sm",
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="!mt-0 text-sm font-black">Cookie preferences</p>
          <span className="inline-flex items-center rounded-[6px] border-2 border-border bg-[var(--bb-blue)] px-2.5 py-0.5 text-xs font-extrabold text-[#152232]">
            Do Not Track enabled
          </span>
        </div>
        <p className="!mt-1.5 text-sm font-medium text-muted-foreground">
          Your browser is sending a Do Not Track signal, so HOA Bud keeps optional analytics off automatically.
        </p>
      </div>
    );
  }

  const analyticsGranted = status === "granted";
  const essentialOnly = status === "denied" || status === "unset";

  return (
    <div
      className={cn(
        "rounded-lg border-[3px] border-border bg-secondary p-4 text-foreground bb-shadow-sm sm:p-5",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="!mt-0 text-sm font-black">Cookie preferences</p>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-[6px] border-2 border-border px-2.5 py-0.5 text-xs font-extrabold text-[#152232]",
            analyticsGranted ? "bg-[var(--bb-green)]" : "bg-[var(--bb-yellow)]"
          )}
        >
          {analyticsGranted ? (
            <>
              <Check className="size-3.5" aria-hidden="true" />
              Analytics enabled
            </>
          ) : status === "denied" ? (
            "Essential cookies only"
          ) : (
            "Essential cookies only (not yet chosen)"
          )}
        </span>
      </div>

      <p className="!mt-1.5 text-sm font-medium text-muted-foreground">
        Change whether HOA Bud may use privacy-first PostHog analytics cookies. Your choice is saved in this browser and
        takes effect immediately.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant={essentialOnly ? "default" : "outline"}
          size="sm"
          aria-pressed={status === "denied"}
          onClick={() => setAnalyticsConsent("denied")}
          className={cn(status === "denied" && "bg-[var(--bb-yellow)] text-[#152232]")}
        >
          Essential only
        </Button>
        <Button
          type="button"
          variant={analyticsGranted ? "default" : "outline"}
          size="sm"
          aria-pressed={analyticsGranted}
          onClick={() => setAnalyticsConsent("granted")}
          className={cn(analyticsGranted && "bg-[var(--bb-green)] text-[#152232]")}
        >
          Accept analytics
        </Button>
      </div>
    </div>
  );
}
