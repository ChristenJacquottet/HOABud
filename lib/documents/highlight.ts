/**
 * Pure text-to-bounding-box passage matcher for both born-digital PDF text
 * layers and OCR word/line layouts. Coordinates are normalized [0..1] relative
 * to the top-left corner of the page.
 */

export type TextBox = {
  text: string;
  /** Normalized left coordinate [0..1]. */
  x: number;
  /** Normalized top coordinate [0..1]. */
  y: number;
  /** Normalized width [0..1]. */
  w: number;
  /** Normalized height [0..1]. */
  h: number;
};

export type HighlightRect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

type TokenBox = {
  norm: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

/** Normalize a token tolerating common punctuation and OCR confusions. */
export function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

/** Fuzzy similarity [0..1] between two normalized tokens (handles OCR typos like l/1, 0/o, rn/m). */
function tokenSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;

  // Normalize common OCR visual confusions before edit-distance comparison.
  const fold = (s: string) => s.replace(/1|l|i/g, "l").replace(/0|o/g, "o").replace(/rn/g, "m");
  const fa = fold(a);
  const fb = fold(b);
  if (fa === fb) return 0.95;

  if (Math.min(fa.length, fb.length) <= 2) return 0;
  if (fa.includes(fb) || fb.includes(fa)) {
    return (Math.min(fa.length, fb.length) / Math.max(fa.length, fb.length)) * 0.9;
  }

  // Bounded Levenshtein distance for short/medium words.
  const maxLen = Math.max(fa.length, fb.length);
  if (Math.abs(fa.length - fb.length) > Math.ceil(maxLen * 0.4)) return 0;

  const prev = new Array<number>(fb.length + 1);
  const curr = new Array<number>(fb.length + 1);
  for (let j = 0; j <= fb.length; j += 1) prev[j] = j;
  for (let i = 1; i <= fa.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= fb.length; j += 1) {
      const cost = fa[i - 1] === fb[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= fb.length; j += 1) prev[j] = curr[j];
  }

  const dist = prev[fb.length];
  const sim = 1 - dist / maxLen;
  return sim >= 0.65 ? sim : 0;
}

/** Expand line/phrase boxes into word-level boxes by horizontal character-width interpolation. */
function tokenizeBoxes(boxes: TextBox[]): TokenBox[] {
  const tokens: TokenBox[] = [];
  for (const box of boxes) {
    const text = box.text.trim();
    if (!text) continue;
    const parts = text.split(/\s+/);
    if (parts.length === 1) {
      const norm = normalizeToken(parts[0]);
      if (norm) tokens.push({ norm, x: box.x, y: box.y, w: box.w, h: box.h });
      continue;
    }

    const totalChars = Math.max(1, text.length);
    let offset = 0;
    for (const part of parts) {
      const idx = text.indexOf(part, offset);
      const startFrac = (idx >= 0 ? idx : offset) / totalChars;
      const widthFrac = part.length / totalChars;
      offset = (idx >= 0 ? idx : offset) + part.length;

      const norm = normalizeToken(part);
      if (!norm) continue;
      tokens.push({
        norm,
        x: box.x + box.w * startFrac,
        y: box.y,
        w: Math.max(0.005, box.w * widthFrac),
        h: box.h
      });
    }
  }
  return tokens;
}

function tokenizeQuery(text: string): string[] {
  // Rejoin hyphenated line breaks ("forty-\neight" -> "fortyeight" / "forty eight").
  const cleaned = text.replace(/-\s*\n\s*/g, "");
  return cleaned
    .split(/\s+/)
    .map(normalizeToken)
    .filter((token) => token.length > 0);
}

/** Merge matched word boxes sitting on the same visual line into crisp highlighter strips. */
function mergeLineRects(tokens: TokenBox[]): HighlightRect[] {
  if (!tokens.length) return [];

  // Sort top-to-bottom, left-to-right within tolerance.
  const sorted = [...tokens].sort((a, b) => {
    const dy = a.y - b.y;
    const tol = Math.max(a.h, b.h) * 0.55;
    return Math.abs(dy) <= tol ? a.x - b.x : dy;
  });

  const merged: HighlightRect[] = [];
  for (const t of sorted) {
    const last = merged[merged.length - 1];
    if (last) {
      const sameLine = Math.abs(t.y - last.y) <= Math.max(t.h, last.h) * 0.65;
      const horizontalGap = t.x - (last.x + last.w);
      if (sameLine && horizontalGap <= 0.14) {
        const minX = Math.min(last.x, t.x);
        const minY = Math.min(last.y, t.y);
        const maxX = Math.max(last.x + last.w, t.x + t.w);
        const maxY = Math.max(last.y + last.h, t.y + t.h);
        last.x = minX;
        last.y = minY;
        last.w = maxX - minX;
        last.h = maxY - minY;
        continue;
      }
    }
    merged.push({ x: t.x, y: t.y, w: t.w, h: t.h });
  }

  // Slight padding so highlight sits comfortably around glyphs, clamped to [0..1].
  return merged.map((r) => {
    const padX = 0.004;
    const padY = 0.0025;
    const x = Math.max(0, r.x - padX);
    const y = Math.max(0, r.y - padY);
    const x2 = Math.min(1, r.x + r.w + padX);
    const y2 = Math.min(1, r.y + r.h + padY);
    return { x, y, w: Math.max(0.01, x2 - x), h: Math.max(0.008, y2 - y) };
  });
}

