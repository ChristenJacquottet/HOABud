import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { SupabaseAdminClient } from "@/lib/supabase/server";
import { asInboxClient } from "@/lib/inbox/types";

const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{8,128}$/;

function safeEqual(a: string, b: string) {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

/**
 * Verifies inbound email/SMS webhooks against `HOABUD_INBOUND_WEBHOOK_SECRET`
 * using constant-time comparison. Fails closed with 503 when unset or 401 when invalid.
 */
export function verifyInboundWebhookAuth(
  request: Request
): { ok: true } | { ok: false; status: 401 | 503; error: string } {
  const secret = process.env.HOABUD_INBOUND_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: "HOABUD_INBOUND_WEBHOOK_SECRET is not configured."
    };
  }

  const header = request.headers.get("authorization") ?? "";
  if (!safeEqual(header, `Bearer ${secret}`)) {
    return {
      ok: false,
      status: 401,
      error: "Unauthorized webhook request."
    };
  }

  return { ok: true };
}

/** Lowercase hex token so SMTP/SMS lowercasing cannot invalidate lookups. */
export function generateInboundEmailToken(): string {
  return randomBytes(16).toString("hex");
}

function sanitizeToken(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  return TOKEN_PATTERN.test(trimmed) ? trimmed : null;
}

function extractTokenFromAddress(address: string): string | null {
  const match = address.match(/inbox\+([a-zA-Z0-9_-]{8,128})@/i);
  return sanitizeToken(match?.[1]);
}

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) {
    return value.flatMap((entry) => {
      if (typeof entry === "string") return [entry];
      if (entry && typeof entry === "object") {
        const record = entry as Record<string, unknown>;
        return [record.email, record.Email, record.address]
          .filter((item): item is string => typeof item === "string");
      }
      return [];
    });
  }
  return [];
}

/**
 * Extracts a property's `inbound_email_token` from an explicit `token` field
 * or a plus-addressed recipient such as `inbox+<token>@inbound.hoabud.com`.
 */
export function extractInboundToken({
  explicitToken,
  recipients
}: {
  explicitToken?: unknown;
  recipients?: unknown[];
}): string | null {
  if (typeof explicitToken === "string") {
    const clean = sanitizeToken(explicitToken);
    if (clean) return clean;
  }

  for (const field of recipients ?? []) {
    for (const address of collectStrings(field)) {
      const fromAddress = extractTokenFromAddress(address);
      if (fromAddress) return fromAddress;
    }
  }

  return null;
}

/**
 * Ensures the target property has a persistent `inbound_email_token`.
 * Call ONLY after verifying the caller has access to `propertyId`.
 */
export async function ensurePropertyInboundToken(
  admin: SupabaseAdminClient,
  propertyId: string
): Promise<string | null> {
  const inboxDb = asInboxClient(admin);
  const { data: existing, error: readError } = await inboxDb
    .from("properties")
    .select("inbound_email_token")
    .eq("id", propertyId)
    .maybeSingle();

  if (readError) {
    console.error("[inbox] failed to read property inbound token", readError);
    return null;
  }
  if (existing?.inbound_email_token) {
    return existing.inbound_email_token;
  }

  const candidate = generateInboundEmailToken();
  const { data: updated, error: updateError } = await inboxDb
    .from("properties")
    .update({ inbound_email_token: candidate })
    .eq("id", propertyId)
    .is("inbound_email_token", null)
    .select("inbound_email_token")
    .maybeSingle();

  if (updated?.inbound_email_token) {
    return updated.inbound_email_token;
  }

  if (updateError) {
    console.error("[inbox] failed to set property inbound token", updateError);
    return null;
  }

  // Another concurrent request may have populated the token between read and update.
  const { data: refetched } = await inboxDb
    .from("properties")
    .select("inbound_email_token")
    .eq("id", propertyId)
    .maybeSingle();

  return refetched?.inbound_email_token ?? null;
}

/** Looks up a property strictly by its unique `inbound_email_token` for webhooks. */
export async function findPropertyByInboundToken(
  admin: SupabaseAdminClient,
  token: string
): Promise<{ id: string; org_id: string; name: string } | null> {
  const clean = sanitizeToken(token);
  if (!clean) return null;

  const inboxDb = asInboxClient(admin);
  const { data, error } = await inboxDb
    .from("properties")
    .select("id, org_id, name, inbound_email_token")
    .eq("inbound_email_token", clean)
    .neq("status", "archived")
    .maybeSingle();

  if (error || !data) {
    if (error) console.error("[inbox] webhook token lookup failed", error);
    return null;
  }

  return { id: data.id, org_id: data.org_id, name: data.name };
}

/** Splits a sender string like `"Jordan Patel <jordan@example.com>"` into name + contact. */
export function parseSenderHeader(
  rawFrom: string | null | undefined,
  explicitName?: string | null
): { senderName: string | null; senderContact: string | null } {
  const fallbackName = explicitName?.trim() || null;
  if (!rawFrom) {
    return { senderName: fallbackName, senderContact: null };
  }
  const trimmed = rawFrom.trim();
  if (!trimmed) {
    return { senderName: fallbackName, senderContact: null };
  }

  const angleMatch = trimmed.match(/^(.*)<([^<>]+)>$/);
  if (angleMatch) {
    const parsedName = angleMatch[1].trim().replace(/^["']|["']$/g, "").trim() || null;
    const contact = angleMatch[2].trim() || null;
    return {
      senderName: fallbackName ?? parsedName,
      senderContact: contact
    };
  }

  return {
    senderName: fallbackName,
    senderContact: trimmed
  };
}

/** Strips HTML tags cleanly when an inbound email webhook provides only HTML content. */
export function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
