import "server-only";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { PDFDocument } from "pdf-lib";
import { z } from "zod";
import { env } from "@/lib/env";
import type { PageText } from "@/lib/ingestion/chunking";

/**
 * OCR for scanned PDF pages.
 *
 * - `mistral` (recommended): Mistral Document AI OCR. Purpose-built, page
 *   indexed markdown, ~$2-4 per 1,000 pages.
 *   https://docs.mistral.ai/capabilities/document_ai/basic_ocr
 * - `openai` (fallback): sends small page batches to a vision-capable chat
 *   model and asks for a verbatim transcription. Works with the OpenAI key the
 *   app already needs.
 *
 * `HOABUD_OCR_PROVIDER=auto` picks Mistral when MISTRAL_API_KEY is set, and
 * automatically falls back to OpenAI if Mistral rejects the request for
 * billing/auth (HTTP 401/402/403).
 */

export type OcrProvider = "mistral" | "openai";

export function activeOcrProvider(): OcrProvider | null {
  const setting = env.HOABUD_OCR_PROVIDER;
  if (setting === "none") return null;
  if (setting === "mistral") return env.MISTRAL_API_KEY ? "mistral" : null;
  if (setting === "openai") return env.OPENAI_API_KEY ? "openai" : null;
  if (env.MISTRAL_API_KEY) return "mistral";
  if (env.OPENAI_API_KEY) return "openai";
  return null;
}

export function isOcrConfigured() {
  return activeOcrProvider() !== null;
}

class MistralBillingOrAuthError extends Error {}

export async function ocrPdfPages(args: {
  buffer: Uint8Array;
  sourceUrl?: string;
  /** 1-based page numbers to OCR. */
  pageNumbers: number[];
}): Promise<PageText[]> {
  if (!args.pageNumbers.length) return [];

  const provider = activeOcrProvider();
  if (provider === "mistral") {
    try {
      return await mistralOcr(args);
    } catch (error) {
      if (
        error instanceof MistralBillingOrAuthError &&
        env.HOABUD_OCR_PROVIDER === "auto" &&
        env.OPENAI_API_KEY
      ) {
        console.warn("[ocr] Mistral unavailable, falling back to OpenAI OCR:", error.message);
        return openAiOcr(args);
      }
      throw error;
    }
  }
  if (provider === "openai") return openAiOcr(args);
  throw new Error("No OCR provider is configured.");
}

// ---------------------------------------------------------------------------
// Mistral

const MISTRAL_OCR_URL = "https://api.mistral.ai/v1/ocr";
const MISTRAL_OCR_BATCH_SIZE = 25;
const MISTRAL_OCR_CONCURRENCY = 2;
const MISTRAL_BATCH_TIMEOUT_MS = 120_000;

const mistralResponseSchema = z.object({
  pages: z.array(
    z.object({
      index: z.number().int().nonnegative(),
      markdown: z.string().default("")
    })
  )
});

function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    batches.push(items.slice(index, index + size));
  }
  return batches;
}

async function mapWithConcurrency<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await fn(items[index]);
      }
    })
  );
  return results;
}

function isPubliclyReachable(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const { protocol, hostname } = new URL(url);
    return (
      protocol === "https:" &&
      hostname !== "localhost" &&
      !hostname.startsWith("127.") &&
      !hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}

/** Strips markdown image placeholders that OCR emits for figures. */
function cleanMarkdown(markdown: string) {
  return markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, "").trim();
}

async function mistralOcrBatch({
  documentUrl,
  pageNumbers
}: {
  documentUrl: string;
  pageNumbers: number[];
}): Promise<PageText[]> {
  const zeroBasedPages = pageNumbers.map((pageNumber) => pageNumber - 1);
  const requestedPages = new Set(pageNumbers);
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }

    const response = await fetch(MISTRAL_OCR_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.MISTRAL_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: env.MISTRAL_OCR_MODEL,
        document: { type: "document_url", document_url: documentUrl },
        pages: zeroBasedPages,
        include_image_base64: false
      }),
      signal: AbortSignal.timeout(MISTRAL_BATCH_TIMEOUT_MS)
    });

    if (response.ok) {
      const parsed = mistralResponseSchema.parse(await response.json());
      return parsed.pages.map((page, position) => {
        const oneBasedFromIndex = page.index + 1;
        // Keep exact 1-based PDF page alignment from Mistral's document index.
        const pageNumber = requestedPages.has(oneBasedFromIndex)
          ? oneBasedFromIndex
          : (pageNumbers[position] ?? oneBasedFromIndex);
        return { pageNumber, text: cleanMarkdown(page.markdown) };
      });
    }

    const detail = (await response.text()).slice(0, 300);
    if (response.status === 401 || response.status === 402 || response.status === 403) {
      throw new MistralBillingOrAuthError(`OCR request failed (HTTP ${response.status}): ${detail}`);
    }

    lastError = new Error(`OCR request failed (HTTP ${response.status}): ${detail}`);
    if (response.status !== 429 && response.status < 500) {
      throw lastError;
    }
  }

  throw lastError ?? new Error("OCR request failed.");
}

