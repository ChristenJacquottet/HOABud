"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getAuthedContext, getOrgRole, isManagerRole } from "@/lib/auth/access";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";
import { enqueueIngestionJob, processIngestionJob } from "@/lib/ingestion/jobs";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

type ManagedDocument = {
  id: string;
  org_id: string;
  property_id: string;
  storage_path: string;
  status: string;
};

const documentIdSchema = z.string().uuid();

/**
 * Loads a document the user can see (RLS) and checks they manage its workspace.
 * Only after this passes may the admin client touch the document.
 */
async function loadManagedDocument(
  documentId: string
): Promise<{ ok: true; document: ManagedDocument } | { ok: false; error: string }> {
  if (!documentIdSchema.safeParse(documentId).success) return { ok: false, error: "Document not found." };

  const context = await getAuthedContext();
  if (!context) return { ok: false, error: "Your session expired. Sign in again." };

  const { data: document } = await context.supabase
    .from("documents")
    .select("id, org_id, property_id, storage_path, status")
    .eq("id", documentId)
    .maybeSingle();
  if (!document) return { ok: false, error: "Document not found." };

  const role = await getOrgRole(context, document.org_id);
  if (!isManagerRole(role)) {
    return { ok: false, error: "Only workspace owners and admins can manage documents." };
  }

  return { ok: true, document };
}

export async function retryDocument(documentId: string): Promise<ActionResult> {
  const loaded = await loadManagedDocument(documentId);
  if (!loaded.ok) return loaded;
  const { document } = loaded;

  if (document.status === "uploading") return { ok: false, error: "This upload has not finished." };

  const admin = createSupabaseAdminClient();
  const { data: activeJob } = await admin
    .from("document_ingestion_jobs")
    .select("id")
    .eq("document_id", document.id)
    .in("status", ["pending", "running"])
    .maybeSingle();
  if (activeJob) return { ok: false, error: "This document is already queued for indexing." };

  await admin.from("documents").update({ status: "processing", error_message: null }).eq("id", document.id);

  const { data: job, error } = await enqueueIngestionJob(admin, {
    orgId: document.org_id,
    propertyId: document.property_id,
    documentId: document.id
  });

  if (error?.code === "23505") {
    revalidatePath("/documents");
    return { ok: false, error: "This document is already queued for indexing." };
  }
  if (error || !job) {
    await admin
      .from("documents")
      .update({ status: "error", error_message: "Could not queue indexing." })
      .eq("id", document.id);
    revalidatePath("/documents");
    return { ok: false, error: "Could not queue indexing." };
  }

  after(() => processIngestionJob(job.id));

  revalidatePath("/documents");
  return { ok: true, message: "Document queued for indexing." };
}

export async function deleteDocument(documentId: string): Promise<ActionResult> {
  const loaded = await loadManagedDocument(documentId);
  if (!loaded.ok) return loaded;
  const { document } = loaded;

  const admin = createSupabaseAdminClient();
  // Chunks and ingestion jobs cascade with the document row. Delete the row
  // first so a failure never leaves a document pointing at a missing file.
  const { error } = await admin.from("documents").delete().eq("id", document.id);
  if (error) return { ok: false, error: "Could not delete the document." };
  await admin.storage.from(DOCUMENTS_BUCKET).remove([document.storage_path]);

  revalidatePath("/documents");
  return { ok: true, message: "Document deleted." };
}
