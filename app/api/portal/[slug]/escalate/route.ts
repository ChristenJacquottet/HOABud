import { NextResponse } from "next/server";
import { hasSupabaseAdminConfig } from "@/lib/env";
import { isValidPortalSlug as isValidMoatPortalSlug, verifyPortalPasscodeAsync } from "@/lib/moat/portal";
import {
  extractClientIp,
  normalizePortalSlug,
  portalEscalateSchema,
  readBoundedJson,
  truncateQuestionSummary,
  type PortalPropertyRow
} from "@/lib/portal/helpers";
import { checkRateLimit, peekRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const PORTAL_ESCALATE_RATE_LIMIT = { limit: 5, windowMs: 60_000 };
const PORTAL_MAX_BODY_BYTES = 16_384;
const PASSCODE_FAIL_LOCKOUT = { scope: "portal:passcode-fail", limit: 10, windowMs: 15 * 60_000 };

type EscalateDbClient = {
  from: {
    (table: "resident_inquiries"): {
      insert: (row: {
        org_id: string;
        property_id: string;
        channel: "portal";
        status: "new";
        question: string;
        sender_name: string | null;
        sender_contact: string | null;
      }) => Promise<{ error: { message?: string } | null }>;
    };
    (table: "resident_portal_logs"): {
      insert: (row: {
        org_id: string;
        property_id: string;
        question_summary: string;
        answered: boolean;
        escalated: boolean;
        cited_documents: unknown[];
      }) => Promise<{ error: { message?: string } | null }>;
    };
  };
};

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const slug = normalizePortalSlug(rawSlug ?? "");
  if (!isValidMoatPortalSlug(slug)) {
    return NextResponse.json({ error: "Community portal not found." }, { status: 404 });
  }

  const ip = extractClientIp(request);
  const rateLimit = checkRateLimit({
    scope: "portal_escalate",
    key: `${ip}:${slug}`,
    ...PORTAL_ESCALATE_RATE_LIMIT
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: `Too many submissions right now. Please wait ${rateLimit.retryAfterSeconds}s and try again.` },
      { status: 429, headers: rateLimitHeaders(rateLimit) }
    );
  }

  const bodyResult = await readBoundedJson(request, PORTAL_MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = portalEscalateSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your message and try again." },
      { status: 400 }
    );
  }

  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json(
      { error: "Submissions are temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }

  const admin = createSupabaseAdminClient();
  const selectColumns: string =
    "id, org_id, status, resident_portal_enabled, resident_portal_slug, resident_portal_passcode_hash";
  const { data: propertyData, error: propertyError } = await admin
    .from("properties")
    .select(selectColumns)
    .eq("resident_portal_slug" as never, slug as never)
    .eq("resident_portal_enabled" as never, true as never)
    .neq("status", "archived")
    .maybeSingle();

  if (propertyError) {
    console.error("[portal/escalate] property lookup failed", propertyError);
    return NextResponse.json({ error: "Could not load this community portal." }, { status: 500 });
  }

  const property = propertyData as unknown as Pick<
    PortalPropertyRow,
    "id" | "org_id" | "status" | "resident_portal_enabled" | "resident_portal_slug" | "resident_portal_passcode_hash"
  > | null;

  if (!property || !property.resident_portal_enabled) {
    return NextResponse.json({ error: "Community portal not found." }, { status: 404 });
  }

  if (property.resident_portal_passcode_hash) {
    const lockout = peekRateLimit({ ...PASSCODE_FAIL_LOCKOUT, key: slug });
    if (!lockout.allowed) {
      return NextResponse.json(
        {
          error: `Too many incorrect passcode attempts. Please wait ${lockout.retryAfterSeconds}s and try again.`,
          code: "PASSCODE_LOCKED"
        },
        { status: 429, headers: rateLimitHeaders(lockout) }
      );
    }

    const candidate = parsed.data.passcode ?? "";
    const passcodeValid = await verifyPortalPasscodeAsync(
      candidate,
      property.resident_portal_passcode_hash
    );
    if (!passcodeValid) {
      const failure = checkRateLimit({ ...PASSCODE_FAIL_LOCKOUT, key: slug });
      if (!failure.allowed) {
        return NextResponse.json(
          {
            error: `Too many incorrect passcode attempts. Please wait ${failure.retryAfterSeconds}s and try again.`,
            code: "PASSCODE_LOCKED"
          },
          { status: 429, headers: rateLimitHeaders(failure) }
        );
      }
      return NextResponse.json(
        { error: "A valid community passcode is required.", code: "INVALID_PASSCODE" },
        { status: 401 }
      );
    }
  }

  const db = admin as unknown as EscalateDbClient;
  const senderName = parsed.data.senderName?.trim() || null;
  const senderContact = parsed.data.senderContact?.trim() || null;

  const { error: insertError } = await db.from("resident_inquiries").insert({
    org_id: property.org_id,
    property_id: property.id,
    channel: "portal",
    status: "new",
    question: parsed.data.question,
    sender_name: senderName,
    sender_contact: senderContact
  });

  if (insertError) {
    console.error("[portal/escalate] insert resident_inquiries failed", insertError);
    return NextResponse.json(
      { error: "Could not send your question right now. Please try again shortly." },
      { status: 500 }
    );
  }

  try {
    const { error: logError } = await db.from("resident_portal_logs").insert({
      org_id: property.org_id,
      property_id: property.id,
      question_summary: truncateQuestionSummary(parsed.data.question, 180),
      answered: false,
      escalated: true,
      cited_documents: []
    });
    if (logError) {
      console.error("[portal/escalate] failed to log escalation", logError.message);
    }
  } catch (error) {
    console.error("[portal/escalate] unexpected log error", error);
  }

  return NextResponse.json({ submitted: true }, { status: 201 });
}
