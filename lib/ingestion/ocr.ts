import "server-only";
import { z } from "zod";
import { env } from "@/lib/env";
import type { PageText } from "@/lib/ingestion/chunking";

/**
 * OCR for scanned pages via Mistral's Document AI OCR endpoint
 * (https://docs.mistral.ai/capabilities/document_ai/basic_ocr).
 * Kept behind this small interface so the provider can be swapped.
 */

const MISTRAL_OCR_URL = "https://api.mistral.ai/v1/ocr";
const OCR_TIMEOUT_MS = 240_000;

const ocrResponseSchema = z.object({
  pages: z.array(
    z.object({
      index: z.number().int().nonnegative(),
      markdown: z.string().default("")
    })
  )
});

export function isOcrConfigured() {
  return Boolean(env.MISTRAL_API_KEY);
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

export async function ocrPdfPages({
  buffer,
  sourceUrl,
  pageNumbers
}: {
  buffer: Uint8Array;
  sourceUrl?: string;
  /** 1-based page numbers to OCR. */
  pageNumbers: number[];
}): Promise<PageText[]> {
  if (!env.MISTRAL_API_KEY) {
    throw new Error("MISTRAL_API_KEY is not configured.");
  }
  if (!pageNumbers.length) return [];

  // Signed Storage URLs let Mistral fetch the file itself. Local Supabase URLs
  // are not reachable from the internet, so fall back to an inline data URL.
  const documentUrl = isPubliclyReachable(sourceUrl)
    ? sourceUrl
    : `data:application/pdf;base64,${Buffer.from(buffer).toString("base64")}`;

  const response = await fetch(MISTRAL_OCR_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.MISTRAL_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: env.MISTRAL_OCR_MODEL,
      document: { type: "document_url", document_url: documentUrl },
      pages: pageNumbers.map((pageNumber) => pageNumber - 1),
      include_image_base64: false
    }),
    signal: AbortSignal.timeout(OCR_TIMEOUT_MS)
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`OCR request failed (HTTP ${response.status}): ${detail}`);
  }

  const parsed = ocrResponseSchema.parse(await response.json());
  return parsed.pages.map((page) => ({
    pageNumber: page.index + 1,
    text: cleanMarkdown(page.markdown)
  }));
}
