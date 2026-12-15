import "server-only";
import { randomUUID } from "node:crypto";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { embedTexts } from "@/lib/ai/embeddings";
import type { BoardCitation } from "@/lib/board/types";
import type { TextBox } from "@/lib/documents/highlight";
import { DOCUMENTS_BUCKET, documentStoragePath } from "@/lib/documents/storage";
import { env } from "@/lib/env";
import { chunkPages, type PageText } from "@/lib/ingestion/chunking";
import type { SupabaseAdminClient } from "@/lib/supabase/server";

const SAMPLE_COMMUNITY_NAME = "Magnolia Creek HOA";
const SAMPLE_COMMUNITY_LOCATION = "Austin, TX";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN_X = 56;
const MARGIN_TOP = 56;
const MARGIN_BOTTOM = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const INK_RGB = rgb(21 / 255, 34 / 255, 50 / 255);
const MUTED_RGB = rgb(78 / 255, 92 / 255, 108 / 255);
const RULE_RGB = rgb(21 / 255, 34 / 255, 50 / 255);

type SampleDocBlock =
  | { kind: "title"; text: string }
  | { kind: "subtitle"; text: string }
  | { kind: "divider" }
  | { kind: "article"; text: string }
  | { kind: "section"; heading: string; body: string };

type SampleDocumentSpec = {
  key: "ccrs" | "bylaws" | "amendment";
  fileName: string;
  docType: "declaration" | "bylaws" | "amendment";
  effectiveDate: string;
  pages: SampleDocBlock[][];
};

