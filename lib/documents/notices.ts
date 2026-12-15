import {
  inferDocumentTypeFromFilename,
  parseDocumentType,
  type DocumentType
} from "./doc-types.ts";

export type NoticeDocumentInput = {
  id: string;
  name: string;
  status: string;
  totalPages?: number | null;
  ocrPages?: number | null;
  unreadablePages?: number | null;
  docType?: DocumentType | string | null;
  effectiveDate?: string | null;
  metadata?: {
    total_pages?: unknown;
    ocr_pages?: unknown;
    unreadable_pages?: unknown;
  } | null;
};

export type NoticeKind =
  | "failed_or_unreadable"
  | "unlabeled_hierarchy"
  | "heavy_ocr"
  | "single_document";

export type NoticeSeverity = "attention" | "tip";

export type CommunityNotice = {
  id: string;
  kind: NoticeKind;
  severity: NoticeSeverity;
  title: string;
  body: string;
  actionLabel: string;
  actionHref: string;
  documentIds: string[];
};

function positiveInt(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

function resolvePageMetrics(doc: NoticeDocumentInput) {
  const totalPages =
    typeof doc.totalPages === "number"
      ? positiveInt(doc.totalPages)
      : positiveInt(doc.metadata?.total_pages);
  const ocrPages =
    typeof doc.ocrPages === "number"
      ? positiveInt(doc.ocrPages)
      : positiveInt(doc.metadata?.ocr_pages);
  const unreadablePages =
    typeof doc.unreadablePages === "number"
      ? positiveInt(doc.unreadablePages)
      : positiveInt(doc.metadata?.unreadable_pages);
  return { totalPages, ocrPages, unreadablePages };
}

function summarizeNames(names: string[], max = 2): string {
  if (names.length === 0) return "";
  if (names.length <= max) return names.join(" and ");
  const shown = names.slice(0, max).join(", ");
  return `${shown}, and ${names.length - max} more`;
}

/**
 * Inspects a community's real uploaded documents and surfaces honest,
 * actionable operational notices. Never invents synthetic notices:
 * returns an empty array when there are no documents or nothing to flag.
 */
export function buildCommunityNotices(docs: readonly NoticeDocumentInput[]): CommunityNotice[] {
  if (!docs.length) return [];

  const notices: CommunityNotice[] = [];

  // 1. Failed indexing or unreadable scanned pages
  const failedDocs: NoticeDocumentInput[] = [];
  const unreadableDocs: Array<{ doc: NoticeDocumentInput; unreadablePages: number }> = [];

  for (const doc of docs) {
    const { unreadablePages } = resolvePageMetrics(doc);
    if (doc.status === "error") {
      failedDocs.push(doc);
    } else if (unreadablePages > 0) {
      unreadableDocs.push({ doc, unreadablePages });
    }
  }

  if (failedDocs.length > 0 || unreadableDocs.length > 0) {
    const affectedIds = [
      ...failedDocs.map((d) => d.id),
      ...unreadableDocs.map(({ doc }) => doc.id)
    ];

    if (failedDocs.length > 0 && unreadableDocs.length > 0) {
      const totalUnreadable = unreadableDocs.reduce((sum, item) => sum + item.unreadablePages, 0);
      notices.push({
        id: "failed-and-unreadable",
        kind: "failed_or_unreadable",
        severity: "attention",
        title: `${failedDocs.length} failed ${failedDocs.length === 1 ? "document" : "documents"} and ${totalUnreadable} unreadable ${totalUnreadable === 1 ? "page" : "pages"}`,
        body: `${summarizeNames(failedDocs.map((d) => d.name))} could not be indexed, and ${totalUnreadable} scanned ${totalUnreadable === 1 ? "page was" : "pages were"} skipped in ${summarizeNames(unreadableDocs.map(({ doc }) => doc.name))}. Retry or upload clearer scans so Bud can cite them.`,
        actionLabel: "Review in Documents",
        actionHref: "/documents",
        documentIds: affectedIds
      });
    } else if (failedDocs.length > 0) {
      notices.push({
        id: "failed-documents",
        kind: "failed_or_unreadable",
        severity: "attention",
        title:
          failedDocs.length === 1
            ? "1 document failed to index"
            : `${failedDocs.length} documents failed to index`,
        body: `${summarizeNames(failedDocs.map((d) => d.name))} cannot be cited in chat yet. Retry indexing or re-upload a clean PDF.`,
        actionLabel: "Retry in Documents",
        actionHref: "/documents",
        documentIds: affectedIds
      });
    } else {
      const totalUnreadable = unreadableDocs.reduce((sum, item) => sum + item.unreadablePages, 0);
      notices.push({
        id: "unreadable-pages",
        kind: "failed_or_unreadable",
        severity: "attention",
        title: `${totalUnreadable} unreadable ${totalUnreadable === 1 ? "page" : "pages"} skipped`,
        body: `Bud could not read ${totalUnreadable} scanned ${totalUnreadable === 1 ? "page" : "pages"} in ${summarizeNames(unreadableDocs.map(({ doc }) => doc.name))}. Skipped pages cannot be cited—re-upload a clearer scan if those pages contain rules.`,
        actionLabel: "Review in Documents",
        actionHref: "/documents",
        documentIds: affectedIds
      });
    }
  }

  const readyDocs = docs.filter((doc) => doc.status === "ready");
  const hasInFlightDocs = docs.some(
    (doc) => doc.status === "uploaded" || doc.status === "processing"
  );

  // 2. Unlabeled amendments or missing effective dates across governing documents
  const unlabeledAmendments = readyDocs.filter((doc) => {
    const parsedType = parseDocumentType(doc.docType);
    const isAmendment =
      parsedType === "amendment" || inferDocumentTypeFromFilename(doc.name) === "amendment";
    return isAmendment && (!parsedType || !doc.effectiveDate);
  });

  const missingHierarchyMeta = readyDocs.filter(
    (doc) => !parseDocumentType(doc.docType) || !doc.effectiveDate
  );

  if (unlabeledAmendments.length > 0) {
    notices.push({
      id: "unlabeled-amendments",
      kind: "unlabeled_hierarchy",
      severity: "tip",
      title:
        unlabeledAmendments.length === 1
          ? "Add a type & effective date to your amendment"
          : `Add types & effective dates to ${unlabeledAmendments.length} amendments`,
      body: `${summarizeNames(unlabeledAmendments.map((d) => d.name))} ${unlabeledAmendments.length === 1 ? "is" : "are"} missing a document type or effective date. Labeling them helps Bud spot when newer amendments override older CC&Rs or bylaws.`,
      actionLabel: "Edit details in Documents",
      actionHref: "/documents",
      documentIds: unlabeledAmendments.map((d) => d.id)
    });
  } else if (readyDocs.length >= 2 && missingHierarchyMeta.length > 0) {
    notices.push({
      id: "missing-hierarchy-metadata",
      kind: "unlabeled_hierarchy",
      severity: "tip",
      title: "Label document types & effective dates",
      body: `${missingHierarchyMeta.length} of ${readyDocs.length} ready documents ${missingHierarchyMeta.length === 1 ? "is" : "are"} missing a type or effective date. Setting them helps Bud spot when newer amendments override older rules.`,
      actionLabel: "Edit details in Documents",
      actionHref: "/documents",
      documentIds: missingHierarchyMeta.map((d) => d.id)
    });
  }

  // 3. Heavy OCR scans (50% or more of pages read via OCR)
  const heavyOcrDocs: Array<{ doc: NoticeDocumentInput; ocrPages: number; totalPages: number }> = [];
  for (const doc of readyDocs) {
    const { totalPages, ocrPages } = resolvePageMetrics(doc);
    if (totalPages > 0 && ocrPages > 0 && ocrPages >= totalPages * 0.5) {
      heavyOcrDocs.push({ doc, ocrPages, totalPages });
    }
  }

  if (heavyOcrDocs.length > 0) {
    const totalOcrPages = heavyOcrDocs.reduce((sum, item) => sum + item.ocrPages, 0);
    const single = heavyOcrDocs.length === 1 ? heavyOcrDocs[0] : null;
    notices.push({
      id: "heavy-ocr-scans",
      kind: "heavy_ocr",
      severity: "tip",
      title:
        single
          ? `Bud OCR'd ${single.ocrPages} of ${single.totalPages} scanned pages`
          : `Bud OCR'd ${totalOcrPages} scanned pages across ${heavyOcrDocs.length} documents`,
      body: single
        ? `${single.doc.name} is mostly scanned images. Always double-check exact numbers, fees, and dates on the highlighted source page.`
        : `${summarizeNames(heavyOcrDocs.map(({ doc }) => doc.name))} ${heavyOcrDocs.length === 1 ? "was" : "were"} mostly scanned images. Always double-check exact numbers, fees, and dates on the highlighted source page.`,
      actionLabel: "Inspect in Documents",
      actionHref: "/documents",
      documentIds: heavyOcrDocs.map(({ doc }) => doc.id)
    });
  }

  // 4. Single ready document (suggest uploading separate governing PDFs if any exist)
  if (readyDocs.length === 1 && !hasInFlightDocs) {
    const onlyDoc = readyDocs[0];
    notices.push({
      id: "single-document",
      kind: "single_document",
      severity: "tip",
      title: "Only 1 governing document is indexed",
      body: `Bud is currently answering only from ${onlyDoc.name}. If your community keeps separate Amendments, Bylaws, or Rules & Regulations in other PDFs, upload them so answers stay complete.`,
      actionLabel: "Upload documents",
      actionHref: "/documents",
      documentIds: [onlyDoc.id]
    });
  }

  return notices;
}
