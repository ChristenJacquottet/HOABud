import "server-only";
import { randomUUID } from "node:crypto";
import { embedTexts } from "@/lib/ai/embeddings";
import { checkCanOcr } from "@/lib/billing/entitlements";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";
import { env } from "@/lib/env";
import { chunkPages } from "@/lib/ingestion/chunking";
import { parsePdf } from "@/lib/ingestion/pdf";
import { createSupabaseAdminClient, type SupabaseAdminClient } from "@/lib/supabase/server";

const INSERT_BATCH_SIZE = 100;
const SIGNED_URL_TTL_SECONDS = 600;

export type IngestionJobResult = {
  processed: boolean;
  ok: boolean;
  jobId?: string;
  documentId?: string;
  chunkCount?: number;
  willRetry?: boolean;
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
  max_attempts: number;
};

/** Errors that will fail the same way on every attempt. */
class PermanentIngestionError extends Error {}

export async function enqueueIngestionJob(
  admin: SupabaseAdminClient,
  { orgId, propertyId, documentId }: { orgId: string; propertyId: string; documentId: string }
) {
  return admin
    .from("document_ingestion_jobs")
    .insert({ org_id: orgId, property_id: propertyId, document_id: documentId, status: "pending" })
    .select("id")
    .single();
}

async function claimJob(admin: SupabaseAdminClient, workerId: string, jobId?: string) {
  const { data, error } = await admin.rpc("claim_document_ingestion_job", {
    worker_id: workerId,
    target_job_id: jobId
  });

  if (error) throw new Error(`Could not claim ingestion job: ${error.message}`);
  return (data?.[0] as ClaimedJob | undefined) ?? null;
}

async function downloadSource(admin: SupabaseAdminClient, storagePath: string) {
  const storage = admin.storage.from(DOCUMENTS_BUCKET);
  const [{ data: file, error }, { data: signed }] = await Promise.all([
    storage.download(storagePath),
    storage.createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS)
  ]);

  if (error || !file) {
    throw new PermanentIngestionError(
      `Could not download the uploaded PDF: ${error?.message ?? "file missing"}`
    );
  }

  return {
    buffer: new Uint8Array(await file.arrayBuffer()),
    signedUrl: signed?.signedUrl
  };
}

async function writeChunks(admin: SupabaseAdminClient, job: ClaimedJob, buffer: Uint8Array, signedUrl?: string) {
  const parsed = await parsePdf({
    buffer,
    sourceUrl: signedUrl,
    beforeOcr: async (scannedPages) => {
      const ocrCheck = await checkCanOcr(admin, job.org_id, scannedPages, job.document_id);
      if (!ocrCheck.ok) {
        throw new PermanentIngestionError(ocrCheck.reason);
      }
    }
  });

  const chunks = chunkPages(parsed.pages, {
    chunkSize: env.HOABUD_CHUNK_SIZE,
    overlap: env.HOABUD_CHUNK_OVERLAP
  });

  if (!chunks.length) {
    throw new PermanentIngestionError(
      parsed.unreadablePages
        ? `No readable text: all ${parsed.unreadablePages} pages look scanned and OCR is not configured (set MISTRAL_API_KEY).`
        : "No readable text was found in this PDF."
    );
  }

  const embeddings = await embedTexts(chunks.map((chunk) => chunk.content));

  // The document is in `processing`, which retrieval ignores, so replacing
  // chunks non-atomically is safe; completion flips it to `ready`.
  const { error: deleteError } = await admin
    .from("document_chunks")
    .delete()
    .eq("document_id", job.document_id);
  if (deleteError) throw new Error(`Could not clear old chunks: ${deleteError.message}`);

  for (let start = 0; start < chunks.length; start += INSERT_BATCH_SIZE) {
    const rows = chunks.slice(start, start + INSERT_BATCH_SIZE).map((chunk, offset) => ({
      org_id: job.org_id,
      property_id: job.property_id,
      document_id: job.document_id,
      chunk_index: chunk.chunkIndex,
      content: chunk.content,
      page_start: chunk.pageStart,
      page_end: chunk.pageEnd,
      token_count: chunk.tokenEstimate,
      embedding: JSON.stringify(embeddings[start + offset]),
      metadata: { embedding_model: env.OPENAI_EMBEDDING_MODEL }
    }));

    const { error } = await admin.from("document_chunks").insert(rows);
    if (error) throw new Error(`Could not save chunks: ${error.message}`);
  }

  // Persist extracted text-layer bounding boxes for instant citation highlighting.
  if (parsed.pageLayouts.length) {
    const layoutRows = parsed.pageLayouts.map((layout) => ({
      document_id: job.document_id,
      page_number: layout.pageNumber,
      org_id: job.org_id,
      property_id: job.property_id,
      source: layout.source,
      lines: layout.lines as never
    }));
    const { error: layoutError } = await admin
      .from("document_pages")
      .upsert(layoutRows, { onConflict: "document_id,page_number" });
    if (layoutError) {
      console.error("[ingestion] could not save page layouts", layoutError);
    }
  }

  return {
    chunkCount: chunks.length,
    metadata: {
      ingestion_engine: "hoabud-ts",
      embedding_model: env.OPENAI_EMBEDDING_MODEL,
      chunk_size: env.HOABUD_CHUNK_SIZE,
      chunk_overlap: env.HOABUD_CHUNK_OVERLAP,
      total_pages: parsed.totalPages,
      text_layer_pages: parsed.textLayerPages,
      ocr_pages: parsed.ocrPages,
      unreadable_pages: parsed.unreadablePages
    }
  };
}

