import "server-only";
import { embedText } from "@/lib/ai/embeddings";
import {
  parseDocumentType,
  type DocumentHierarchyRow,
  type DocumentType
} from "@/lib/documents/doc-types";
import type { createSupabaseServerClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type RetrievedChunk = {
  id: string;
  document_id: string;
  document_name: string;
  doc_type: DocumentType | null;
  effective_date: string | null;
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
  docType?: DocumentType | null;
  effectiveDate?: string | null;
  pageStart: number | null;
  pageEnd: number | null;
  chunkIndex: number;
};

type RawMatchedChunk = Omit<RetrievedChunk, "doc_type" | "effective_date">;

/** Cosine-similarity floor for dense-only fallback search. */
const MIN_SIMILARITY = 0.2;
/** Slightly lower cosine floor for hybrid search; RRF + FTS keeps exact hits accurate. */
const HYBRID_MIN_SIMILARITY = 0.15;

function isMissingRpcError(error: { code?: string | null; message?: string | null } | null) {
  if (!error) return false;
  if (error.code === "PGRST202" || error.code === "42883") return true;
  const message = (error.message ?? "").toLowerCase();
  return (
    message.includes("could not find the function") ||
    (message.includes("function") && message.includes("does not exist")) ||
    message.includes("schema cache")
  );
}

/**
 * Searches one property's indexed chunks using hybrid vector + full-text RRF
 * (with automatic fallback to vector-only search if the hybrid RPC is not yet
 * deployed). Runs through the user-scoped client, so RLS and `is_org_member`
 * still apply.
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
  const serializedEmbedding = JSON.stringify(embedding);

  const hybrid = (await supabase.rpc(
    "match_document_chunks_hybrid" as never,
    {
      query_embedding: serializedEmbedding,
      query_text: query,
      target_property_id: propertyId,
      match_count: matchCount,
      min_similarity: HYBRID_MIN_SIMILARITY
    } as never
  )) as unknown as {
    data: RawMatchedChunk[] | null;
    error: { code?: string | null; message: string } | null;
  };

  let rawChunks: RawMatchedChunk[];
  if (!hybrid.error) {
    rawChunks = hybrid.data ?? [];
  } else if (isMissingRpcError(hybrid.error)) {
    console.warn("[rag] match_document_chunks_hybrid unavailable, falling back to vector search:", hybrid.error.message);
    const { data, error } = await supabase.rpc("match_document_chunks", {
      query_embedding: serializedEmbedding,
      target_org_id: orgId,
      target_property_id: propertyId,
      match_count: matchCount,
      min_similarity: MIN_SIMILARITY
    });
    if (error) {
      throw new Error(`Document search failed: ${error.message}`);
    }
    rawChunks = (data ?? []) as RawMatchedChunk[];
  } else {
    throw new Error(`Document search failed: ${hybrid.error.message}`);
  }

  if (!rawChunks.length) return [];

  const docIds = [...new Set(rawChunks.map((chunk) => chunk.document_id))];
  const metadataByDoc = new Map<string, { docType: DocumentType | null; effectiveDate: string | null }>();

  // Single RLS-safe lookup on public.documents to enrich chunks with hierarchy metadata.
  const selectColumns: string = "id, doc_type, effective_date";
  const { data: docRows, error: docError } = await supabase
    .from("documents")
    .select(selectColumns)
    .in("id", docIds);

  if (docError) {
    console.warn("[rag] could not enrich document hierarchy metadata", docError.message);
  } else {
    for (const row of (docRows ?? []) as unknown as DocumentHierarchyRow[]) {
      metadataByDoc.set(row.id, {
        docType: parseDocumentType(row.doc_type),
        effectiveDate: typeof row.effective_date === "string" ? row.effective_date : null
      });
    }
  }

  return rawChunks.map((chunk) => {
    const meta = metadataByDoc.get(chunk.document_id);
    return {
      ...chunk,
      doc_type: meta?.docType ?? null,
      effective_date: meta?.effectiveDate ?? null
    };
  });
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
    docType: chunk.doc_type,
    effectiveDate: chunk.effective_date,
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
