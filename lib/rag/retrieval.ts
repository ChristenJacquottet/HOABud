import OpenAI from "openai";
import { env } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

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
  documentId: string;
  documentName: string;
  pageStart: number | null;
  pageEnd: number | null;
  chunkIndex: number;
};

export function chunksToCitations(chunks: RetrievedChunk[]): Citation[] {
  const seen = new Set<string>();
  const citations: Citation[] = [];

  for (const chunk of chunks) {
    const key = `${chunk.document_id}:${chunk.chunk_index}`;
    if (seen.has(key)) continue;
    seen.add(key);
    citations.push({
      documentId: chunk.document_id,
      documentName: chunk.document_name,
      pageStart: chunk.page_start,
      pageEnd: chunk.page_end,
      chunkIndex: chunk.chunk_index
    });
  }

  return citations;
}

export async function embedText(input: string) {
  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  const response = await openai.embeddings.create({
    model: env.OPENAI_EMBEDDING_MODEL,
    input
  });

  return response.data[0].embedding;
}

export async function retrievePropertyChunks({
  supabaseClient,
  propertyId,
  orgId,
  query,
  matchCount = 6
}: {
  supabaseClient?: {
    rpc: (fn: string, args: Record<string, unknown>) => unknown;
  };
  propertyId: string;
  orgId: string;
  query: string;
  matchCount?: number;
}) {
  const embedding = await embedText(query);
  const supabase = supabaseClient ?? createSupabaseAdminClient();
  const { data, error } = (await supabase.rpc("match_document_chunks", {
    query_embedding: embedding,
    target_org_id: orgId,
    target_property_id: propertyId,
    match_count: matchCount,
    min_similarity: 0.08
  })) as { data: unknown; error: { message: string } | null };

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as RetrievedChunk[];
}
