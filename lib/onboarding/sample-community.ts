import "server-only";
import { randomUUID } from "node:crypto";
import { embedTexts } from "@/lib/ai/embeddings";
import type { BoardCitation } from "@/lib/board/types";
import { DOCUMENTS_BUCKET, documentStoragePath } from "@/lib/documents/storage";
import { env } from "@/lib/env";
import { chunkPages } from "@/lib/ingestion/chunking";
import {
  buildSamplePdf,
  DEMO_SAMPLE_DOCUMENTS,
  SAMPLE_COMMUNITY_LOCATION,
  SAMPLE_COMMUNITY_NAME,
  SAMPLE_DOCUMENTS,
  type BuiltSamplePdf,
  type SampleDocBlock,
  type SampleDocumentSpec
} from "@/lib/onboarding/sample-pdf";
import type { SupabaseAdminClient } from "@/lib/supabase/server";

export {
  buildSamplePdf,
  DEMO_SAMPLE_DOCUMENTS,
  SAMPLE_DOCUMENTS,
  type BuiltSamplePdf,
  type SampleDocBlock,
  type SampleDocumentSpec
};

/**
 * Seeds a completely tenant-isolated "Magnolia Creek HOA" sample community
 * inside the caller's private workspace with real generated PDFs, instant
 * text-layer highlight boxes, vector-indexed chunks, and starter board items.
 */
