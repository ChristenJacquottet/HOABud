import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { NoCommunity } from "@/app/(app)/chat/no-community";
import type { LibraryDocument } from "@/components/documents/types";
import { CommunityHome, type HomeChatItem, type HomeDocumentItem } from "@/components/home/community-home";
import { getAppContext } from "@/lib/app/context";
import { getEntitlements } from "@/lib/billing/entitlements";
import { isDocumentType } from "@/lib/documents/doc-types";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Home · HOA Bud" };

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function positiveInt(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

export default async function DashboardHomePage({
  searchParams
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, context] = await Promise.all([searchParams, getAppContext()]);
  if (q) redirect(`/chat?q=${encodeURIComponent(q)}`);

  const { workspace, community, canManage, displayName, conversations } = context;

  if (!community) {
    return (
      <>
        <PageHeader title="Home" subtitle={workspace.name} />
        <NoCommunity canManage={canManage} />
      </>
    );
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: documentRows }, { count: questionCount }, entitlements] = await Promise.all([
    supabase
      .from("documents")
      .select("id, name, status, chunk_count, error_message, created_at, size_bytes, metadata, doc_type, effective_date")
      .eq("property_id", community.id)
      .neq("status", "uploading")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("property_id", community.id)
      .eq("role", "user"),
    getEntitlements(createSupabaseAdminClient(), workspace.id)
  ]);

  const allDocs: HomeDocumentItem[] = (documentRows ?? []).map((row) => {
    const metadata = (row.metadata ?? {}) as Record<string, unknown>;
    const totalPages = positiveInt(metadata.total_pages);
    const base: LibraryDocument = {
      id: row.id,
      name: row.name,
      status: row.status,
      sizeBytes: row.size_bytes,
      uploadedLabel: dateFormat.format(new Date(row.created_at)),
      chunkCount: row.chunk_count,
      totalPages: totalPages || null,
      ocrPages: positiveInt(metadata.ocr_pages),
      unreadablePages: positiveInt(metadata.unreadable_pages),
      error: row.error_message ?? null,
      job: null
    };
    return {
      ...base,
      docType: isDocumentType(row.doc_type) ? row.doc_type : null,
      effectiveDate: row.effective_date ?? null
    };
  });

  const readyDocuments = allDocs.filter((d) => d.status === "ready");
  const totalPages = readyDocuments.reduce((sum, d) => sum + (d.totalPages ?? 0), 0);

  const recentChats: HomeChatItem[] = conversations.slice(0, 5).map((chat) => ({
    id: chat.id,
    title: chat.title,
    updatedLabel: dateFormat.format(new Date(chat.updatedAt))
  }));

  const firstName = displayName ? displayName.split(/\s+/)[0] : null;

  return (
    <>
      <PageHeader title={community.name} subtitle={community.location ?? workspace.name} />
      <CommunityHome
        propertyId={community.id}
        firstName={firstName}
        communityName={community.name}
        readOnly={entitlements.readOnly}
        canManage={canManage}
        stats={{
          totalDocuments: allDocs.length,
          readyDocuments: readyDocuments.length,
          totalPages,
          questionCount: questionCount ?? 0,
          seatsUsed: entitlements.usage.seats,
          seatsLimit: entitlements.limits.seats
        }}
        allDocuments={allDocs}
        recentDocuments={allDocs.slice(0, 5)}
        recentChats={recentChats}
      />
    </>
  );
}
