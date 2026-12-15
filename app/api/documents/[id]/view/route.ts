import { NextResponse } from "next/server";
import { getAuthedContext } from "@/lib/auth/access";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";

export const runtime = "nodejs";

/**
 * Streams a source PDF for any member of its organization (same-origin, so
 * pdfjs-dist never hits Storage CORS and Range requests work cleanly).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  // RLS limits this to documents in the user's organizations.
  const { data: document } = await context.supabase
    .from("documents")
    .select("name, storage_path, status")
    .eq("id", id)
    .maybeSingle();

  if (!document || document.status === "uploading") {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  // Storage RLS also checks org membership for this signed URL request.
  const { data, error } = await context.supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(document.storage_path, 300);

  if (error || !data) {
    return NextResponse.json({ error: "Could not open the document." }, { status: 500 });
  }

  const range = request.headers.get("range");
  const upstream = await fetch(data.signedUrl, {
    headers: range ? { Range: range } : undefined
  });

  if (!upstream.ok && upstream.status !== 206) {
    return NextResponse.json({ error: "Could not load the PDF." }, { status: 502 });
  }

  const safeName = document.name.replace(/["\r\n]/g, "");
  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${safeName}"`,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=300"
  });
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);
  const contentRange = upstream.headers.get("content-range");
  if (contentRange) headers.set("Content-Range", contentRange);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers
  });
}
