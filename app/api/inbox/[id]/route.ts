import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getPropertyAccess, isManagerRole } from "@/lib/auth/access";
import { isTransactionalEmailConfigured, sendInquiryReplyEmail } from "@/lib/email";
import { generateAndSaveInquiryDraft } from "@/lib/inbox/draft";
import {
  asInboxClient,
  extractEmailAddress,
  parseInboxCitations,
  rowToResidentInquiry
} from "@/lib/inbox/types";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const DRAFT_RATE_LIMIT = { limit: 15, windowMs: 60_000 };
const uuidSchema = z.string().uuid();

const generateDraftAction = z.object({
  action: z.literal("generate_draft")
});

const saveDraftAction = z.object({
  action: z.literal("save_draft"),
  aiDraftSubject: z.string().trim().max(240).nullable().optional(),
  aiDraftBody: z.string().trim().max(20000).nullable().optional()
});

const approveAndSendAction = z.object({
  action: z.literal("approve_and_send"),
  aiDraftSubject: z.string().trim().max(240).nullable().optional(),
  aiDraftBody: z.string().trim().max(20000).nullable().optional()
});

const dismissAction = z.object({
  action: z.literal("dismiss")
});

const patchSchema = z.discriminatedUnion("action", [
  generateDraftAction,
  saveDraftAction,
  approveAndSendAction,
  dismissAction
]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid inquiry id." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid inbox action payload." },
      { status: 400 }
    );
  }

  const inboxDb = asInboxClient(context.supabase);
  const { data: existing, error: lookupError } = await inboxDb
    .from("resident_inquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (lookupError) {
    console.error("[inbox/[id]] lookup failed", lookupError);
    return NextResponse.json({ error: "Could not load inquiry." }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  const access = await getPropertyAccess(context, existing.property_id);
  if (!access) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }
  if (!isManagerRole(access.role)) {
    return NextResponse.json(
      { error: "Only workspace owners and admins can manage resident inquiries." },
      { status: 403 }
    );
  }

  const body = parsed.data;

  if (body.action === "generate_draft") {
    if (existing.status === "sent") {
      return NextResponse.json(
        { error: "This inquiry has already been sent and cannot be redrafted." },
        { status: 409 }
      );
    }

    const rateLimit = checkRateLimit({
      scope: "inbox_draft",
      key: `${access.property.org_id}:${context.user.id}`,
      ...DRAFT_RATE_LIMIT
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: `Too many draft requests right now. Please wait ${rateLimit.retryAfterSeconds}s and try again.` },
        { status: 429, headers: rateLimitHeaders(rateLimit) }
      );
    }

    const admin = createSupabaseAdminClient();
    const result = await generateAndSaveInquiryDraft({
      userSupabase: context.supabase,
      admin,
      orgId: access.property.org_id,
      propertyId: access.property.id,
      propertyName: access.property.name,
      inquiryId: existing.id,
      question: existing.question,
      subject: existing.subject,
      senderName: existing.sender_name,
      channel: existing.channel,
      reviewedBy: context.user.id
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ inquiry: result.inquiry });
  }

  if (body.action === "save_draft") {
    if (existing.status === "sent") {
      return NextResponse.json(
        { error: "This inquiry has already been sent and cannot be edited." },
        { status: 409 }
      );
    }

    const nextSubject =
      body.aiDraftSubject !== undefined ? body.aiDraftSubject || null : existing.ai_draft_subject;
    const nextBody =
      body.aiDraftBody !== undefined ? body.aiDraftBody || null : existing.ai_draft_body;
    const nextStatus =
      existing.status === "new" && nextBody && nextBody.trim().length > 0
        ? "draft_ready"
        : existing.status;

    const { data: updated, error: updateError } = await inboxDb
      .from("resident_inquiries")
      .update({
        ai_draft_subject: nextSubject,
        ai_draft_body: nextBody,
        status: nextStatus,
        reviewed_by: context.user.id,
        updated_at: new Date().toISOString()
      })
      .eq("id", existing.id)
      .eq("property_id", access.property.id)
      .neq("status", "sent")
      .select("*")
      .maybeSingle();

    if (updateError) {
      console.error("[inbox/[id]] save_draft failed", updateError);
      return NextResponse.json({ error: "Could not save draft changes." }, { status: 500 });
    }
    if (!updated) {
      return NextResponse.json(
        { error: "This inquiry has already been sent and cannot be edited." },
        { status: 409 }
      );
    }

    return NextResponse.json({ inquiry: rowToResidentInquiry(updated) });
  }

  if (body.action === "dismiss") {
    if (existing.status === "sent") {
      return NextResponse.json(
        { error: "This inquiry has already been sent and cannot be dismissed." },
        { status: 409 }
      );
    }

    const { data: updated, error: updateError } = await inboxDb
      .from("resident_inquiries")
      .update({
        status: "dismissed",
        reviewed_by: context.user.id,
        updated_at: new Date().toISOString()
      })
      .eq("id", existing.id)
      .eq("property_id", access.property.id)
      .neq("status", "sent")
      .select("*")
      .maybeSingle();

    if (updateError) {
      console.error("[inbox/[id]] dismiss failed", updateError);
      return NextResponse.json({ error: "Could not dismiss inquiry." }, { status: 500 });
    }
    if (!updated) {
      return NextResponse.json(
        { error: "This inquiry has already been sent and cannot be dismissed." },
        { status: 409 }
      );
    }

    return NextResponse.json({ inquiry: rowToResidentInquiry(updated) });
  }

  // action === "approve_and_send"
  if (existing.status === "sent") {
    return NextResponse.json(
      { error: "This inquiry has already been approved and sent." },
      { status: 409 }
    );
  }
  if (existing.status === "approved") {
    return NextResponse.json(
      { error: "This inquiry is already being sent." },
      { status: 409 }
    );
  }

  const finalSubject =
    (body.aiDraftSubject !== undefined ? body.aiDraftSubject : existing.ai_draft_subject)?.trim() ||
    (existing.subject?.trim()
      ? `Re: ${existing.subject.trim().replace(/^re:\s*/i, "")}`
      : `Re: Your ${access.property.name} question`);
  const finalBody = (
    body.aiDraftBody !== undefined ? body.aiDraftBody : existing.ai_draft_body
  )?.trim();

  if (!finalBody) {
    return NextResponse.json(
      { error: "Write or generate a reply before approving and sending." },
      { status: 400 }
    );
  }

  const claimIso = new Date().toISOString();
  // Atomically claim status='approved' before calling Resend to prevent duplicate emails on concurrent clicks.
  const { data: claimed, error: claimError } = await inboxDb
    .from("resident_inquiries")
    .update({
      ai_draft_subject: finalSubject,
      ai_draft_body: finalBody,
      status: "approved",
      reviewed_by: context.user.id,
      updated_at: claimIso
    })
    .eq("id", existing.id)
    .eq("property_id", access.property.id)
    .not("status", "in", "(sent,approved)")
    .select("*")
    .maybeSingle();

  if (claimError) {
    console.error("[inbox/[id]] approve_and_send claim failed", claimError);
    return NextResponse.json({ error: "Could not approve and send this reply." }, { status: 500 });
  }
  if (!claimed) {
    return NextResponse.json(
      { error: "This inquiry is already being sent or has already been sent." },
      { status: 409 }
    );
  }

  const recipientEmail = extractEmailAddress(claimed.sender_contact);
  const emailConfigured = isTransactionalEmailConfigured();

  if (claimed.channel === "email" && recipientEmail && emailConfigured) {
    const sendResult = await sendInquiryReplyEmail({
      to: recipientEmail,
      communityName: access.property.name,
      subject: finalSubject,
      body: finalBody,
      citations: parseInboxCitations(claimed.ai_citations),
      replyTo: context.user.email ?? null
    });

    if (!sendResult.sent) {
      const { error: revertError } = await inboxDb
        .from("resident_inquiries")
        .update({
          status: "draft_ready",
          updated_at: new Date().toISOString()
        })
        .eq("id", claimed.id)
        .eq("property_id", access.property.id)
        .eq("status", "approved");

      if (revertError) {
        console.error("[inbox/[id]] failed to revert approved inquiry after email failure", revertError);
      }

      return NextResponse.json(
        { error: sendResult.reason, retryable: true },
        { status: 502 }
      );
    }

    const sentAtIso = new Date().toISOString();
    const { data: finalized, error: finalizeError } = await inboxDb
      .from("resident_inquiries")
      .update({
        status: "sent",
        sent_at: sentAtIso,
        updated_at: sentAtIso
      })
      .eq("id", claimed.id)
      .eq("property_id", access.property.id)
      .eq("status", "approved")
      .select("*")
      .maybeSingle();

    if (finalizeError || !finalized) {
      console.error("[inbox/[id]] email sent but failed to finalize status='sent'", finalizeError);
      return NextResponse.json({
        inquiry: rowToResidentInquiry({
          ...claimed,
          status: "sent",
          sent_at: sentAtIso,
          updated_at: sentAtIso
        }),
        emailSent: true,
        emailReason: null
      });
    }

    return NextResponse.json({
      inquiry: rowToResidentInquiry(finalized),
      emailSent: true,
      emailReason: null
    });
  }

  const emailReason =
    claimed.channel === "email"
      ? !recipientEmail
        ? "No valid email address is attached to this inquiry."
        : "Email is not configured on this server. Copy the reply to send manually."
      : `Marked as sent for ${claimed.channel.toUpperCase()}. Copy the reply to send in that channel.`;

  const sentAtIso = new Date().toISOString();
  const { data: finalized, error: finalizeError } = await inboxDb
    .from("resident_inquiries")
    .update({
      status: "sent",
      sent_at: sentAtIso,
      updated_at: sentAtIso
    })
    .eq("id", claimed.id)
    .eq("property_id", access.property.id)
    .eq("status", "approved")
    .select("*")
    .maybeSingle();

  if (finalizeError || !finalized) {
    console.error("[inbox/[id]] approve_and_send finalize failed", finalizeError);
    return NextResponse.json({ error: "Could not finalize this inquiry as sent." }, { status: 500 });
  }

  return NextResponse.json({
    inquiry: rowToResidentInquiry(finalized),
    emailSent: false,
    emailReason
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid inquiry id." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const inboxDb = asInboxClient(context.supabase);
  const { data: existing } = await inboxDb
    .from("resident_inquiries")
    .select("id, property_id")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  const access = await getPropertyAccess(context, existing.property_id);
  if (!access) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }
  if (!isManagerRole(access.role)) {
    return NextResponse.json(
      { error: "Only workspace owners and admins can delete resident inquiries." },
      { status: 403 }
    );
  }

  const { data: deleted, error: deleteError } = await inboxDb
    .from("resident_inquiries")
    .delete()
    .eq("id", existing.id)
    .eq("property_id", access.property.id)
    .select("id")
    .maybeSingle();

  if (deleteError) {
    console.error("[inbox/[id]] DELETE failed", deleteError);
    return NextResponse.json({ error: "Could not delete inquiry." }, { status: 500 });
  }
  if (!deleted) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id: deleted.id });
}