/**
 * Align a sequence of query tokens to the best contiguous span in `pageTokens`.
 * Uses ordered greedy alignment inside candidate anchor windows so OCR
 * insertions/deletions do not break the match.
 */
function alignBestSpan(pageTokens: TokenBox[], queryTokens: string[]): { score: number; span: TokenBox[] } {
  if (!pageTokens.length || !queryTokens.length) return { score: 0, span: [] };

  // Build inverted index of candidate start anchors (use distinctive tokens first).
  const candidateStarts = new Set<number>();
  const sampleStep = Math.max(1, Math.floor(queryTokens.length / 8));
  for (let qi = 0; qi < queryTokens.length; qi += sampleStep) {
    const qt = queryTokens[qi];
    if (qt.length < 3 && queryTokens.length > 3) continue;
    for (let pi = 0; pi < pageTokens.length; pi += 1) {
      if (tokenSimilarity(pageTokens[pi].norm, qt) >= 0.78) {
        candidateStarts.add(Math.max(0, pi - qi - 2));
      }
    }
  }

  // Fallback: scan every start if the page is small and no anchor hit.
  if (!candidateStarts.size && pageTokens.length <= 400) {
    for (let pi = 0; pi < pageTokens.length; pi += 2) candidateStarts.add(pi);
  }

  let bestScore = 0;
  let bestSpan: TokenBox[] = [];
  const maxWindow = Math.ceil(queryTokens.length * 1.45) + 4;

  for (const start of candidateStarts) {
    const end = Math.min(pageTokens.length, start + maxWindow);
    let pi = start;
    let matchedWeight = 0;
    let firstHit = -1;
    let lastHit = -1;

    for (let qi = 0; qi < queryTokens.length && pi < end; qi += 1) {
      const qt = queryTokens[qi];
      let bestLocalSim = 0;
      let bestLocalIdx = -1;
      const lookahead = Math.min(end, pi + 5);
      for (let k = pi; k < lookahead; k += 1) {
        const sim = tokenSimilarity(pageTokens[k].norm, qt);
        if (sim > bestLocalSim) {
          bestLocalSim = sim;
          bestLocalIdx = k;
          if (sim === 1) break;
        }
      }
      if (bestLocalIdx >= 0 && bestLocalSim >= 0.7) {
        matchedWeight += bestLocalSim;
        if (firstHit === -1) firstHit = bestLocalIdx;
        lastHit = bestLocalIdx;
        pi = bestLocalIdx + 1;
      }
    }

    if (firstHit === -1 || lastHit === -1) continue;
    const coverage = matchedWeight / queryTokens.length;
    const spanLen = lastHit - firstHit + 1;
    const tightness = Math.min(1, queryTokens.length / Math.max(1, spanLen));
    const score = coverage * 0.8 + tightness * 0.2;

    if (score > bestScore && coverage >= 0.42) {
      bestScore = score;
      bestSpan = pageTokens.slice(firstHit, lastHit + 1);
    }
  }

  return { score: bestScore, span: bestSpan };
}

