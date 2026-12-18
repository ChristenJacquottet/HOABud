import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import type { TextBox } from "@/lib/documents/highlight";
import type { PageText } from "@/lib/ingestion/chunking";
import { ocrPdfPages, isOcrConfigured } from "@/lib/ingestion/ocr";

/** Pages with less extractable text than this are treated as scanned images. */
const MIN_TEXT_CHARS_PER_PAGE = 40;

export type ExtractedPageLayout = {
  pageNumber: number;
  source: "text_layer" | "ocr";
  lines: TextBox[];
};

export type ParsedPdf = {
  pages: PageText[];
  pageLayouts: ExtractedPageLayout[];
  totalPages: number;
  textLayerPages: number;
  ocrPages: number;
  /** Scanned pages that could not be read because OCR is not configured. */
  unreadablePages: number;
};

type PdfTextItem = {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
};

/**
 * Extracts normalized [0..1] top-left text boxes for born-digital PDF pages so
 * citation highlights work immediately without waiting on client OCR.
 */
async function extractPageTextBoxes(
  pdf: Awaited<ReturnType<typeof getDocumentProxy>>,
  pageNumbers: number[]
): Promise<ExtractedPageLayout[]> {
  const layouts: ExtractedPageLayout[] = [];

  for (const pageNumber of pageNumbers) {
    try {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const boxes: TextBox[] = [];

      for (const raw of content.items as PdfTextItem[]) {
        const text = (raw.str ?? "").trim();
        if (!text || !raw.transform || raw.transform.length < 6) continue;
        const [, , , scaleY, tx, ty] = raw.transform;
        const height = Math.max(Math.abs(raw.height ?? 0), Math.abs(scaleY), 8);
        const width = Math.max(raw.width ?? 0, text.length * height * 0.45);
        // Convert PDF bottom-left origin to top-left normalized [0..1] coordinates.
        const x = Math.max(0, Math.min(1, tx / viewport.width));
        const y = Math.max(0, Math.min(1, 1 - (ty + height * 0.85) / viewport.height));
        const w = Math.max(0.005, Math.min(1 - x, width / viewport.width));
        const h = Math.max(0.008, Math.min(1 - y, (height * 1.15) / viewport.height));
        boxes.push({ text, x, y, w, h });
      }

      if (boxes.length) {
        layouts.push({ pageNumber, source: "text_layer", lines: boxes });
      }
    } catch {
      // Non-fatal: the browser viewer can still extract text layer on demand.
    }
  }

  return layouts;
}

export async function extractTextLayer(buffer: Uint8Array) {
  const pdf = await getDocumentProxy(buffer);
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  const pages = text.map((pageText, index) => ({ pageNumber: index + 1, text: pageText ?? "" }));
  const textLayerPageNumbers = pages
    .filter((page) => page.text.replace(/\s+/g, "").length >= MIN_TEXT_CHARS_PER_PAGE)
    .map((page) => page.pageNumber);
  const pageLayouts = await extractPageTextBoxes(pdf, textLayerPageNumbers);
  return { totalPages, pages, pageLayouts };
}

/**
 * Reads every page of a PDF. Born-digital pages use the embedded text layer
 * (free, fast); pages without usable text go to OCR when a provider is set.
 *
 * `sourceUrl` is a short-lived signed URL for the same file, which lets the OCR
 * provider fetch it directly instead of receiving a base64 upload.
 */
export async function parsePdf({
  buffer,
  sourceUrl,
  beforeOcr
}: {
  buffer: Uint8Array;
  sourceUrl?: string;
  beforeOcr?: (scannedPages: number) => Promise<void> | void;
}): Promise<ParsedPdf> {
  // pdf.js may transfer (detach) the buffer it is given, so pass a copy.
  const { totalPages, pages, pageLayouts } = await extractTextLayer(buffer.slice());

  const scannedPageNumbers = pages
    .filter((page) => page.text.replace(/\s+/g, "").length < MIN_TEXT_CHARS_PER_PAGE)
    .map((page) => page.pageNumber);

  if (!scannedPageNumbers.length) {
    return { pages, pageLayouts, totalPages, textLayerPages: totalPages, ocrPages: 0, unreadablePages: 0 };
  }

  if (!isOcrConfigured()) {
    const readable = pages.filter((page) => !scannedPageNumbers.includes(page.pageNumber));
    return {
      pages: readable,
      pageLayouts,
      totalPages,
      textLayerPages: readable.length,
      ocrPages: 0,
      unreadablePages: scannedPageNumbers.length
    };
  }

  await beforeOcr?.(scannedPageNumbers.length);

  const ocrResults = await ocrPdfPages({ buffer, sourceUrl, pageNumbers: scannedPageNumbers });
  const ocrByPage = new Map(ocrResults.map((page) => [page.pageNumber, page.text]));

  const merged = pages.map((page) =>
    ocrByPage.has(page.pageNumber) ? { pageNumber: page.pageNumber, text: ocrByPage.get(page.pageNumber) ?? "" } : page
  );

  return {
    pages: merged,
    pageLayouts,
    totalPages,
    textLayerPages: totalPages - scannedPageNumbers.length,
    ocrPages: ocrResults.length,
    unreadablePages: 0
  };
}
