import { after, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { generateAndSaveInquiryDraft } from "@/lib/inbox/draft";
import { asInboxClient } from "@/lib/inbox/types";
import {
  extractInboundToken,
  findPropertyByInboundToken,
  htmlToPlainText,
  parseSenderHeader,
  verifyInboundWebhookAuth
} from "@/lib/inbox/webhook-auth";
import { readBoundedJson } from "@/lib/portal/helpers";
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

/**
 * Inbound email webhook (STRICT HITL: NEVER auto-sends a reply).
 * Secured by `Authorization: Bearer <HOABUD_INBOUND_WEBHOOK_SECRET>` (503 if unset, 401 if invalid).
 */
export async function POST(request: Request) {
  const auth = verifyInboundWebhookAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const bodyResult = await readBoundedJson(request, WEBHOOK_MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const rawBody = bodyResult.data;
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json({ error: "Expected a JSON object payload." }, { status: 400 });
  }

  const payload = rawBody as Record<string, unknown>;
  const dataObj =
    payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)
      ? (payload.data as Record<string, unknown>)
      : payload;

  const urlToken = new URL(request.url).searchParams.get("token");
  const token = extractInboundToken({
    explicitToken: dataObj.token ?? payload.token ?? urlToken,
    recipients: [
      dataObj.to,
      dataObj.recipients,
      dataObj.To,
      dataObj.ToFull,
      dataObj.recipient,
      payload.to,
      payload.recipients
    ]
  });

  if (!token) {
    return NextResponse.json(
      { error: "Missing inbound token (provide `token` or recipient `inbox+<token>@...`)." },
      { status: 400 }
    );
  }

  const rateLimit = checkRateLimit({
    scope: "webhook_inbound_email",
    key: token,
    ...INBOUND_RATE_LIMIT
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Inbound email rate limit exceeded." },
      { status: 429, headers: rateLimitHeaders(rateLimit) }
    );
  }

  const admin = createSupabaseAdminClient();
  const property = await findPropertyByInboundToken(admin, token);
  if (!property) {
    return NextResponse.json({ error: "Unknown inbound token." }, { status: 404 });
  }

  const rawFrom = pickString(dataObj, ["from", "From", "sender", "senderEmail", "sender_contact"]);
  const explicitName = pickString(dataObj, ["senderName", "sender_name", "FromName", "fromName"]);
  const { senderName, senderContact } = parseSenderHeader(rawFrom, explicitName);
  const subject = pickString(dataObj, ["subject", "Subject"])?.slice(0, 240) ?? null;

  const plainBody = pickString(dataObj, ["question", "text", "TextBody", "plain", "body"]);
  const htmlBody = !plainBody ? pickString(dataObj, ["html", "HtmlBody"]) : null;
  const question = (plainBody ?? (htmlBody ? htmlToPlainText(htmlBody) : "")).trim().slice(0, 4000);

  if (!question) {
    return NextResponse.json({ error: "Email body/question is required." }, { status: 400 });
  }

  const inboxDb = asInboxClient(admin);
  const { data: inserted, error: insertError } = await inboxDb
    .from("resident_inquiries")
    .insert({
      org_id: property.org_id,
      property_id: property.id,
      channel: "email",
      sender_name: senderName ? senderName.slice(0, 160) : null,
      sender_contact: senderContact ? senderContact.slice(0, 254) : null,
      subject,
      question,
      status: "new"
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    console.error("[webhook/inbound-email] insert failed", insertError);
    return NextResponse.json({ error: "Could not record inbound email." }, { status: 500 });
  }

  const requestedDraft = dataObj.generateDraft ?? payload.generateDraft;
  const shouldDraft = requestedDraft !== false && Boolean(env.OPENAI_API_KEY);

  if (shouldDraft) {
    // STRICT HITL: only prepares a draft in `resident_inquiries` for human review; NEVER sends email.
    after(async () => {
      const result = await generateAndSaveInquiryDraft({
        admin,
        orgId: property.org_id,
        propertyId: property.id,
        propertyName: property.name,
        inquiryId: inserted.id,
        question,
        subject,
        senderName,
        channel: "email"
      });
      if (!result.ok) {
        console.warn("[webhook/inbound-email] background draft skipped:", result.error);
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
