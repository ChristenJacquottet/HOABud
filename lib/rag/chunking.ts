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

const DEFAULT_CHUNK_SIZE = 1400;
const DEFAULT_OVERLAP = 220;

function normalizeText(text: string) {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function estimateTokens(text: string) {
  return Math.ceil(text.length / 4);
}

function splitAtBoundary(text: string, maxLength: number) {
  if (text.length <= maxLength) return text;

  const window = text.slice(0, maxLength);
  const boundary = Math.max(
    window.lastIndexOf("\n\n"),
    window.lastIndexOf(". "),
    window.lastIndexOf("; "),
    window.lastIndexOf(" ")
  );

  return window.slice(0, boundary > maxLength * 0.5 ? boundary + 1 : maxLength).trim();
}

export function chunkDocumentText(text: string, options: ChunkOptions = {}): TextChunk[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const overlap = options.overlap ?? DEFAULT_OVERLAP;
  const normalized = normalizeText(text);

  if (!normalized) return [];
  if (chunkSize <= overlap) {
    throw new Error("chunkSize must be greater than overlap");
  }

  const chunks: TextChunk[] = [];
  let cursor = 0;

  while (cursor < normalized.length) {
    const remaining = normalized.slice(cursor);
    const content = splitAtBoundary(remaining, chunkSize);
    if (!content) break;

    chunks.push({
      content,
      chunkIndex: chunks.length,
      pageStart: null,
      pageEnd: null,
      tokenEstimate: estimateTokens(content)
    });

    cursor += Math.max(content.length - overlap, 1);
  }

  return chunks;
}
