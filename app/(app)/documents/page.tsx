import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { AutoRefresh } from "@/components/documents/auto-refresh";
import { DocumentLibrary } from "@/components/documents/document-library";
import { NoCommunity, NoDocuments } from "@/components/documents/empty-states";
import { PlanUsage } from "@/components/documents/plan-usage";
import { isProcessingStatus, type LibraryDocument } from "@/components/documents/types";
import { Dropzone, UploadButton, UploadQueue } from "@/components/documents/upload-controls";
import { DocumentUploadProvider } from "@/components/documents/upload-provider";
import { getAppContext } from "@/lib/app/context";
import { getEntitlements, planLimits } from "@/lib/billing/entitlements";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Documents · HOA Bud" };

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function count(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
}

async function loadDocuments(communityId: string): Promise<LibraryDocument[]> {
  // User-scoped client: RLS limits rows to communities the user belongs to.
  const supabase = await createSupabaseServerClient();
  const [{ data: documentRows }, { data: jobRows }] = await Promise.all([
    supabase
      .from("documents")
      .select("id, name, status, chunk_count, error_message, created_at, size_bytes, metadata")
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

  return (documentRows ?? []).map((row) => {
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
      job: job ? { status: job.status, attempts: job.attempts, maxAttempts: job.maxAttempts } : null
    };
  });
}

function Body({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">{children}</div>
    </div>
  );
}

export default async function DocumentsPage() {
  const { workspace, community, canManage } = await getAppContext();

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

  const atLimit = entitlements.usage.documents >= entitlements.limits.maxDocuments;
  const processing = documents.some((document) => isProcessingStatus(document.status));

  const title = (
    <>
      Documents <span className="font-normal text-muted-foreground">· {community.name}</span>
    </>
  );

  const intro = (
    <div>
      <h2 className="text-base font-medium">Library</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {canManage
          ? `Governing documents for ${community.name}. Answers in chat come only from documents marked Ready.`
          : `Governing documents your workspace has indexed for ${community.name}.`}
      </p>
    </div>
  );

  const usage = (
    <PlanUsage
      planName={entitlements.plan === "paid" ? "Starter" : "Free"}
      used={entitlements.usage.documents}
      limit={entitlements.limits.maxDocuments}
      workspaceName={workspace.name}
      isFreePlan={entitlements.plan === "free"}
      upgradeLimit={planLimits("paid").maxDocuments}
      canManage={canManage}
    />
  );

  if (!canManage) {
    return (
      <>
        <PageHeader title={title} />
        <AutoRefresh active={processing} />
        <Body>
          {intro}
          {usage}
          {documents.length ? (
            <DocumentLibrary documents={documents} canManage={false} />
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
      <PageHeader title={title}>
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
            <DocumentLibrary documents={documents} canManage />
          </>
        ) : (
          <>
            <Dropzone large />
            <UploadQueue />
          </>
        )}
      </Body>
    </DocumentUploadProvider>
  );
}