const SAMPLE_DOCUMENTS: SampleDocumentSpec[] = [
  {
    key: "ccrs",
    fileName: "Magnolia-Creek-CCRs-1998.pdf",
    docType: "declaration",
    effectiveDate: "1998-05-14",
    pages: [
      [
        { kind: "title", text: "MAGNOLIA CREEK HOMEOWNERS ASSOCIATION, INC." },
        {
          kind: "subtitle",
          text: "Declaration of Covenants, Conditions, and Restrictions (CC&Rs) — Effective May 14, 1998 — Austin, TX"
        },
        { kind: "divider" },
        { kind: "article", text: "ARTICLE III — USE RESTRICTIONS" },
        {
          kind: "section",
          heading: "Section 3.1. Single-Family Residential Use.",
          body: "Each Lot in Magnolia Creek shall be used exclusively for single-family residential purposes. No commercial, retail, industrial, or business enterprise that generates regular customer traffic, exterior storage, or commercial signage may be conducted on any Lot."
        },
        {
          kind: "section",
          heading: "Section 3.2. Parking and Boat Trailers.",
          body: "Operational passenger vehicles shall be parked in enclosed garages or on paved residential driveways. No boat, boat trailer, camper, recreational vehicle, or utility trailer may be parked or stored on any driveway, yard, or street within the community for more than 48 consecutive hours without prior written approval from the Board of Directors."
        },
        {
          kind: "section",
          heading: "Section 3.3. Pets and Animals.",
          body: "Up to three (3) domesticated dogs or cats may be kept per Lot as household pets. All dogs must be kept on a leash at all times when in Common Areas or outside an enclosed yard, and owners must promptly remove pet waste. No livestock, poultry, or commercial breeding of any animals is permitted on any Lot."
        }
      ],
      [
        { kind: "title", text: "MAGNOLIA CREEK HOA — DECLARATION (CONTINUED)" },
        { kind: "subtitle", text: "Page 2 — Architectural Control, Fences, and Assessments" },
        { kind: "divider" },
        { kind: "article", text: "ARTICLE IV — ARCHITECTURAL CONTROL AND FENCES" },
        {
          kind: "section",
          heading: "Section 4.1. Architectural Control Committee Approval.",
          body: "No exterior alteration, structure, fence, patio cover, or paint color change may be commenced on any Lot without prior written approval from the Architectural Control Committee (ACC). The ACC shall have thirty (30) days from receipt of a complete written application to issue a decision. If the ACC fails to issue a written response within 30 days, the application shall be deemed approved."
        },
        {
          kind: "section",
          heading: "Section 4.2. Fences.",
          body: "All residential fences shall not exceed a maximum height of six (6) feet measured from natural grade and must be constructed of Western Red Cedar or another Board-approved wood material. Fences are permitted in rear and side yards only and may not extend past the front building setback line."
        },
        { kind: "article", text: "ARTICLE V — ASSESSMENTS" },
        {
          kind: "section",
          heading: "Section 5.1. Annual Assessments, Late Fees, and Lien Rights.",
          body: "Annual assessments are due and payable on January 1 of each year. Any assessment remaining unpaid more than thirty (30) days after the due date shall incur a late fee of $25 per month plus interest at twelve percent (12%) per annum until paid in full. All unpaid assessments, late fees, interest, and collection costs constitute a continuing lien against the Lot enforceable by the Association."
        }
      ]
    ]
  },
  {
    key: "bylaws",
    fileName: "Magnolia-Creek-Bylaws.pdf",
    docType: "bylaws",
    effectiveDate: "1998-05-14",
    pages: [
      [
        { kind: "title", text: "BYLAWS OF MAGNOLIA CREEK HOMEOWNERS ASSOCIATION, INC." },
        { kind: "subtitle", text: "Adopted May 14, 1998 — Austin, Texas" },
        { kind: "divider" },
        { kind: "article", text: "ARTICLE III — MEETINGS AND QUORUM" },
        {
          kind: "section",
          heading: "Section 3.2. Annual Meeting.",
          body: "The annual meeting of the Members of Magnolia Creek HOA shall be held in October of each calendar year at a date, time, and location set by the Board of Directors for the election of directors and the transaction of Association business."
        },
        {
          kind: "section",
          heading: "Section 3.4. Quorum.",
          body: "The presence of twenty-five percent (25%) of the voting Members, represented in person or by written proxy, shall constitute a quorum for the transaction of business at any duly called meeting of the Members."
        },
        { kind: "article", text: "ARTICLE IV — BOARD OF DIRECTORS" },
        {
          kind: "section",
          heading: "Section 4.1. Composition, Staggered Terms, and Vacancies.",
          body: "The Association shall be governed by a Board of five (5) directors elected by the Members at annual meetings for staggered two-year terms. Any mid-term vacancy on the Board of Directors shall be filled by a majority vote of the remaining directors to serve the remainder of the unexpired term."
        },
        { kind: "article", text: "ARTICLE VIII — AMENDMENTS" },
        {
          kind: "section",
          heading: "Section 8.1. Amendment Procedure.",
          body: "These Bylaws may be amended by a majority vote of the Members present in person or by proxy at a duly called meeting at which a quorum is present, provided that at least fourteen (14) days advance written notice of the meeting and proposed amendment has been delivered to all Members."
        }
      ]
    ]
  },
  {
    key: "amendment",
    fileName: "Magnolia-Creek-Rules-Amendment-2024.pdf",
    docType: "amendment",
    effectiveDate: "2024-03-01",
    pages: [
      [
        { kind: "title", text: "FIRST AMENDMENT TO DECLARATION AND RULES" },
        { kind: "subtitle", text: "Magnolia Creek Homeowners Association, Inc. — Effective March 1, 2024" },
        { kind: "divider" },
        {
          kind: "article",
          text: "SECTION 1 — PERIMETER LOT FENCES (SUPERSEDES 1998 CC&Rs §4.2 FOR PERIMETER LOTS)"
        },
        {
          kind: "section",
          heading: "Section 1.1. Perimeter Lot Fence Height.",
          body: "This Section supersedes Section 4.2 of the 1998 CC&Rs solely for Perimeter Lots. Fences on Perimeter Lots bordering major roads may be built up to eight (8) feet in height with prior written approval from the Architectural Control Committee (ACC), constructed of Western Red Cedar or approved wood. Fences on interior Lots remain capped at six (6) feet."
        },
        { kind: "article", text: "SECTION 2 — LEASING AND SHORT-TERM RENTALS" },
        {
          kind: "section",
          heading: "Section 2.1. Minimum Lease Term and Short-Term Rental Prohibition.",
          body: "All residential leases within Magnolia Creek HOA must have a minimum lease term of twelve (12) months. Short-term rentals under thirty (30) days are strictly prohibited. Owners must provide a complete copy of any executed lease to Association management within fifteen (15) days of signing."
        }
      ]
    ]
  }
];

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function toNormalizedTextBox(
  text: string,
  xPt: number,
  yPt: number,
  widthPt: number,
  fontSize: number
): TextBox {
  const x = Math.max(0, Math.min(1, xPt / PAGE_WIDTH));
  const y = Math.max(0, Math.min(1, 1 - (yPt + fontSize * 0.85) / PAGE_HEIGHT));
  const w = Math.max(0.005, Math.min(1 - x, widthPt / PAGE_WIDTH));
  const h = Math.max(0.008, Math.min(1 - y, (fontSize * 1.15) / PAGE_HEIGHT));
  return { text, x, y, w, h };
}

