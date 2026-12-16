import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { AutoRefresh } from "@/components/documents/auto-refresh";
import { DocumentLibrary, type DocumentLibraryItem } from "@/components/documents/document-library";
import { NoCommunity, NoDocuments } from "@/components/documents/empty-states";
import { PlanUsage } from "@/components/documents/plan-usage";
import { isProcessingStatus } from "@/components/documents/types";
import { Dropzone, UploadButton, UploadQueue } from "@/components/documents/upload-controls";
import { DocumentUploadProvider } from "@/components/documents/upload-provider";
import { getAppContext } from "@/lib/app/context";
import { getEntitlements } from "@/lib/billing/entitlements";
import { parseDocumentType } from "@/lib/documents/doc-types";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Documents · HOA Bud" };

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function count(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
}

type RawDocumentRow = {
  id: string;
  name: string;
  status: string;
  chunk_count: number;
  error_message: string | null;
  created_at: string;
  size_bytes: number;
  metadata: Record<string, unknown> | null;
  doc_type?: string | null;
  effective_date?: string | null;
};

async function loadDocuments(communityId: string): Promise<DocumentLibraryItem[]> {
  // User-scoped client: RLS limits rows to communities the user belongs to.
  const supabase = await createSupabaseServerClient();
  const documentSelect: string =
    "id, name, status, chunk_count, error_message, created_at, size_bytes, metadata, doc_type, effective_date";
  const [{ data: documentRows }, { data: jobRows }] = await Promise.all([
    supabase
      .from("documents")
      .select(documentSelect)
      .eq("property_id", communityId)
      .neq("status", "uploading")
      .order("created_at", { ascending: false }),
    supabase
      .from("document_ingestion_jobs")
      .select("document_id, status, attempts, max_attempts, error_message, created_at")
      .eq("property_id", communityId)
      .order("created_at", { ascending: false })
      .limit(200)
  ]);

  const latestJob = new Map<
    string,
    { status: string; attempts: number; maxAttempts: number; errorMessage: string | null }
  >();
  for (const job of jobRows ?? []) {
    if (latestJob.has(job.document_id)) continue;
    latestJob.set(job.document_id, {
      status: job.status,
      attempts: job.attempts,
      maxAttempts: job.max_attempts,
      errorMessage: job.error_message
    });
  }

  return ((documentRows ?? []) as unknown as RawDocumentRow[]).map((row) => {
    const metadata = (row.metadata ?? {}) as Record<string, unknown>;
    const job = latestJob.get(row.id) ?? null;
    const totalPages = count(metadata.total_pages);
    return {
      id: row.id,
      name: row.name,
      status: row.status,
      sizeBytes: row.size_bytes,
      uploadedLabel: dateFormat.format(new Date(row.created_at)),
      chunkCount: row.chunk_count,
      totalPages: totalPages || null,
      ocrPages: count(metadata.ocr_pages),
      unreadablePages: count(metadata.unreadable_pages),
      error: row.error_message ?? job?.errorMessage ?? null,
      job: job ? { status: job.status, attempts: job.attempts, maxAttempts: job.maxAttempts } : null,
      docType: parseDocumentType(row.doc_type),
      effectiveDate: typeof row.effective_date === "string" ? row.effective_date : null
    };
  });
}

function Body({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[1060px] flex-col gap-5 px-3.5 py-5 pb-12 sm:gap-6 sm:px-7 sm:py-7">
        {children}
      </div>
    </div>
  );
}

export default async function DocumentsPage({
  searchParams
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const [{ preview }, { workspace, community, canManage }] = await Promise.all([searchParams, getAppContext()]);

  if (!community) {
    return (
      <>
        <PageHeader title="Documents" />
        <Body>
          <NoCommunity canManage={canManage} />
        </Body>
      </>
    );
  }

  const [documents, entitlements] = await Promise.all([
    loadDocuments(community.id),
    // Counts only; the workspace was resolved through the user's own memberships.
    getEntitlements(createSupabaseAdminClient(), workspace.id)
  ]);

  const atLimit = entitlements.readOnly || entitlements.usage.documents >= entitlements.limits.documents;
  const processing = documents.some((document) => isProcessingStatus(document.status));

  const intro = (
    <div>
      <h2 className="text-[32px] leading-none font-black tracking-[-0.035em] sm:text-[34px]">Library</h2>
      <p className="mt-1.5 max-w-[70ch] text-[15px] text-muted-foreground sm:text-base">
        {canManage
          ? `Governing documents for ${community.name}. Answers in chat come only from documents marked Ready.`
          : `Governing documents your workspace has indexed for ${community.name}.`}
      </p>
    </div>
  );

  const usage = (
    <PlanUsage
      planName={entitlements.planName}
      used={entitlements.usage.documents}
      limit={entitlements.limits.documents}
      workspaceName={workspace.name}
      readOnly={entitlements.readOnly}
      canManage={canManage}
    />
  );

  if (!canManage) {
    return (
      <>
        <PageHeader title="Documents" subtitle={community.name} />
        <AutoRefresh active={processing} />
        <Body>
          {intro}
          {usage}
          {documents.length ? (
            <DocumentLibrary documents={documents} canManage={false} initialPreviewId={preview} />
          ) : (
            <NoDocuments communityName={community.name} />
          )}
        </Body>
      </>
    );
  }

  const serverStatuses = Object.fromEntries(documents.map((document) => [document.id, document.status]));

  return (
    <DocumentUploadProvider
      key={community.id}
      propertyId={community.id}
      disabled={atLimit}
      serverStatuses={serverStatuses}
    >
      <PageHeader title="Documents" subtitle={community.name}>
        <UploadButton />
      </PageHeader>
      <AutoRefresh active={processing} />
      <Body>
        {intro}
        {usage}
        {documents.length ? (
          <>
            {atLimit ? null : <Dropzone />}
            <UploadQueue />
            <DocumentLibrary documents={documents} canManage initialPreviewId={preview} />
          </>
        ) : (
          <>
            {atLimit ? null : <Dropzone large />}
            <UploadQueue />
          </>
        )}
      </Body>
    </DocumentUploadProvider>
  );
}
