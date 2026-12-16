import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext } from "@/lib/auth/access";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const textBoxSchema = z.object({
  text: z.string().min(1).max(1000),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0).max(1),
  h: z.number().min(0).max(1)
});

const postSchema = z.object({
  source: z.enum(["text_layer", "ocr"]),
  lines: z.array(textBoxSchema).max(2500)
});

function parsePage(raw: string) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 10000 ? n : null;
}

/**
 * Returns cached page bounding-box layout + the exact indexed chunk text(s)
 * for a document page so the PDF viewer can highlight cited passages accurately.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  const { id, page: rawPage } = await params;
  const pageNumber = parsePage(rawPage);
  if (!pageNumber) {
    return NextResponse.json({ error: "Invalid page number." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  // RLS ensures the caller belongs to this document's organization.
  const { data: doc } = await context.supabase
    .from("documents")
    .select("id, name, status")
    .eq("id", id)
    .maybeSingle();

  if (!doc || doc.status === "uploading") {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const url = new URL(request.url);
  const rawChunk = url.searchParams.get("chunk");
  const chunkIndex = rawChunk !== null && /^\d+$/.test(rawChunk) ? Number(rawChunk) : null;

  const [{ data: layout }, { data: chunks }] = await Promise.all([
    context.supabase
      .from("document_pages")
      .select("source, lines")
      .eq("document_id", id)
      .eq("page_number", pageNumber)
      .maybeSingle(),
    chunkIndex !== null
      ? context.supabase
          .from("document_chunks")
          .select("chunk_index, content, page_start, page_end")
          .eq("document_id", id)
          .eq("chunk_index", chunkIndex)
          .limit(1)
      : context.supabase
          .from("document_chunks")
          .select("chunk_index, content, page_start, page_end")
          .eq("document_id", id)
          .eq("page_start", pageNumber)
          .order("chunk_index", { ascending: true })
          .limit(8)
  ]);

  const chunkText = (chunks ?? []).map((c) => c.content).join("\n\n") || null;

  return NextResponse.json({
    documentId: doc.id,
    documentName: doc.name,
    pageNumber,
    source: layout?.source ?? null,
    lines: Array.isArray(layout?.lines) ? layout.lines : null,
    chunkText
  });
}

/**
 * Caches normalized bounding-box layouts extracted by the browser PDF/OCR
 * renderer for scanned pages so subsequent opens highlight immediately.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  const { id, page: rawPage } = await params;
  const pageNumber = parsePage(rawPage);
  if (!pageNumber) {
    return NextResponse.json({ error: "Invalid page number." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid layout payload." }, { status: 400 });
  }

  // RLS verifies org membership before writing via service role.
  const { data: doc } = await context.supabase
    .from("documents")
    .select("id, org_id, property_id, status")
    .eq("id", id)
    .maybeSingle();

  if (!doc || doc.status === "uploading") {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  // Insert-only (ignoreDuplicates) so an existing cached page layout cannot be overwritten.
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("document_pages").upsert(
    {
      document_id: doc.id,
      page_number: pageNumber,
      org_id: doc.org_id,
      property_id: doc.property_id,
      source: parsed.data.source,
      lines: parsed.data.lines as never
    },
    { onConflict: "document_id,page_number", ignoreDuplicates: true }
  );

  if (error) {
    return NextResponse.json({ error: "Could not cache page layout." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
