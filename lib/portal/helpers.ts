import { z } from "zod";
import type { AccessState } from "../billing/plans.ts";
import type { DocumentType } from "../documents/doc-types.ts";

export const PORTAL_DISCLAIMER =
  "Informational only — not legal advice. Verify important rules with your board or manager.";

export const DEFAULT_BRAND_COLOR = "#4198CE";

export const DEFAULT_PORTAL_WELCOME =
  "Ask a question about this community's published governing documents. Every answer cites the source document and page.";

export const PORTAL_SUGGESTED_QUESTIONS = [
  "What are the guest parking rules?",
  "Are pets allowed and are there any restrictions?",
  "What are the rules for renting or short-term leasing?",
  "Do I need approval before making exterior changes?"
] as const;

export const PORTAL_SLUG_MIN_LENGTH = 3;
export const PORTAL_SLUG_MAX_LENGTH = 64;
export const PORTAL_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const BRAND_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizePortalSlug(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidPortalSlug(raw: string): boolean {
  const slug = normalizePortalSlug(raw);
  return (
    slug.length >= PORTAL_SLUG_MIN_LENGTH &&
    slug.length <= PORTAL_SLUG_MAX_LENGTH &&
    PORTAL_SLUG_RE.test(slug)
  );
}

export function sanitizeBrandColor(value: string | null | undefined): string {
  if (typeof value !== "string") return DEFAULT_BRAND_COLOR;
  const trimmed = value.trim();
  return BRAND_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : DEFAULT_BRAND_COLOR;
}

/**
 * Picks high-contrast Bold Buddy text color (`#152232` ink or `#FAF8F4` cream)
 * for any validated `#RRGGBB` community brand accent background.
 */
export function getContrastInk(hexColor: string): "#152232" | "#FAF8F4" {
  const safeHex = sanitizeBrandColor(hexColor).slice(1);
  const channels = [
    Number.parseInt(safeHex.slice(0, 2), 16),
    Number.parseInt(safeHex.slice(2, 4), 16),
    Number.parseInt(safeHex.slice(4, 6), 16)
  ].map((value) => {
    const normalized = value / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance >= 0.35 ? "#152232" : "#FAF8F4";
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function parseSafePortalOrigin(appUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(appUrl.trim());
  } catch {
    throw new Error("Portal URL must be a valid http or https URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Portal URL must use http or https.");
  }

  return parsed.origin;
}

export function buildPortalUrl(slug: string, appUrl: string): string {
  const safeSlug = normalizePortalSlug(slug);
  if (!isValidPortalSlug(safeSlug)) {
    throw new Error("Portal slug must be 3–64 lowercase letters, numbers, or single hyphens.");
  }
  const origin = parseSafePortalOrigin(appUrl);
  return `${origin}/c/${encodeURIComponent(safeSlug)}`;
}

export function buildPortalEmbedSnippet(slug: string, communityName: string, appUrl: string): string {
  const embedUrl = `${buildPortalUrl(slug, appUrl)}?embed=1`;
  const title = `${communityName.trim() || "Community"} Resident Q&A`;
  return `<iframe src="${escapeHtmlAttr(embedUrl)}" title="${escapeHtmlAttr(title)}" width="100%" height="680" style="border:0;border-radius:8px;" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}

/** Only Firm and Scale subscribers may hide the "Powered by HOA Bud" badge. */
export function canHidePortalBranding(access: AccessState): boolean {
  return access.kind === "subscribed" && (access.plan === "firm" || access.plan === "scale");
}

export function extractClientIp(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "unknown";
}

export type BoundedReadResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 400 | 413; error: string };

/** Reads a request body as bytes, rejecting payloads larger than `maxBytes` with 413 before buffering fully. */
export async function readBoundedBytes(
  request: Request,
  maxBytes = 16_384
): Promise<BoundedReadResult<Uint8Array>> {
  const contentLengthRaw = request.headers.get("content-length");
  if (contentLengthRaw !== null) {
    const trimmedLength = contentLengthRaw.trim();
    if (/^\d+$/.test(trimmedLength) && Number(trimmedLength) > maxBytes) {
      return { ok: false, status: 413, error: "Request body is too large." };
    }
  }

  if (!request.body) {
    return { ok: true, data: new Uint8Array(0) };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413, error: "Request body is too large." };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, error: "Could not read request body." };
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, data: combined };
}

/** Reads and parses a JSON request body while strictly bounding the raw byte length. */
export async function readBoundedJson(
  request: Request,
  maxBytes = 16_384
): Promise<BoundedReadResult<unknown>> {
  const bytesResult = await readBoundedBytes(request, maxBytes);
  if (!bytesResult.ok) return bytesResult;
  if (bytesResult.data.byteLength === 0) {
    return { ok: false, status: 400, error: "Expected a JSON request body." };
  }

  try {
    const text = new TextDecoder().decode(bytesResult.data);
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}

export function truncateQuestionSummary(question: string, maxLength = 180): string {
  const collapsed = question.replace(/\s+/g, " ").trim();
  if (collapsed.length <= maxLength) return collapsed;
  return `${collapsed.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

export function extractDocumentPageCount(metadata: unknown): number | null {
  if (!metadata || typeof metadata !== "object") return null;
  const raw = (metadata as { total_pages?: unknown }).total_pages;
  const parsed = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.trunc(parsed);
}

/** Removes raw inline "[S1]" markers for cleaner resident-facing prose. */
export function stripInlineSourceTags(text: string): string {
  return text
    .replace(/\s*\[(S\d+(?:\s*[,;]\s*(?:S\d+|(?:pdf\s*)?p(?:age|\.)?\s*\d+))*)\](?!\()/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function formatPortalPageLabel(pageStart: number | null, pageEnd: number | null): string | null {
  if (!pageStart || pageStart <= 0) return null;
  if (pageEnd && pageEnd > pageStart) return `pp. ${pageStart}–${pageEnd}`;
  return `p. ${pageStart}`;
}

export const portalAskSchema = z.object({
  question: z.string().trim().min(2, "Please enter a question.").max(1000, "Questions must be 1,000 characters or fewer."),
  passcode: z.string().max(128).optional()
});

export const portalEscalateSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Please enter your question before sending.")
    .max(2000, "Questions must be 2,000 characters or fewer."),
  senderName: z
    .string()
    .trim()
    .max(120, "Name must be 120 characters or fewer.")
    .optional(),
  senderContact: z
    .string()
    .trim()
    .max(200, "Contact info must be 200 characters or fewer.")
    .optional(),
  passcode: z.string().max(128).optional()
});

export const portalSettingsPatchSchema = z
  .object({
    enabled: z.boolean().optional(),
    slug: z
      .string()
      .trim()
      .transform((value) => (value === "" ? null : normalizePortalSlug(value)))
      .refine((value) => value === null || isValidPortalSlug(value), {
        message: "Portal slug must be 3–64 lowercase letters, numbers, or single hyphens."
      })
      .nullable()
      .optional(),
    passcode: z
      .string()
      .trim()
      .min(4, "Passcode must be at least 4 characters.")
      .max(64, "Passcode must be 64 characters or fewer.")
      .optional(),
    clearPasscode: z.boolean().optional(),
    brandColor: z
      .string()
      .trim()
      .transform((value) => (value === "" ? null : value.toUpperCase()))
      .refine((value) => value === null || BRAND_COLOR_RE.test(value), {
        message: "Brand color must be a 6-digit hex code like #4198CE."
      })
      .nullable()
      .optional(),
    welcome: z
      .string()
      .trim()
      .max(500, "Welcome message must be 500 characters or fewer.")
      .transform((value) => (value === "" ? null : value))
      .nullable()
      .optional(),
    showBranding: z.boolean().optional()
  })
  .refine((data) => !(data.clearPasscode && data.passcode !== undefined), {
    message: "Provide either a new passcode or clearPasscode, not both."
  });

export const residentVisibilityPatchSchema = z.object({
  publishedForResidents: z.boolean()
});

export type PortalPropertyRow = {
  id: string;
  org_id: string;
  name: string;
  status: string;
  resident_portal_enabled: boolean | null;
  resident_portal_slug: string | null;
  resident_portal_passcode_hash: string | null;
  resident_portal_brand_color: string | null;
  resident_portal_welcome: string | null;
  resident_portal_show_branding: boolean | null;
};

export type PortalReadyDocumentRow = {
  id: string;
  name: string;
  doc_type: string | null;
  effective_date: string | null;
  metadata: unknown;
  published_for_residents: boolean | null;
};

export type PortalMatchedChunkRow = {
  id: string;
  document_id: string;
  document_name: string;
  chunk_index: number;
  content: string;
  page_start: number | null;
  page_end: number | null;
  similarity: number;
};

export type PortalDocumentItem = {
  id: string;
  name: string;
  docType: DocumentType | null;
  effectiveDate: string | null;
  pageCount: number | null;
  publishedForResidents: boolean;
};

export type PortalSettingsPayload = {
  portal: {
    propertyId: string;
    propertyName: string;
    enabled: boolean;
    slug: string | null;
    hasPasscode: boolean;
    brandColor: string;
    welcome: string | null;
    showBranding: boolean;
    canHideBranding: boolean;
    hostedUrl: string | null;
    embedSnippet: string | null;
  };
  documents: PortalDocumentItem[];
};

export type PortalCitation = {
  label: string;
  documentName: string;
  docType: DocumentType | null;
  effectiveDate: string | null;
  pageStart: number | null;
  pageEnd: number | null;
};

export type PortalAskResponse = {
  answer: string;
  citations: PortalCitation[];
  found: boolean;
  disclaimer: string;
};