export async function seedSampleCommunity({
  admin,
  orgId,
  userId
}: {
  admin: SupabaseAdminClient;
  orgId: string;
  userId: string;
}): Promise<{ propertyId: string }> {
  const { data: property, error: propertyError } = await admin
    .from("properties")
    .insert({
      org_id: orgId,
      name: SAMPLE_COMMUNITY_NAME,
      location: SAMPLE_COMMUNITY_LOCATION,
      created_by: userId
    })
    .select("id")
    .single();

  if (propertyError || !property) {
    throw new Error(`Could not create sample community: ${propertyError?.message ?? "unknown error"}`);
  }

  const propertyId = property.id;
  const uploadedPaths: string[] = [];

  try {
    // 1. Build all 3 sample PDFs with exact normalized TextBoxes.
    const builtDocs = await Promise.all(SAMPLE_DOCUMENTS.map((spec) => buildSamplePdf(spec)));

    // 2. Chunk every document and embed all chunks in a single OpenAI batch.
    const preparedDocs = builtDocs.map((built) => {
      const documentId = randomUUID();
      const storagePath = documentStoragePath({
        orgId,
        propertyId,
        documentId,
        fileName: built.spec.fileName
      });
      const chunks = chunkPages(built.pages, {
        chunkSize: env.HOABUD_CHUNK_SIZE,
        overlap: env.HOABUD_CHUNK_OVERLAP
      });
      return { built, documentId, storagePath, chunks };
    });

    const allChunkTexts = preparedDocs.flatMap((doc) => doc.chunks.map((chunk) => chunk.content));
    const allEmbeddings = await embedTexts(allChunkTexts);

    // 3. Upload the generated PDFs to the workspace-scoped Storage path.
    const storage = admin.storage.from(DOCUMENTS_BUCKET);
    await Promise.all(
      preparedDocs.map(async ({ storagePath, built }) => {
        const { error: uploadError } = await storage.upload(storagePath, built.bytes, {
          contentType: "application/pdf",
          upsert: true
        });
        if (uploadError) {
          throw new Error(`Could not upload sample PDF ${built.spec.fileName}: ${uploadError.message}`);
        }
        uploadedPaths.push(storagePath);
      })
    );

    // 4. Insert document records marked immediately ready.
    const documentRows = preparedDocs.map(({ built, documentId, storagePath, chunks }) => ({
      id: documentId,
      org_id: orgId,
      property_id: propertyId,
      name: built.spec.fileName,
      storage_path: storagePath,
      mime_type: "application/pdf",
      size_bytes: built.bytes.byteLength,
      status: "ready",
      chunk_count: chunks.length,
      doc_type: built.spec.docType,
      effective_date: built.spec.effectiveDate,
      uploaded_by: userId,
      metadata: {
        total_pages: built.pages.length,
        text_layer_pages: built.pages.length,
        ocr_pages: 0,
        unreadable_pages: 0,
        ingestion_engine: "hoabud-sample",
        embedding_model: env.OPENAI_EMBEDDING_MODEL,
        chunk_size: env.HOABUD_CHUNK_SIZE,
        chunk_overlap: env.HOABUD_CHUNK_OVERLAP
      }
    }));

    const { error: docsError } = await admin.from("documents").insert(documentRows);
    if (docsError) {
      throw new Error(`Could not insert sample documents: ${docsError.message}`);
    }

    // 5. Insert vector-indexed document chunks.
    let embeddingOffset = 0;
    const chunkRows = preparedDocs.flatMap(({ documentId, chunks }) =>
      chunks.map((chunk) => {
        const embedding = allEmbeddings[embeddingOffset];
        embeddingOffset += 1;
        return {
          org_id: orgId,
          property_id: propertyId,
          document_id: documentId,
          chunk_index: chunk.chunkIndex,
          content: chunk.content,
          page_start: chunk.pageStart,
          page_end: chunk.pageEnd,
          token_count: chunk.tokenEstimate,
          embedding: JSON.stringify(embedding),
          metadata: { embedding_model: env.OPENAI_EMBEDDING_MODEL }
        };
      })
    );

    if (chunkRows.length) {
      const { error: chunksError } = await admin.from("document_chunks").insert(chunkRows);
      if (chunksError) {
        throw new Error(`Could not insert sample chunks: ${chunksError.message}`);
      }
    }

    // 6. Insert precomputed text-layer bounding boxes for instant citation highlighting.
    const layoutRows = preparedDocs.flatMap(({ documentId, built }) =>
      built.pageLayouts.map((layout) => ({
        document_id: documentId,
        page_number: layout.pageNumber,
        org_id: orgId,
        property_id: propertyId,
        source: "text_layer",
        lines: layout.lines as never
      }))
    );

    if (layoutRows.length) {
      const { error: pagesError } = await admin
        .from("document_pages")
        .upsert(layoutRows, { onConflict: "document_id,page_number" });
      if (pagesError) {
        throw new Error(`Could not insert sample page layouts: ${pagesError.message}`);
      }
    }

    // 7. Seed 1 starter saved answer and 1 starter checklist task for /dashboard.
    const ccrsDoc = preparedDocs.find((doc) => doc.built.spec.key === "ccrs");
    const amendmentDoc = preparedDocs.find((doc) => doc.built.spec.key === "amendment");

    if (ccrsDoc) {
      const citations: BoardCitation[] = [
        {
          title: "Magnolia-Creek-CCRs-1998.pdf, p. 1",
          url: `/api/documents/${ccrsDoc.documentId}/view?chunk=0#page=1`,
          page: 1
        }
      ];

      const { error: savedAnswerError } = await admin.from("saved_answers").insert({
        org_id: orgId,
        property_id: propertyId,
        created_by: userId,
        title: "Boat trailer driveway limit (48 hours)",
        answer_markdown: [
          "**Short answer:** Boat trailers may not stay on a driveway, yard, or street for more than **48 consecutive hours** without prior written Board approval.",
          "",
          "> \"No boat, boat trailer, camper, recreational vehicle, or utility trailer may be parked or stored on any driveway, yard, or street within the community for more than 48 consecutive hours without prior written approval from the Board of Directors.\"",
          "",
          "Passenger vehicles should be parked in enclosed garages or on paved driveways."
        ].join("\n"),
        citations: citations as never,
        note: "Sample saved answer — click the source chip to jump straight to the highlighted clause."
      });

      if (savedAnswerError) {
        console.error("[sample-community] could not seed saved answer", savedAnswerError);
      }
    }

    if (amendmentDoc) {
      const { error: taskError } = await admin.from("community_tasks").insert({
        org_id: orgId,
        property_id: propertyId,
        created_by: userId,
        title: "Confirm 2024 perimeter fence guideline with ACC",
        source_url: `/api/documents/${amendmentDoc.documentId}/view?chunk=0#page=1`,
        source_label: "Magnolia-Creek-Rules-Amendment-2024.pdf, p. 1",
        status: "open"
      });

      if (taskError) {
        console.error("[sample-community] could not seed community task", taskError);
      }
    }

    return { propertyId };
  } catch (error) {
    // Clean up Storage files and the partial property on any failure.
    if (uploadedPaths.length) {
      await admin.storage
        .from(DOCUMENTS_BUCKET)
        .remove(uploadedPaths)
        .catch(() => undefined);
    }
    await admin.from("properties").delete().eq("id", propertyId);
    throw error;
  }
}