async function mistralOcr({
  buffer,
  sourceUrl,
  pageNumbers
}: {
  buffer: Uint8Array;
  sourceUrl?: string;
  pageNumbers: number[];
}): Promise<PageText[]> {
  if (!pageNumbers.length) return [];

  // Signed Storage URLs let Mistral fetch the file itself. Local Supabase URLs
  // are not reachable from the internet, so fall back to an inline data URL.
  const documentUrl = isPubliclyReachable(sourceUrl)
    ? sourceUrl
    : `data:application/pdf;base64,${Buffer.from(buffer).toString("base64")}`;

  const batches = chunkArray(pageNumbers, MISTRAL_OCR_BATCH_SIZE);
  const batchResults = await mapWithConcurrency(batches, MISTRAL_OCR_CONCURRENCY, (batch) =>
    mistralOcrBatch({ documentUrl, pageNumbers: batch })
  );

  return batchResults.flat().sort((a, b) => a.pageNumber - b.pageNumber);
}

// ---------------------------------------------------------------------------
// OpenAI fallback

// Process 1 page per request so the vision model can never swap, merge, or
// miscount page boundaries inside a multi-page batch.
const OPENAI_CONCURRENCY = 16;
const OPENAI_PAGE_TIMEOUT_MS = 45_000;
const OPENAI_MAX_OUTPUT_TOKENS = 2500;

const TRANSCRIBE_SINGLE_PAGE_PROMPT = [
  "This PDF contains a single scanned page from an HOA governing document.",
  "Transcribe the full text of this page verbatim.",
  "Keep headings, article/section numbers, lists, and table rows.",
  "Do not repeat blank lines, underscores, or filler characters.",
  "Do not summarize, translate, correct, or add commentary. Write [illegible] for unreadable text and [blank] if the page is empty."
].join("\n");

async function sliceSinglePagePdf(source: PDFDocument, pageNumber: number) {
  const out = await PDFDocument.create();
  const [copied] = await out.copyPages(source, [pageNumber - 1]);
  out.addPage(copied);
  return out.save();
}

async function transcribeSinglePage(
  openai: ReturnType<typeof createOpenAI>,
  pdf: Uint8Array,
  pageNumber: number
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { text } = await generateText({
        model: openai(env.OPENAI_OCR_MODEL),
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: TRANSCRIBE_SINGLE_PAGE_PROMPT },
              { type: "file", data: pdf, mediaType: "application/pdf", filename: `page-${pageNumber}.pdf` }
            ]
          }
        ],
        temperature: 0,
        maxOutputTokens: OPENAI_MAX_OUTPUT_TOKENS,
        maxRetries: 1,
        abortSignal: AbortSignal.timeout(OPENAI_PAGE_TIMEOUT_MS)
      });
      const cleaned = text.trim();
      return cleaned === "[blank]" ? "" : cleaned;
    } catch (error) {
      lastError = error;
    }
  }
  console.warn(`[ocr] OpenAI page ${pageNumber} failed after retry:`, lastError instanceof Error ? lastError.message : lastError);
  return "";
}

async function openAiOcr({ buffer, pageNumbers }: { buffer: Uint8Array; pageNumbers: number[] }) {
  const openai = createOpenAI({ apiKey: env.OPENAI_API_KEY });
  const source = await PDFDocument.load(buffer, { ignoreEncryption: true });

  return mapWithConcurrency(pageNumbers, OPENAI_CONCURRENCY, async (pageNumber) => {
    const pdf = await sliceSinglePagePdf(source, pageNumber);
    const text = await transcribeSinglePage(openai, pdf, pageNumber);
    return { pageNumber, text };
  });
}
