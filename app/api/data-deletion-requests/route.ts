import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthedContext } from "@/lib/auth/access";
import { hasSupabaseAdminConfig } from "@/lib/env";
import { dataDeletionRequestSchema, formatDeletionReference } from "@/lib/legal/data-deletion";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_REQUESTS_PER_EMAIL_24H = 3;

/**
 * Public, actionable endpoint for submitting a data-deletion request when a
 * user cannot (or chooses not to) sign in to self-delete their account.
 * Records a verifiable row in `public.data_deletion_requests` and returns a
 * reference code for manual verification and processing.
 */
export async function POST(request: Request) {
  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json(
      { error: "Data deletion requests cannot be recorded in this environment yet." },
      { status: 503 }
    );
  }

  const parsed = dataDeletionRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check the form fields and try again." },
      { status: 400 }
    );
  }

  // Silently reject bot submissions that fill the hidden honeypot field.
  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data: recentRequests, error: recentError } = await admin
    .from("data_deletion_requests")
    .select("reference_code, created_at")
    .eq("email", parsed.data.email)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(MAX_REQUESTS_PER_EMAIL_24H);

  if (recentError) {
    console.error("[data-deletion-requests] rate check failed", recentError);
    return NextResponse.json(
      { error: "Could not record your request right now. Please try again shortly." },
      { status: 500 }
    );
  }

  if ((recentRequests?.length ?? 0) >= MAX_REQUESTS_PER_EMAIL_24H) {
    const latestRef = recentRequests?.[0]?.reference_code;
    return NextResponse.json(
      {
        error: latestRef
          ? `We already have recent deletion requests on file for this email (latest reference: ${latestRef}).`
          : "Too many deletion requests for this email in the last 24 hours. Please wait before submitting another."
      },
      { status: 429 }
    );
  }

  // Associate auth_user_id only if the caller is signed in with the matching email.
  let authUserId: string | null = null;
  const authed = await getAuthedContext().catch(() => null);
  if (authed?.user.email?.toLowerCase() === parsed.data.email) {
    authUserId = authed.user.id;
  }

  const referenceCode = formatDeletionReference(randomBytes(4).toString("hex"));

  const { data: inserted, error: insertError } = await admin
    .from("data_deletion_requests")
    .insert({
      reference_code: referenceCode,
      email: parsed.data.email,
      scope: parsed.data.scope,
      workspace_name: parsed.data.workspaceName,
      details: parsed.data.details,
      auth_user_id: authUserId,
      status: "received"
    })
    .select("reference_code, status, created_at")
    .single();

  if (insertError || !inserted) {
    console.error("[data-deletion-requests] insert failed", insertError);
    return NextResponse.json(
      { error: "Could not record your request right now. Please try again shortly." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      referenceCode: inserted.reference_code,
      status: inserted.status,
      submittedAt: inserted.created_at
    },
    { status: 201 }
  );
}
