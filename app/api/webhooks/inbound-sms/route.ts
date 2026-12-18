import { after, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { generateAndSaveInquiryDraft } from "@/lib/inbox/draft";
import { asInboxClient } from "@/lib/inbox/types";
import {
  extractInboundToken,
  findPropertyByInboundToken,
  verifyInboundWebhookAuth
} from "@/lib/inbox/webhook-auth";
import { readBoundedBytes, readBoundedJson, type BoundedReadResult } from "@/lib/portal/helpers";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const INBOUND_RATE_LIMIT = { limit: 30, windowMs: 60_000 };
const WEBHOOK_MAX_BODY_BYTES = 262_144;

function pickString(record: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

async function parseSmsPayload(
  request: Request
): Promise<BoundedReadResult<Record<string, unknown>>> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const bytesResult = await readBoundedBytes(request, WEBHOOK_MAX_BODY_BYTES);
    if (!bytesResult.ok) return bytesResult;
    const params = new URLSearchParams(new TextDecoder().decode(bytesResult.data));
    const obj: Record<string, unknown> = {};
    for (const [key, value] of params.entries()) {
      obj[key] = value;
    }
    return { ok: true, data: obj };
  }

  if (contentType.includes("multipart/form-data")) {
    const bytesResult = await readBoundedBytes(request, WEBHOOK_MAX_BODY_BYTES);
    if (!bytesResult.ok) return bytesResult;
    const form = await new Response(Buffer.from(bytesResult.data), {
      headers: { "content-type": request.headers.get("content-type") ?? contentType }
    })
      .formData()
      .catch(() => null);
    if (!form) {
      return { ok: false, status: 400, error: "Invalid SMS webhook payload." };
    }
    const obj: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") obj[key] = value;
    }
    return { ok: true, data: obj };
  }

  const bodyResult = await readBoundedJson(request, WEBHOOK_MAX_BODY_BYTES);
  if (!bodyResult.ok) return bodyResult;
  const raw = bodyResult.data;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, status: 400, error: "Invalid SMS webhook payload." };
  }
  return { ok: true, data: raw as Record<string, unknown> };
}

/**
 * Inbound SMS webhook (STRICT HITL: NEVER auto-sends an SMS or email reply).
 * Supports JSON payloads and Twilio-style form-encoded payloads.
 * Secured by `Authorization: Bearer <HOABUD_INBOUND_WEBHOOK_SECRET>` (503 if unset, 401 if invalid).
 */
export async function POST(request: Request) {
  const auth = verifyInboundWebhookAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const payloadResult = await parseSmsPayload(request);
  if (!payloadResult.ok) {
    return NextResponse.json({ error: payloadResult.error }, { status: payloadResult.status });
  }
  const payload = payloadResult.data;

  const urlToken = new URL(request.url).searchParams.get("token");
  const token = extractInboundToken({
    explicitToken: payload.token ?? urlToken,
    recipients: [payload.to, payload.To, payload.recipient]
  });

  if (!token) {
    return NextResponse.json(
      { error: "Missing inbound token (provide `token` or `?token=<token>`)." },
      { status: 400 }
    );
  }

  const rateLimit = checkRateLimit({
    scope: "webhook_inbound_sms",
    key: token,
    ...INBOUND_RATE_LIMIT
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Inbound SMS rate limit exceeded." },
      { status: 429, headers: rateLimitHeaders(rateLimit) }
    );
  }

  const admin = createSupabaseAdminClient();
  const property = await findPropertyByInboundToken(admin, token);
  if (!property) {
    return NextResponse.json({ error: "Unknown inbound token." }, { status: 404 });
  }

  const senderContact = pickString(payload, ["from", "From", "phone", "sender_contact"])?.slice(0, 254) ?? null;
  const senderName = pickString(payload, ["senderName", "sender_name", "ProfileName", "name"])?.slice(0, 160) ?? null;
  const question = pickString(payload, ["question", "body", "Body", "message", "text"])?.slice(0, 4000) ?? "";

  if (!question) {
    return NextResponse.json({ error: "SMS message text is required." }, { status: 400 });
  }

  const inboxDb = asInboxClient(admin);
  const { data: inserted, error: insertError } = await inboxDb
    .from("resident_inquiries")
    .insert({
      org_id: property.org_id,
      property_id: property.id,
      channel: "sms",
      sender_name: senderName,
      sender_contact: senderContact,
      subject: null,
      question,
      status: "new"
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    console.error("[webhook/inbound-sms] insert failed", insertError);
    return NextResponse.json({ error: "Could not record inbound SMS." }, { status: 500 });
  }

  const shouldDraft = payload.generateDraft !== false && payload.generateDraft !== "false" && Boolean(env.OPENAI_API_KEY);

  if (shouldDraft) {
    // STRICT HITL: only prepares a draft in `resident_inquiries` for human review; NEVER sends SMS.
    after(async () => {
      const result = await generateAndSaveInquiryDraft({
        admin,
        orgId: property.org_id,
        propertyId: property.id,
        propertyName: property.name,
        inquiryId: inserted.id,
        question,
        subject: null,
        senderName,
        channel: "sms"
      });
      if (!result.ok) {
        console.warn("[webhook/inbound-sms] background draft skipped:", result.error);
      }
    });
  }

  return NextResponse.json(
    {
      ok: true,
      id: inserted.id,
      status: "new",
      draftScheduled: shouldDraft
    },
    { status: 202 }
  );
}
