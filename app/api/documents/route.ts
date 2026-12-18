import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getPropertyAccess, isManagerRole } from "@/lib/auth/access";
import { checkCanUpload } from "@/lib/billing/entitlements";
import {
  DOCUMENTS_BUCKET,
  MAX_DOCUMENT_BYTES,
  documentStoragePath,
  isPdfUpload
} from "@/lib/documents/storage";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const UPLOAD_RATE_LIMIT = { limit: 15, windowMs: 60_000 };

const requestSchema = z.object({
  propertyId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(255),
  sizeBytes: z.number().int().positive(),
  mimeType: z.string().max(100).optional()
});

/**
 * Step 1 of an upload: authorize, create the document row, and hand the browser
 * a signed upload URL so the PDF goes straight to Storage. Large files never
 * pass through a serverless function (Vercel caps request bodies at 4.5 MB).
 */
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "propertyId, fileName and sizeBytes are required." }, { status: 400 });
  }
  const { propertyId, fileName, sizeBytes, mimeType } = parsed.data;

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const access = await getPropertyAccess(context, propertyId);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }
  if (!isManagerRole(access.role)) {
    return NextResponse.json({ error: "Only owners and admins can upload documents." }, { status: 403 });
  }

  const rateLimit = checkRateLimit({
    scope: "documents_upload",
    key: `${access.property.org_id}:${context.user.id}`,
    ...UPLOAD_RATE_LIMIT
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: `Too many upload requests right now. Please wait ${rateLimit.retryAfterSeconds}s and try again.` },
      { status: 429, headers: rateLimitHeaders(rateLimit) }
    );
  }

  if (!isPdfUpload(fileName, mimeType)) {
    return NextResponse.json({ error: "Only PDF uploads are supported." }, { status: 400 });
  }
  if (sizeBytes > MAX_DOCUMENT_BYTES) {
    return NextResponse.json({ error: "PDF must be 20 MB or smaller." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const allowance = await checkCanUpload(admin, access.property.org_id);
  if (!allowance.ok) {
    return NextResponse.json({ error: allowance.reason }, { status: 402 });
  }

  const documentId = randomUUID();
  const storagePath = documentStoragePath({
    orgId: access.property.org_id,
    propertyId,
    documentId,
    fileName
  });

  const { error: insertError } = await admin.from("documents").insert({
    id: documentId,
    org_id: access.property.org_id,
    property_id: propertyId,
    uploaded_by: context.user.id,
    name: fileName,
    storage_path: storagePath,
    mime_type: "application/pdf",
    size_bytes: sizeBytes,
    status: "uploading"
  });
  if (insertError) {
    return NextResponse.json({ error: "Could not create the document." }, { status: 500 });
  }

  const { data: signed, error: signError } = await admin.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUploadUrl(storagePath);

  if (signError || !signed) {
    await admin.from("documents").delete().eq("id", documentId);
    return NextResponse.json({ error: "Could not prepare the upload." }, { status: 500 });
  }

  return NextResponse.json({
    documentId,
    bucket: DOCUMENTS_BUCKET,
    path: signed.path,
    token: signed.token
  });
}
