"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  getAnalyticsServerSnapshot,
  getAnalyticsStatusSnapshot,
  optInAnalytics,
  optOutAnalytics,
  stripUrlQueryAndHash,
  subscribeAnalyticsConsent,
  trackPageview
} from "@/lib/analytics/posthog";

/**
 * Privacy-first PostHog provider for Next.js App Router.
 * Initializes PostHog only when `NEXT_PUBLIC_POSTHOG_KEY` is configured,
 * browser Do Not Track is off, and the user granted consent. Tracks pathnames
 * only (never query tokens) and responds immediately to opt-in / opt-out events.
 */
export function PostHogProvider({ children }: { children?: ReactNode }) {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);
  const status = useSyncExternalStore(
    subscribeAnalyticsConsent,
    getAnalyticsStatusSnapshot,
    getAnalyticsServerSnapshot
  );

  useEffect(() => {
    if (status === "ssr" || status === "unavailable") return;

    if (status !== "granted") {
      if (status === "denied" || status === "dnt") {
        optOutAnalytics();
      }
      lastTrackedPathRef.current = null;
      return;
    }

    const ready = optInAnalytics();
    if (!ready || !pathname) return;

    const cleanPath = stripUrlQueryAndHash(pathname);
    if (lastTrackedPathRef.current !== cleanPath) {
      lastTrackedPathRef.current = cleanPath;
      trackPageview(cleanPath);
    }
  }, [status, pathname]);

  return <>{children ?? null}</>;
}
