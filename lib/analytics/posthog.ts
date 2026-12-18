import { posthog } from "posthog-js";

export const ANALYTICS_CONSENT_STORAGE_KEY = "hoabud:analytics-consent";
export const ANALYTICS_CONSENT_EVENT = "hoabud:consent-change";
export const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

export type AnalyticsConsent = "granted" | "denied" | null;
export type AnalyticsStatus = "ssr" | "unavailable" | "dnt" | "granted" | "denied" | "unset";

export const DISALLOWED_ANALYTICS_KEYS = [
  "content",
  "text",
  "question",
  "answer",
  "quote",
  "email",
  "password"
] as const;

const DISALLOWED_ANALYTICS_TOKENS = new Set<string>(DISALLOWED_ANALYTICS_KEYS);

const SAFE_BOOLEAN_ANALYTICS_KEYS = new Set<string>(["has_quote", "larger_text"]);

const URL_PROPERTIES_TO_STRIP = [
  "$current_url",
  "$initial_current_url",
  "$session_entry_url",
  "$referrer"
] as const;

let posthogInitialized = false;

/** Returns configured public PostHog project key and host (empty key disables analytics). */
export function getPostHogConfig(): { key: string; host: string } {
  const key = (process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "").trim();
  const host = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "").trim() || DEFAULT_POSTHOG_HOST;
  return { key, host };
}

/** True when NEXT_PUBLIC_POSTHOG_KEY is configured. */
export function isAnalyticsConfigured(): boolean {
  return Boolean(getPostHogConfig().key);
}

/** True when the browser signals Do Not Track (`navigator.doNotTrack === "1"`). */
export function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  if (navigator.doNotTrack === "1") return true;
  if (typeof window !== "undefined") {
    const win = window as Window & { doNotTrack?: unknown };
    if (win.doNotTrack === "1") return true;
  }
  const nav = navigator as Navigator & { msDoNotTrack?: unknown };
  return nav.msDoNotTrack === "1";
}

/** Strips query parameters and hash fragments so invite or auth tokens never leave the browser. */
export function stripUrlQueryAndHash(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "/";
  const stripped = trimmed.split(/[?#]/, 1)[0] ?? "";
  return stripped || "/";
}

function isDisallowedAnalyticsKey(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  if (DISALLOWED_ANALYTICS_TOKENS.has(normalized)) return true;

  const tokens = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  return tokens.some((token) => DISALLOWED_ANALYTICS_TOKENS.has(token));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function sanitizeValue(value: unknown): unknown {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeValue(item))
      .filter((item) => item !== undefined);
  }
  if (isPlainObject(value)) {
    return sanitizeAnalyticsProperties(value);
  }
  return undefined;
}

/**
 * Removes disallowed content and PII keys (`content`, `text`, `question`,
 * `answer`, `quote`, `email`, `password`, including camelCase/snake_case
 * compounds and nested objects) before any analytics payload is dispatched.
 */
export function sanitizeAnalyticsProperties(
  properties?: Record<string, unknown> | null
): Record<string, unknown> {
  if (!properties || typeof properties !== "object") return {};

  const sanitized: Record<string, unknown> = {};
  for (const [key, rawValue] of Object.entries(properties)) {
    const isSafeBooleanFlag =
      SAFE_BOOLEAN_ANALYTICS_KEYS.has(key) && typeof rawValue === "boolean";
    if (!isSafeBooleanFlag && isDisallowedAnalyticsKey(key)) continue;
    const cleaned = sanitizeValue(rawValue);
    if (cleaned !== undefined) {
      sanitized[key] = cleaned;
    }
  }
  return sanitized;
}

/** Reads persisted consent (`"granted" | "denied" | null`) safely. */
export function getAnalyticsConsent(): AnalyticsConsent {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
    if (stored === "granted" || stored === "denied") return stored;
    return null;
  } catch {
    return null;
  }
}

function clearPostHogCookies(): void {
  if (typeof document === "undefined") return;
  try {
    const cookies = document.cookie ? document.cookie.split(";") : [];
    for (const raw of cookies) {
      const name = raw.split("=", 1)[0]?.trim();
      if (!name || !name.startsWith("ph_")) continue;
      document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    }
  } catch {
    // Ignore cookie clearing failures in restricted contexts.
  }
}

/**
 * Initializes `posthog-js` strictly after `NEXT_PUBLIC_POSTHOG_KEY` is present,
 * Do Not Track is off, and the user has explicitly granted consent.
 */
