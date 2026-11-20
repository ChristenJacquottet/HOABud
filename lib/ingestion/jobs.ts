import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { runLlamaIndexIngestion } from "@/lib/ingestion/python-worker";

type SupabaseAdminClient = ReturnType<typeof createSupabaseAdminClient>;

export type IngestionJobResult = {
  ok: boolean;
  processed: boolean;
  jobId?: string;
  documentId?: string;
  chunkCount?: number;
  engine?: string;
  error?: string;
};

type ClaimedJob = {
  id: string;
  org_id: string;
  property_id: string;
  document_id: string;
  document_name: string;
  storage_path: string;
  attempts: number;
};

export async function createIngestionJob({
  admin,
  orgId,
  propertyId,
  documentId
}: {
  admin: SupabaseAdminClient;
  orgId: string;
  propertyId: string;
  documentId: string;
}) {
  return admin
    .from("document_ingestion_jobs")
    .insert({
      org_id: orgId,
      property_id: propertyId,
      document_id: documentId,
      status: "pending"
    })
    .select("id")
    .single();
}

export async function markJobRunning({
  admin,
  jobId,
  workerId
}: {
  admin: SupabaseAdminClient;
  jobId: string;
  workerId: string;
}) {
  return admin
    .from("document_ingestion_jobs")
    .update({
      status: "running",
      attempts: 1,
      locked_by: workerId,
      locked_at: new Date().toISOString(),
      started_at: new Date().toISOString(),
      error_message: null
    })
    .eq("id", jobId);
}

export async function markJobSucceeded({
  admin,
  jobId
}: {
  admin: SupabaseAdminClient;
  jobId: string;
}) {
  return admin
    .from("document_ingestion_jobs")
    .update({
      status: "succeeded",
      completed_at: new Date().toISOString(),
      locked_by: null,
      locked_at: null,
      error_message: null
    })
    .eq("id", jobId);
}

export async function markJobFailed({
  admin,
  jobId,
  message
}: {
  admin: SupabaseAdminClient;
  jobId: string;
  message: string;
}) {
  return admin
    .from("document_ingestion_jobs")
    .update({
      status: "failed",
      completed_at: new Date().toISOString(),
      locked_by: null,
      locked_at: null,
      error_message: message
    })
    .eq("id", jobId);
}

export async function runIngestionForUploadedBuffer({
  admin,
  jobId,
  fileName,
  fileBuffer,
  documentId,
  orgId,
  propertyId,
  storagePath,
  workerId,
  markRunning = true
}: {
  admin: SupabaseAdminClient;
  jobId: string;
  fileName: string;
  fileBuffer: Buffer;
  documentId: string;
  orgId: string;
  propertyId: string;
  storagePath: string;
  workerId: string;
  markRunning?: boolean;
}): Promise<IngestionJobResult> {
  if (markRunning) {
    await markJobRunning({ admin, jobId, workerId });
  }

  try {
    const result = await runLlamaIndexIngestion({
      fileName,
      fileBuffer,
      documentId,
      orgId,
      propertyId,
      storagePath
    });

    await markJobSucceeded({ admin, jobId });
    return {
      ok: true,
      processed: true,
      jobId,
      documentId,
      chunkCount: result.chunk_count ?? 0,
      engine: result.engine ?? "llamaindex-python"
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document indexing failed.";
    await markJobFailed({ admin, jobId, message });
    await admin
      .from("documents")
      .update({
        status: "error",
        error_message: message
      })
      .eq("id", documentId);

    return {
      ok: false,
      processed: true,
      jobId,
      documentId,
      error: message
    };
  }
}

export async function processNextIngestionJob(): Promise<IngestionJobResult> {
  const admin = createSupabaseAdminClient();
  const workerId = `next-api-${crypto.randomUUID()}`;
  const { data, error } = (await admin.rpc("claim_document_ingestion_job", {
    worker_id: workerId
  })) as { data: ClaimedJob[] | null; error: { message: string } | null };

  if (error) {
    throw new Error(error.message);
  }

  const job = data?.[0];
  if (!job) {
    return { ok: true, processed: false };
  }

  const { data: file, error: downloadError } = await admin.storage
    .from("hoa-documents")
    .download(job.storage_path);

  if (downloadError || !file) {
    const message = downloadError?.message ?? "Could not download source PDF.";
    await markJobFailed({ admin, jobId: job.id, message });
    await admin
      .from("documents")
      .update({
        status: "error",
        error_message: message
      })
      .eq("id", job.document_id);

    return {
      ok: false,
      processed: true,
      jobId: job.id,
      documentId: job.document_id,
      error: message
    };
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());
  return runIngestionForUploadedBuffer({
    admin,
    jobId: job.id,
    fileName: job.document_name,
    fileBuffer,
    documentId: job.document_id,
    orgId: job.org_id,
    propertyId: job.property_id,
    storagePath: job.storage_path,
    workerId,
    markRunning: false
  });
}
