export type PageText = {
  /** 1-based page number in the source PDF. */
  pageNumber: number;
  text: string;
};

export type TextChunk = {
  content: string;
  chunkIndex: number;
  pageStart: number | null;
  pageEnd: number | null;
  tokenEstimate: number;
};

type ChunkOptions = {
  chunkSize?: number;
  overlap?: number;
};

export const DEFAULT_CHUNK_SIZE = 1400;
export const DEFAULT_CHUNK_OVERLAP = 220;

const PAGE_SEPARATOR = "\n\n";

export function normalizeText(text: string) {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function estimateTokens(text: string) {
  return Math.ceil(text.length / 4);
}

/** Length of the next chunk starting at `start`, preferring natural boundaries. */
function nextChunkLength(text: string, start: number, maxLength: number) {
  if (text.length - start <= maxLength) return text.length - start;

  const window = text.slice(start, start + maxLength);
  const boundary = Math.max(
    window.lastIndexOf("\n\n"),
    window.lastIndexOf(". "),
    window.lastIndexOf("; "),
    window.lastIndexOf(" ")
  );

  return boundary > maxLength * 0.5 ? boundary + 1 : maxLength;
}

/**
 * Splits page-tagged text into overlapping chunks and records which pages each
 * chunk spans, so answers can cite page numbers.
 */
export function chunkPages(pages: PageText[], options: ChunkOptions = {}): TextChunk[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const overlap = options.overlap ?? DEFAULT_CHUNK_OVERLAP;
  if (chunkSize <= overlap) {
    throw new Error("chunkSize must be greater than overlap");
  }

  // Concatenate pages while remembering the character offset where each starts.
  const pageStarts: { offset: number; pageNumber: number }[] = [];
  let combined = "";
  for (const page of pages) {
    const text = normalizeText(page.text);
    if (!text) continue;
    if (combined) combined += PAGE_SEPARATOR;
    pageStarts.push({ offset: combined.length, pageNumber: page.pageNumber });
    combined += text;
  }

  if (!combined) return [];

  const pageAt = (offset: number) => {
    let page = pageStarts[0].pageNumber;
    for (const start of pageStarts) {
      if (start.offset > offset) break;
      page = start.pageNumber;
    }
    return page;
  };

  const chunks: TextChunk[] = [];
  let cursor = 0;

  while (cursor < combined.length) {
    const length = nextChunkLength(combined, cursor, chunkSize);
    const raw = combined.slice(cursor, cursor + length);
    const leading = raw.length - raw.trimStart().length;
    const content = raw.trim();

    if (content) {
      const start = cursor + leading;
      chunks.push({
        content,
        chunkIndex: chunks.length,
        pageStart: pageAt(start),
        pageEnd: pageAt(start + content.length - 1),
        tokenEstimate: estimateTokens(content)
      });
    }

    if (cursor + length >= combined.length) break;
    cursor += Math.max(length - overlap, 1);
  }

  return chunks;
}

/** Convenience wrapper for text without page information. */
export function chunkDocumentText(text: string, options: ChunkOptions = {}): TextChunk[] {
  return chunkPages([{ pageNumber: 1, text }], options).map((chunk) => ({
    ...chunk,
    pageStart: null,
    pageEnd: null
  }));
}
