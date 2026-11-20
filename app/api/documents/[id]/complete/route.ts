import { after, NextResponse } from "next/server";
import { getAuthedContext, getOrgRole, isManagerRole } from "@/lib/auth/access";
import { getEntitlements } from "@/lib/billing/entitlements";
import { DOCUMENTS_BUCKET, MAX_DOCUMENT_BYTES } from "@/lib/documents/storage";
import { enqueueIngestionJob, processIngestionJob, processIngestionQueue } from "@/lib/ingestion/jobs";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
// Ingestion runs in `after()` within this function's time budget.
export const maxDuration = 300;

/**
 * Step 2 of an upload: the browser has written the PDF to Storage. Verify it,
 * queue indexing, and start processing after the response is sent. If this
 * invocation dies, the cron sweep reclaims the job (see /api/jobs/ingest).
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: document } = await context.supabase
    .from("documents")
    .select("id, org_id, property_id, name, storage_path, status")
    .eq("id", id)
    .maybeSingle();

  if (!document) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  if (!isManagerRole(await getOrgRole(context, document.org_id))) {
    return NextResponse.json({ error: "Only owners and admins can upload documents." }, { status: 403 });
  }
  if (document.status !== "uploading") {
    return NextResponse.json({ error: "This upload was already completed." }, { status: 409 });
  }

  const admin = createSupabaseAdminClient();
  const { data: object, error: objectError } = await admin.storage
    .from(DOCUMENTS_BUCKET)
    .info(document.storage_path);

  if (objectError || !object) {
    return NextResponse.json({ error: "The PDF has not finished uploading." }, { status: 409 });
  }

  const sizeBytes = Number(object.size ?? 0);
  if (sizeBytes > MAX_DOCUMENT_BYTES) {
    await admin.storage.from(DOCUMENTS_BUCKET).remove([document.storage_path]);
    await admin.from("documents").delete().eq("id", document.id);
    return NextResponse.json({ error: "PDF must be 20 MB or smaller." }, { status: 400 });
  }

  // Re-check the plan limit against completed documents (this one is still
  // "uploading", so it is not part of the count).
  const { count: completedCount } = await admin
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("org_id", document.org_id)
    .neq("status", "uploading");
  const { limits } = await getEntitlements(admin, document.org_id);
  if ((completedCount ?? 0) >= limits.maxDocuments) {
    await admin.storage.from(DOCUMENTS_BUCKET).remove([document.storage_path]);
    await admin.from("documents").delete().eq("id", document.id);
    return NextResponse.json(
      { error: `This workspace has reached its ${limits.maxDocuments}-document limit.` },
      { status: 402 }
    );
  }

  // Conditional update: only one concurrent /complete call can move it out of "uploading".
  const { data: transitioned, error: updateError } = await admin
    .from("documents")
    .update({ status: "processing", size_bytes: sizeBytes, error_message: null })
    .eq("id", document.id)
    .eq("status", "uploading")
    .select("id");
  if (updateError) {
    return NextResponse.json({ error: "Could not update the document." }, { status: 500 });
  }
  if (!transitioned?.length) {
    return NextResponse.json({ error: "This upload was already completed." }, { status: 409 });
  }

  const { data: job, error: jobError } = await enqueueIngestionJob(admin, {
    orgId: document.org_id,
    propertyId: document.property_id,
    documentId: document.id
  });

  if (jobError || !job) {
    await admin
      .from("documents")
      .update({ status: "error", error_message: "Could not queue indexing." })
      .eq("id", document.id);
    return NextResponse.json({ error: "Could not queue indexing." }, { status: 500 });
  }

  after(async () => {
    const result = await processIngestionJob(job.id);
    if (!result.ok) {
      console.error("[ingestion] job failed", result);
    }
    // Opportunistically drain due retries so they don't wait for the cron sweep.
    await processIngestionQueue(2);
  });

  return NextResponse.json(
    { documentId: document.id, jobId: job.id, status: "processing", message: `${document.name} is being indexed.` },
    { status: 202 }
  );
}
