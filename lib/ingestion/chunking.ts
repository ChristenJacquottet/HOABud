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

/**
 * Length of the next chunk starting at `start`, ending at a paragraph,
 * sentence or word boundary when possible.
 */
function nextChunkLength(text: string, start: number, maxLength: number): number {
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
 * Splits page-tagged text into overlapping chunks. Chunks never cross a page
 * break, so every citation points at the exact page its text came from (a
 * chunk spanning pages 1-3 used to open page 1 even when the answer was on 2).
 */
export function chunkPages(pages: PageText[], options: ChunkOptions = {}): TextChunk[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const overlap = options.overlap ?? DEFAULT_CHUNK_OVERLAP;
  if (chunkSize <= overlap) {
    throw new Error("chunkSize must be greater than overlap");
  }

  const chunks: TextChunk[] = [];

  for (const page of pages) {
    const text = normalizeText(page.text);
    let cursor = 0;

    while (cursor < text.length) {
      const length = nextChunkLength(text, cursor, chunkSize);
      const content = text.slice(cursor, cursor + length).trim();

      if (content) {
        chunks.push({
          content,
          chunkIndex: chunks.length,
          pageStart: page.pageNumber,
          pageEnd: page.pageNumber,
          tokenEstimate: estimateTokens(content)
        });
      }

      if (cursor + length >= text.length) break;
      cursor += Math.max(length - overlap, 1);
    }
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
