import { NextResponse } from "next/server";
import { getAuthedContext } from "@/lib/auth/access";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";

export const runtime = "nodejs";

const VIEW_URL_TTL_SECONDS = 300;

/**
 * Opens a source PDF for any member of its organization. Citation links point
 * here with a `#page=N` fragment, which browsers keep across the redirect, so
 * the PDF viewer opens on the cited page.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  // RLS limits this to documents in the user's organizations.
  const { data: document } = await context.supabase
    .from("documents")
    .select("storage_path, status")
    .eq("id", id)
    .maybeSingle();

  if (!document || document.status === "uploading") {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  // Storage RLS also checks org membership for this signed URL request.
  const { data, error } = await context.supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(document.storage_path, VIEW_URL_TTL_SECONDS);

  if (error || !data) {
    return NextResponse.json({ error: "Could not open the document." }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl, { status: 302 });
}
