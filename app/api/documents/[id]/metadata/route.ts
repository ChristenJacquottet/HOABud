import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getOrgRole, isManagerRole } from "@/lib/auth/access";
import {
  DOCUMENT_TYPES,
  isValidIsoDate,
  parseDocumentType,
  type DocumentHierarchyColumns,
  type DocumentHierarchyRow
} from "@/lib/documents/doc-types";

export const runtime = "nodejs";

const documentIdSchema = z.string().uuid();

const nullableDocTypeSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z.enum(DOCUMENT_TYPES).nullable()
);

const nullableEffectiveDateSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z
    .string()
    .refine(isValidIsoDate, "Effective date must be a valid YYYY-MM-DD date.")
    .nullable()
);

const patchMetadataSchema = z
  .object({
    docType: nullableDocTypeSchema.optional(),
    effectiveDate: nullableEffectiveDateSchema.optional()
  })
  .refine(
    (body) => body.docType !== undefined || body.effectiveDate !== undefined,
    "Provide at least docType or effectiveDate."
  );

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!documentIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const parsed = patchMetadataSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid document metadata.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  // User-scoped query: RLS ensures only org members can see the document.
  const { data: document } = await context.supabase
    .from("documents")
    .select("id, org_id")
    .eq("id", id)
    .maybeSingle();

  if (!document) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const role = await getOrgRole(context, document.org_id);
  if (!isManagerRole(role)) {
    return NextResponse.json(
      { error: "Only workspace owners and admins can edit document details." },
      { status: 403 }
    );
  }

  const patch: Partial<DocumentHierarchyColumns> = {};
  if (parsed.data.docType !== undefined) {
    patch.doc_type = parsed.data.docType;
  }
  if (parsed.data.effectiveDate !== undefined) {
    patch.effective_date = parsed.data.effectiveDate;
  }

  // User-scoped update: enforces "Owners and admins can update documents" RLS policy.
  const selectColumns: string = "id, doc_type, effective_date";
  const { data: updated, error } = await context.supabase
    .from("documents")
    .update(patch as never)
    .eq("id", document.id)
    .select(selectColumns)
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json({ error: "Could not save document details." }, { status: 500 });
  }

  const row = updated as unknown as DocumentHierarchyRow;

  revalidatePath("/documents");
  revalidatePath("/dashboard");

  return NextResponse.json({
    id: row.id,
    docType: parseDocumentType(row.doc_type),
    effectiveDate: typeof row.effective_date === "string" ? row.effective_date : null
  });
}
