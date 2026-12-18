import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getOrgRole, isManagerRole } from "@/lib/auth/access";
import { residentVisibilityPatchSchema } from "@/lib/portal/helpers";

export const runtime = "nodejs";

const documentIdSchema = z.string().uuid();

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!documentIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const parsed = residentVisibilityPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "publishedForResidents boolean is required." },
      { status: 400 }
    );
  }

  // User-scoped lookup: RLS ensures only org members can see the document.
  const { data: document } = await context.supabase
    .from("documents")
    .select("id, org_id, status")
    .eq("id", id)
    .maybeSingle();

  if (!document) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const role = await getOrgRole(context, document.org_id);
  if (!isManagerRole(role)) {
    return NextResponse.json(
      { error: "Only workspace owners and admins can change resident portal visibility." },
      { status: 403 }
    );
  }

  if (parsed.data.publishedForResidents && document.status !== "ready") {
    return NextResponse.json(
      { error: "Only ready documents can be shared on the resident portal." },
      { status: 409 }
    );
  }

  const selectColumns: string = "id, published_for_residents";
  const { data: updated, error } = await context.supabase
    .from("documents")
    .update({ published_for_residents: parsed.data.publishedForResidents } as never)
    .eq("id", document.id)
    .select(selectColumns)
    .maybeSingle();

  if (error || !updated) {
    console.error("[documents/resident-visibility] update failed", error);
    return NextResponse.json({ error: "Could not update resident portal visibility." }, { status: 500 });
  }

  const row = updated as unknown as { id: string; published_for_residents: boolean | null };

  revalidatePath("/documents");
  revalidatePath("/settings");

  return NextResponse.json({
    id: row.id,
    publishedForResidents: Boolean(row.published_for_residents)
  });
}