type BuiltSamplePdf = {
  spec: SampleDocumentSpec;
  bytes: Uint8Array;
  pages: PageText[];
  pageLayouts: { pageNumber: number; lines: TextBox[] }[];
};

async function buildSamplePdf(spec: SampleDocumentSpec): Promise<BuiltSamplePdf> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(spec.fileName.replace(/\.pdf$/i, ""));
  pdf.setAuthor(SAMPLE_COMMUNITY_NAME);
  pdf.setCreator("HOA Bud Sample Community");

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const pages: PageText[] = [];
  const pageLayouts: { pageNumber: number; lines: TextBox[] }[] = [];

  for (let pageIndex = 0; pageIndex < spec.pages.length; pageIndex += 1) {
    const pageNumber = pageIndex + 1;
    const blocks = spec.pages[pageIndex];
    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

    const boxes: TextBox[] = [];
    const textSections: string[] = [];
    let cursorY = PAGE_HEIGHT - MARGIN_TOP;

    const drawWrappedLines = ({
      text,
      font,
      fontSize,
      lineHeight,
      color = INK_RGB,
      recordText = true
    }: {
      text: string;
      font: PDFFont;
      fontSize: number;
      lineHeight: number;
      color?: ReturnType<typeof rgb>;
      recordText?: boolean;
    }) => {
      const wrapped = wrapText(text, font, fontSize, CONTENT_WIDTH);
      for (const line of wrapped) {
        cursorY -= lineHeight;
        if (cursorY < MARGIN_BOTTOM) break;
        page.drawText(line, { x: MARGIN_X, y: cursorY, size: fontSize, font, color });
        const widthPt = Math.max(font.widthOfTextAtSize(line, fontSize), line.length * fontSize * 0.45);
        boxes.push(toNormalizedTextBox(line, MARGIN_X, cursorY, widthPt, fontSize));
      }
      if (recordText && wrapped.length) {
        textSections.push(wrapped.join("\n"));
      }
    };

    for (const block of blocks) {
      if (block.kind === "title") {
        drawWrappedLines({ text: block.text, font: bold, fontSize: 15, lineHeight: 20 });
        cursorY -= 2;
      } else if (block.kind === "subtitle") {
        drawWrappedLines({ text: block.text, font: regular, fontSize: 10, lineHeight: 14, color: MUTED_RGB });
        cursorY -= 6;
      } else if (block.kind === "divider") {
        cursorY -= 4;
        page.drawLine({
          start: { x: MARGIN_X, y: cursorY },
          end: { x: PAGE_WIDTH - MARGIN_X, y: cursorY },
          thickness: 1.5,
          color: RULE_RGB
        });
        cursorY -= 12;
      } else if (block.kind === "article") {
        cursorY -= 8;
        drawWrappedLines({ text: block.text, font: bold, fontSize: 12, lineHeight: 17 });
        cursorY -= 4;
      } else if (block.kind === "section") {
        drawWrappedLines({ text: block.heading, font: bold, fontSize: 10.5, lineHeight: 15 });
        drawWrappedLines({ text: block.body, font: regular, fontSize: 10.5, lineHeight: 15.5 });
        cursorY -= 8;
      }
    }

    // Subtle footer for realism (not added to chunk text).
    const footer = `${SAMPLE_COMMUNITY_NAME}  |  ${spec.fileName}  |  Page ${pageNumber} of ${spec.pages.length}`;
    page.drawText(footer, {
      x: MARGIN_X,
      y: 28,
      size: 8.5,
      font: regular,
      color: MUTED_RGB
    });

    pages.push({ pageNumber, text: textSections.join("\n\n") });
    pageLayouts.push({ pageNumber, lines: boxes });
  }

  const bytes = await pdf.save();
  return { spec, bytes, pages, pageLayouts };
}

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