async function runClaimedJob(admin: SupabaseAdminClient, job: ClaimedJob): Promise<IngestionJobResult> {
  try {
    const { buffer, signedUrl } = await downloadSource(admin, job.storage_path);
    const { chunkCount, metadata } = await writeChunks(admin, job, buffer, signedUrl);

    const { error } = await admin.rpc("complete_document_ingestion_job", {
      target_job_id: job.id,
      final_chunk_count: chunkCount,
      document_metadata: metadata
    });
    if (error) throw new Error(`Could not mark document ready: ${error.message}`);

    return { processed: true, ok: true, jobId: job.id, documentId: job.document_id, chunkCount };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document indexing failed.";
    const { data: willRetry, error: failError } = await admin.rpc("fail_document_ingestion_job", {
      target_job_id: job.id,
      failure_message: message.slice(0, 1000),
      retryable: !(error instanceof PermanentIngestionError)
    });

    if (failError) {
      console.error("[ingestion] could not record failure", failError);
    }

    return {
      processed: true,
      ok: false,
      jobId: job.id,
      documentId: job.document_id,
      willRetry: Boolean(willRetry),
      error: message
    };
  }
}

/**
 * Claims and runs one job: a specific one (right after upload) or the next
 * runnable one in the queue (cron sweep, retries, crashed-worker recovery).
 */
export async function processIngestionJob(jobId?: string): Promise<IngestionJobResult> {
  const admin = createSupabaseAdminClient();
  const job = await claimJob(admin, `web-${randomUUID()}`, jobId);
  if (!job) return { processed: false, ok: true };
  return runClaimedJob(admin, job);
}

/** Uploads that never completed (browser closed, network error) are removed after this. */
const ABANDONED_UPLOAD_HOURS = 6;

/** Housekeeping for the sweeper: expire dead jobs and remove abandoned uploads. */
export async function sweepIngestionQueue() {
  const admin = createSupabaseAdminClient();
  const { data: expired, error } = await admin.rpc("expire_stale_ingestion_jobs", {});
  if (error) console.error("[ingestion] could not expire stale jobs", error);

  const cutoff = new Date(Date.now() - ABANDONED_UPLOAD_HOURS * 60 * 60 * 1000).toISOString();
  const { data: abandoned } = await admin
    .from("documents")
    .select("id, storage_path")
    .eq("status", "uploading")
    .lt("created_at", cutoff)
    .limit(100);

  if (abandoned?.length) {
    await admin.storage.from(DOCUMENTS_BUCKET).remove(abandoned.map((document) => document.storage_path));
    await admin.from("documents").delete().in("id", abandoned.map((document) => document.id));
  }

  return { expiredJobs: expired ?? 0, removedUploads: abandoned?.length ?? 0 };
}

export async function processIngestionQueue(limit: number) {
  const results: IngestionJobResult[] = [];
  for (let index = 0; index < limit; index += 1) {
    const result = await processIngestionJob();
    if (!result.processed) break;
    results.push(result);
  }
  return results;
}
