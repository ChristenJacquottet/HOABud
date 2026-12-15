import "server-only";
import { embedText } from "@/lib/ai/embeddings";
import type { createSupabaseServerClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type RetrievedChunk = {
  id: string;
  document_id: string;
  document_name: string;
  chunk_index: number;
  content: string;
  page_start: number | null;
  page_end: number | null;
  similarity: number;
};

export type Citation = {
  /** Label the model uses inline, e.g. "S1". */
  label: string;
  documentId: string;
  documentName: string;
  pageStart: number | null;
  pageEnd: number | null;
  chunkIndex: number;
};

/** Cosine-similarity floor; below this a chunk is noise for this embedding model. */
const MIN_SIMILARITY = 0.2;

/**
 * Searches one property's indexed chunks. Runs through the user-scoped client,
 * so RLS (and `is_org_member` inside the RPC) still applies.
 */
export async function searchPropertyChunks({
  supabase,
  orgId,
  propertyId,
  query,
  matchCount = 8
}: {
  supabase: ServerClient;
  orgId: string;
  propertyId: string;
  query: string;
  matchCount?: number;
}): Promise<RetrievedChunk[]> {
  const embedding = await embedText(query);
  const { data, error } = await supabase.rpc("match_document_chunks", {
    query_embedding: JSON.stringify(embedding),
    target_org_id: orgId,
    target_property_id: propertyId,
    match_count: matchCount,
    min_similarity: MIN_SIMILARITY
  });

  if (error) {
    throw new Error(`Document search failed: ${error.message}`);
  }

  return (data ?? []) as RetrievedChunk[];
}

export function pageLabel(pageStart: number | null, pageEnd: number | null) {
  if (!pageStart) return null;
  return pageEnd && pageEnd !== pageStart ? `pp. ${pageStart}–${pageEnd}` : `p. ${pageStart}`;
}

export function toCitations(chunks: RetrievedChunk[], startIndex = 1): Citation[] {
  return chunks.map((chunk, index) => ({
    label: `S${startIndex + index}`,
    documentId: chunk.document_id,
    documentName: chunk.document_name,
    pageStart: chunk.page_start,
    pageEnd: chunk.page_end,
    chunkIndex: chunk.chunk_index
  }));
}

/** Link that opens the source PDF at the cited page (see /api/documents/[id]/view). */
export function citationHref(citation: Pick<Citation, "documentId" | "pageStart" | "chunkIndex">) {
  const query = typeof citation.chunkIndex === "number" ? `?chunk=${citation.chunkIndex}` : "";
  const page = citation.pageStart ? `#page=${citation.pageStart}` : "";
  return `/api/documents/${citation.documentId}/view${query}${page}`;
}

export function citationTitle(citation: Citation) {
  const pages = pageLabel(citation.pageStart, citation.pageEnd);
  return `[${citation.label}] ${citation.documentName}${pages ? `, ${pages}` : ""}`;
}
