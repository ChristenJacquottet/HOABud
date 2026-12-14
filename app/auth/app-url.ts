import "server-only";
import { env } from "@/lib/env";

/** Absolute URL of the auth callback, used as the redirect target in auth emails. */
export function authCallbackUrl(next: string) {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  return `${base}/auth/callback?next=${encodeURIComponent(next)}`;
}
