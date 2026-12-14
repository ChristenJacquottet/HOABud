import { type NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeRedirectPath } from "@/app/auth/safe-redirect";
import { ensureUserProfile } from "@/lib/profiles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email"
];

function isOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (OTP_TYPES as readonly string[]).includes(value);
}

function redirectTo(request: NextRequest, path: string) {
  const url = request.nextUrl.clone();
  const queryStart = path.indexOf("?");
  url.pathname = queryStart === -1 ? path : path.slice(0, queryStart);
  url.search = queryStart === -1 ? "" : path.slice(queryStart);
  url.hash = "";
  return NextResponse.redirect(url);
}

/**
 * Lands links from auth emails (sign-up confirmation, password recovery, magic
 * link, email change). Supports both the PKCE `code` flow and `token_hash` +
 * `type` links, then sends the user to a same-origin `next` path.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const fallback = type === "recovery" ? "/reset-password" : "/chat";
  const next = safeRedirectPath(params.get("next"), fallback);

  const supabase = await createSupabaseServerClient();
  let verified = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
  } else if (tokenHash && isOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    verified = !error;
  }

  if (!verified) {
    if (next === "/reset-password") return redirectTo(request, "/reset-password");
    const loginNext = next === "/chat" ? "" : `&next=${encodeURIComponent(next)}`;
    return redirectTo(request, `/login?error=link_invalid${loginNext}`);
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (user) await ensureUserProfile(user);

  return redirectTo(request, next);
}
