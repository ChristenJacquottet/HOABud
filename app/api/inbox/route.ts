import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getPropertyAccess } from "@/lib/auth/access";
import { isTransactionalEmailConfigured } from "@/lib/email";
import { generateAndSaveInquiryDraft } from "@/lib/inbox/draft";
import { isExactInquiryStatus, loadPropertyInbox } from "@/lib/inbox/queries";
import { asInboxClient, rowToResidentInquiry } from "@/lib/inbox/types";
import { ensurePropertyInboundToken } from "@/lib/inbox/webhook-auth";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const DRAFT_RATE_LIMIT = { limit: 15, windowMs: 60_000 };

const uuidSchema = z.string().uuid();

const createInquirySchema = z.object({
  propertyId: z.string().uuid(),
  channel: z.enum(["email", "sms", "manual"]).default("manual"),
  senderName: z.string().trim().max(160).nullable().optional(),
  senderContact: z.string().trim().max(254).nullable().optional(),
  subject: z.string().trim().max(240).nullable().optional(),
  question: z.string().trim().min(1).max(4000),
  generateDraft: z.boolean().optional().default(false)
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsedPropertyId = uuidSchema.safeParse(searchParams.get("propertyId"));
  if (!parsedPropertyId.success) {
    return NextResponse.json({ error: "A valid propertyId is required." }, { status: 400 });
  }

  const rawStatus = searchParams.get("status")?.trim().toLowerCase() ?? null;
  if (rawStatus && rawStatus !== "all" && rawStatus !== "needs_review" && !isExactInquiryStatus(rawStatus)) {
    return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const access = await getPropertyAccess(context, parsedPropertyId.data);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  try {
    const admin = createSupabaseAdminClient();
    const [inboxData, inboundEmailToken] = await Promise.all([
      loadPropertyInbox({
        supabase: context.supabase,
        propertyId: access.property.id,
        statusFilter: rawStatus === "all" ? null : rawStatus
      }),
      ensurePropertyInboundToken(admin, access.property.id)
    ]);

    return NextResponse.json({
      ...inboxData,
      inboundEmailToken,
      emailConfigured: isTransactionalEmailConfigured()
    });
  } catch (error) {
    console.error("[inbox] GET failed", error);
    return NextResponse.json({ error: "Could not load homeowner inbox." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const parsed = createInquirySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid inquiry payload." },
      { status: 400 }
    );
  }

  const access = await getPropertyAccess(context, parsed.data.propertyId);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const { channel, senderName, senderContact, subject, question, generateDraft } = parsed.data;
  const inboxDb = asInboxClient(context.supabase);

  const { data: inserted, error: insertError } = await inboxDb
    .from("resident_inquiries")
    .insert({
      org_id: access.property.org_id,
      property_id: access.property.id,
      channel,
      sender_name: senderName || null,
      sender_contact: senderContact || null,
      subject: subject || null,
      question,
      status: "new"
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    console.error("[inbox] POST failed", insertError);
    return NextResponse.json({ error: "Could not log this homeowner question." }, { status: 500 });
  }

  let inquiry = rowToResidentInquiry(inserted);
  let draftGenerated = false;
  let draftError: string | null = null;
  let headers: Record<string, string> | undefined;

  if (generateDraft) {
    const rateLimit = checkRateLimit({
      scope: "inbox_draft",
      key: `${access.property.org_id}:${context.user.id}`,
      ...DRAFT_RATE_LIMIT
    });

    if (!rateLimit.allowed) {
      draftError = `Question saved, but too many drafts requested right now. Please wait ${rateLimit.retryAfterSeconds}s and try again.`;
      headers = rateLimitHeaders(rateLimit);
    } else {
      const admin = createSupabaseAdminClient();
      const draftResult = await generateAndSaveInquiryDraft({
        userSupabase: context.supabase,
        admin,
        orgId: access.property.org_id,
        propertyId: access.property.id,
        propertyName: access.property.name,
        inquiryId: inserted.id,
        question: inserted.question,
        subject: inserted.subject,
        senderName: inserted.sender_name,
        channel: inquiry.channel,
        reviewedBy: context.user.id
      });

      if (draftResult.ok) {
        inquiry = draftResult.inquiry;
        draftGenerated = true;
      } else {
        draftError = draftResult.error;
      }
    }
  }

  return NextResponse.json(
    { inquiry, draftGenerated, draftError },
    { status: 201, ...(headers ? { headers } : {}) }
  );
}