/** Extract candidate passages (verbatim quotes first, then distinct sentences) in priority order. */
export function extractSearchPassages(quote?: string | null, chunkText?: string | null): string[] {
  const candidates: string[] = [];

  if (quote?.trim()) {
    const cleanedQuote = quote.replace(/^[>\s"“”']+|[.\s"“”']+$/g, "").trim();
    if (cleanedQuote.length >= 8) candidates.push(cleanedQuote);
    // Also add sentence slices in case the quote spans an ellipsis ("...").
    for (const piece of cleanedQuote.split(/\.\.\.|…/)) {
      const trimmed = piece.trim();
      if (trimmed.length >= 16 && trimmed !== cleanedQuote) candidates.push(trimmed);
    }
  }

  if (chunkText?.trim()) {
    const normalized = chunkText.replace(/\s+/g, " ").trim();
    if (normalized.length <= 280) {
      candidates.push(normalized);
    } else {
      // Try representative sentences from the chunk (first 240 chars and longest substantive sentences).
      const sentences = normalized
        .split(/(?<=[.;])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 25);
      for (const s of sentences.slice(0, 6)) {
        candidates.push(s.slice(0, 260));
      }
      candidates.push(normalized.slice(0, 240));
    }
  }

  return candidates;
}

/**
 * Finds the best bounding-box highlight rectangles on a page for a cited quote
 * (and/or fallback chunk text). Returns normalized [0..1] rectangles ready to
 * overlay on top of the rendered PDF canvas.
 */
export function findHighlightBoxes(
  boxes: TextBox[],
  options: { quote?: string | null; chunkText?: string | null }
): HighlightRect[] {
  const pageTokens = tokenizeBoxes(boxes);
  if (!pageTokens.length) return [];

  const passages = extractSearchPassages(options.quote, options.chunkText);
  if (!passages.length) return [];

  let best: { score: number; span: TokenBox[] } = { score: 0, span: [] };

  for (let i = 0; i < passages.length; i += 1) {
    const qTokens = tokenizeQuery(passages[i]);
    if (qTokens.length < 3) continue;
    // Cap super long queries to keep alignment sharp and fast.
    const clipped = qTokens.slice(0, 48);
    const result = alignBestSpan(pageTokens, clipped);
    if (result.score > best.score) {
      best = result;
    }
    // Strong hit on a primary quote — stop early so we highlight the exact quote!
    if (i === 0 && best.score >= 0.72) break;
  }

  return mergeLineRects(best.span);
}

const INLINE_CITATION_RE = /\[S\d+(?:\s*[,;]\s*(?:S\d+|(?:pdf\s*)?p(?:age|\.)?\s*\d+))*\]/gi;

function cleanQuotedText(raw: string) {
  return raw
    .replace(INLINE_CITATION_RE, "")
    .replace(/^[\s"“”'•*-]+|[\s"“”'.]+$/g, "")
    .trim();
}

/** Extract verbatim blockquotes (and quoted phrases) from an assistant markdown message. */
export function extractAnswerQuotes(markdown: string): string[] {
  const quotes: string[] = [];
  const pushUnique = (raw: string) => {
    const cleaned = cleanQuotedText(raw);
    if (cleaned.length >= 12 && !quotes.includes(cleaned)) {
      quotes.push(cleaned);
    }
  };

  // 1. Markdown blockquotes (`> ...`)
  const lines = markdown.split("\n");
  let current: string[] = [];
  for (const line of lines) {
    const match = line.match(/^\s*>\s?(.*)$/);
    if (match) {
      current.push(match[1].trim());
    } else if (current.length) {
      pushUnique(current.join(" "));
      current = [];
    }
  }
  if (current.length) pushUnique(current.join(" "));

  // 2. Inline double-quoted phrases of 20+ chars
  for (const match of markdown.matchAll(/["“]([^"”]{20,280})["”]/g)) {
    pushUnique(match[1]);
  }

  return quotes;
}

/**
 * Picks the quote or claim in an answer that specifically cites `label` (e.g. "S4"),
 * falling back to the primary blockquote when there is only one quote in the answer.
 */
export function extractQuoteForLabel(markdown: string, label?: string | null): string | null {
  if (label) {
    const labelRe = new RegExp(`\\[${label}\\b[^\\]]*\\]`, "i");

    // 1. Prefer a markdown blockquote that explicitly cites this label.
    const lines = markdown.split("\n");
    let current: string[] = [];
    const blockquotes: string[] = [];
    for (const line of lines) {
      const match = line.match(/^\s*>\s?(.*)$/);
      if (match) {
        current.push(match[1].trim());
      } else if (current.length) {
        blockquotes.push(current.join(" "));
        current = [];
      }
    }
    if (current.length) blockquotes.push(current.join(" "));

    for (const bq of blockquotes) {
      if (labelRe.test(bq)) {
        const cleaned = cleanQuotedText(bq);
        if (cleaned.length >= 12) return cleaned;
      }
    }

    // 2. Next prefer a line/bullet that cites this label (especially any quoted text on it).
    for (const line of lines) {
      if (!labelRe.test(line)) continue;
      const inlineQuote = line.match(/["“]([^"”]{16,280})["”]/);
      if (inlineQuote) {
        const cleaned = cleanQuotedText(inlineQuote[1]);
        if (cleaned.length >= 12) return cleaned;
      }
      const cleaned = cleanQuotedText(line.replace(/^\s*(?:[-*•]|\d+\.)\s*/, ""));
      if (cleaned.length >= 20) return cleaned;
    }
  }

  return extractAnswerQuotes(markdown)[0] ?? null;
}
