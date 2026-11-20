import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { createIngestionJob, runIngestionForUploadedBuffer } from "@/lib/ingestion/jobs";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_BYTES = 20 * 1024 * 1024;

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 140);
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const formData = await request.formData();
  const propertyId = formData.get("propertyId");
  const file = formData.get("file");

  if (typeof propertyId !== "string" || !(file instanceof File)) {
    return NextResponse.json({ error: "propertyId and PDF file are required." }, { status: 400 });
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "PDF must be 20 MB or smaller." }, { status: 400 });
  }

  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "Only PDF uploads are supported." }, { status: 400 });
  }

  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("id, org_id")
    .eq("id", propertyId)
    .single();

  if (propertyError || !property) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const admin = createSupabaseAdminClient();
  const safeName = sanitizeFileName(file.name);
  const documentId = crypto.randomUUID();
  const storagePath = `${property.org_id}/${property.id}/${documentId}/${safeName}`;

  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: storageError } = await admin.storage
    .from("hoa-documents")
    .upload(storagePath, buffer, {
      contentType: "application/pdf",
      upsert: false
    });

  if (storageError) {
    return NextResponse.json({ error: storageError.message }, { status: 500 });
  }

  const { error: documentError } = await admin.from("documents").insert({
    id: documentId,
    org_id: property.org_id,
    property_id: property.id,
    uploaded_by: user.id,
    name: file.name,
    storage_path: storagePath,
    mime_type: file.type || "application/pdf",
    size_bytes: file.size,
    status: "processing"
  });

  if (documentError) {
    await admin.storage.from("hoa-documents").remove([storagePath]);
    return NextResponse.json({ error: documentError.message }, { status: 500 });
  }

  const { data: job, error: jobError } = await createIngestionJob({
    admin,
    orgId: property.org_id,
    propertyId: property.id,
    documentId
  });

  if (jobError || !job) {
    await admin
      .from("documents")
      .update({
        status: "error",
        error_message: jobError?.message ?? "Could not create ingestion job."
      })
      .eq("id", documentId);
    return NextResponse.json(
      { error: jobError?.message ?? "Could not create ingestion job." },
      { status: 500 }
    );
  }

  if (env.HOABUD_INGESTION_MODE === "async") {
    return NextResponse.json(
      {
        message: `${file.name} is queued for indexing.`,
        documentId,
        jobId: job.id,
        status: "processing"
      },
      { status: 202 }
    );
  }

  try {
    const result = await runIngestionForUploadedBuffer({
      admin,
      jobId: job.id,
      fileName: file.name,
      fileBuffer: buffer,
      documentId,
      orgId: property.org_id,
      propertyId: property.id,
      storagePath,
      workerId: `upload-api-${crypto.randomUUID()}`
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error ?? "Document indexing failed." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: `Indexed ${result.chunkCount ?? 0} chunks from ${file.name}.`,
      documentId,
      jobId: job.id,
      chunkCount: result.chunkCount ?? 0,
      engine: result.engine ?? "llamaindex-python"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document indexing failed.";
    await admin
      .from("documents")
      .update({
        status: "error",
        error_message: message
      })
      .eq("id", documentId);

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