export function initPostHog(): boolean {
  if (typeof window === "undefined") return false;
  const { key, host } = getPostHogConfig();
  if (!key || isDoNotTrackEnabled()) return false;
  if (getAnalyticsConsent() !== "granted") return false;

  if (!posthogInitialized) {
    posthog.init(key, {
      api_host: host,
      persistence: "localStorage+cookie",
      cross_subdomain_cookie: false,
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      mask_all_text: true,
      mask_all_element_attributes: true,
      respect_dnt: true,
      disable_session_recording: true,
      disable_surveys: true,
      disable_capture_url_hashes: true,
      save_campaign_params: false,
      save_referrer: false,
      person_profiles: "never",
      property_denylist: [...DISALLOWED_ANALYTICS_KEYS],
      before_send: (event) => {
        const cleaned = sanitizeAnalyticsProperties(
          event.properties as Record<string, unknown> | undefined
        );
        for (const urlKey of URL_PROPERTIES_TO_STRIP) {
          const val = cleaned[urlKey];
          if (typeof val === "string") {
            cleaned[urlKey] = stripUrlQueryAndHash(val);
          }
        }
        return {
          ...event,
          properties: cleaned as typeof event.properties
        };
      }
    });
    posthogInitialized = true;
  }

  return true;
}

/** Enables capturing once consent is granted and DNT is off. */
export function optInAnalytics(): boolean {
  if (!initPostHog()) return false;
  try {
    if (!posthog.has_opted_in_capturing()) {
      posthog.opt_in_capturing({ captureEventName: false });
    }
    return true;
  } catch {
    return false;
  }
}

/** Disables capturing when consent is denied or withdrawn, without touching uninitialized clients. */
export function optOutAnalytics(): void {
  if (typeof window === "undefined") return;
  try {
    if (posthogInitialized && !posthog.has_opted_out_capturing()) {
      posthog.opt_out_capturing();
    }
  } catch {
    // Safe no-op if PostHog cannot update storage.
  }
  clearPostHogCookies();
}

/** Persists consent choice, updates PostHog capturing, and notifies subscribers via `hoabud:consent-change`. */
export function setAnalyticsConsent(consent: "granted" | "denied"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, consent);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }

  if (consent === "granted") {
    optInAnalytics();
  } else {
    optOutAnalytics();
  }

  window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_EVENT, { detail: consent }));
}

/** Subscribes to same-tab (`hoabud:consent-change`) and cross-tab (`storage`) consent updates. */
export function subscribeAnalyticsConsent(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleConsentEvent = () => listener();
  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key === null || event.key === ANALYTICS_CONSENT_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener(ANALYTICS_CONSENT_EVENT, handleConsentEvent);
  window.addEventListener("storage", handleStorageEvent);
  return () => {
    window.removeEventListener(ANALYTICS_CONSENT_EVENT, handleConsentEvent);
    window.removeEventListener("storage", handleStorageEvent);
  };
}

/** Primitive snapshot for `useSyncExternalStore` on the client. */
export function getAnalyticsStatusSnapshot(): AnalyticsStatus {
  if (typeof window === "undefined") return "ssr";
  if (!isAnalyticsConfigured()) return "unavailable";
  if (isDoNotTrackEnabled()) return "dnt";
  const consent = getAnalyticsConsent();
  if (consent === "granted") return "granted";
  if (consent === "denied") return "denied";
  return "unset";
}

export function getAnalyticsServerSnapshot(): AnalyticsStatus {
  return "ssr";
}

function canCaptureAnalytics(): boolean {
  if (typeof window === "undefined") return false;
  if (!isAnalyticsConfigured() || isDoNotTrackEnabled()) return false;
  if (getAnalyticsConsent() !== "granted") return false;
  return initPostHog();
}

/** Captures an anonymized custom event after stripping disallowed keys. No-op without config, DNT, or consent. */
export function trackEvent(eventName: string, properties?: Record<string, unknown>): void {
  if (!canCaptureAnalytics()) return;
  try {
    if (posthog.has_opted_out_capturing()) return;
    const safeProperties = sanitizeAnalyticsProperties(properties);
    posthog.capture(eventName, safeProperties as Record<string, string | number | boolean | null>);
  } catch {
    // Analytics must never interrupt user flows.
  }
}

/** Captures a pathname-only pageview (never including query strings or URL fragments). */
export function trackPageview(pathname: string): void {
  if (!canCaptureAnalytics()) return;
  const cleanPathname = stripUrlQueryAndHash(pathname);
  try {
    if (posthog.has_opted_out_capturing()) return;
    posthog.capture("$pageview", {
      $current_url: `${window.location.origin}${cleanPathname}`,
      pathname: cleanPathname
    });
  } catch {
    // Analytics must never interrupt navigation.
  }
}
