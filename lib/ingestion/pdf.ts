import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import type { PageText } from "@/lib/ingestion/chunking";
import { ocrPdfPages, isOcrConfigured } from "@/lib/ingestion/ocr";

/** Pages with less extractable text than this are treated as scanned images. */
const MIN_TEXT_CHARS_PER_PAGE = 40;

export type ParsedPdf = {
  pages: PageText[];
  totalPages: number;
  textLayerPages: number;
  ocrPages: number;
  /** Scanned pages that could not be read because OCR is not configured. */
  unreadablePages: number;
};

export async function extractTextLayer(buffer: Uint8Array) {
  const pdf = await getDocumentProxy(buffer);
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  return {
    totalPages,
    pages: text.map((pageText, index) => ({ pageNumber: index + 1, text: pageText ?? "" }))
  };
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
  sourceUrl
}: {
  buffer: Uint8Array;
  sourceUrl?: string;
}): Promise<ParsedPdf> {
  // pdf.js may transfer (detach) the buffer it is given, so pass a copy.
  const { totalPages, pages } = await extractTextLayer(buffer.slice());

  const scannedPageNumbers = pages
    .filter((page) => page.text.replace(/\s+/g, "").length < MIN_TEXT_CHARS_PER_PAGE)
    .map((page) => page.pageNumber);

  if (!scannedPageNumbers.length) {
    return { pages, totalPages, textLayerPages: totalPages, ocrPages: 0, unreadablePages: 0 };
  }

  if (!isOcrConfigured()) {
    const readable = pages.filter((page) => !scannedPageNumbers.includes(page.pageNumber));
    return {
      pages: readable,
      totalPages,
      textLayerPages: readable.length,
      ocrPages: 0,
      unreadablePages: scannedPageNumbers.length
    };
  }

  const ocrResults = await ocrPdfPages({ buffer, sourceUrl, pageNumbers: scannedPageNumbers });
  const ocrByPage = new Map(ocrResults.map((page) => [page.pageNumber, page.text]));

  const merged = pages.map((page) =>
    ocrByPage.has(page.pageNumber) ? { pageNumber: page.pageNumber, text: ocrByPage.get(page.pageNumber) ?? "" } : page
  );

  return {
    pages: merged,
    totalPages,
    textLayerPages: totalPages - scannedPageNumbers.length,
    ocrPages: ocrResults.length,
    unreadablePages: 0
  };
}
