/** Where signed-in users land when no (safe) `next` path is given. */
export const DEFAULT_AFTER_AUTH = "/chat";

/**
 * Accepts only same-origin, path-absolute redirects ("/chat", "/invite/…").
 * Rejects protocol-relative ("//evil.com") and backslash ("/\evil.com") forms.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = DEFAULT_AFTER_AUTH) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }

  return value;
}

/** Form state returned by the auth server actions (rendered inline, not via query strings). */
export type AuthFormState =
  | { ok: true; message?: string }
  | { ok: false; error: string; /** Echoed back so the form keeps what was typed. */ values?: Record<string, string> }
  | null;

/** Short codes the auth callback can pass to /login; mapped to fixed copy there. */
export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  link_invalid:
    "That link is invalid or has expired. If you already confirmed your email, sign in to continue.",
  session_expired: "Your session expired. Sign in again to continue."
};
