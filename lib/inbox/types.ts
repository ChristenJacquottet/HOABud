import type { SupabaseClient } from "@supabase/supabase-js";
import { parseDocumentType, type DocumentType } from "../documents/doc-types.ts";
import type { Json } from "../supabase/database.types.ts";

export type InquiryChannel = "portal" | "email" | "sms" | "manual";

export type InquiryStatus = "new" | "draft_ready" | "approved" | "sent" | "dismissed";

export type InboxFilter = "all" | "needs_review" | "draft_ready" | "sent" | "dismissed";

export type InboxCitation = {
  label: string;
  documentId: string | null;
  documentName: string;
  docType: DocumentType | null;
  effectiveDate: string | null;
  pageStart: number | null;
  pageEnd: number | null;
  chunkIndex: number | null;
  href: string | null;
  publishedForResidents?: boolean;
};

export type ResidentInquiryRow = {
  id: string;
  org_id: string;
  property_id: string;
  channel: InquiryChannel;
  sender_name: string | null;
  sender_contact: string | null;
  subject: string | null;
  question: string;
  status: InquiryStatus;
  ai_draft_subject: string | null;
  ai_draft_body: string | null;
  ai_citations: Json;
  reviewed_by: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ResidentInquiryInsert = {
  id?: string;
  org_id: string;
  property_id: string;
  channel: InquiryChannel;
  sender_name?: string | null;
  sender_contact?: string | null;
  subject?: string | null;
  question: string;
  status?: InquiryStatus;
  ai_draft_subject?: string | null;
  ai_draft_body?: string | null;
  ai_citations?: Json;
  reviewed_by?: string | null;
  sent_at?: string | null;
};

export type ResidentInquiryUpdate = {
  status?: InquiryStatus;
  ai_draft_subject?: string | null;
  ai_draft_body?: string | null;
  ai_citations?: Json;
  reviewed_by?: string | null;
  sent_at?: string | null;
  updated_at?: string;
};

export type ResidentInquiry = {
  id: string;
  propertyId: string;
  channel: InquiryChannel;
  senderName: string | null;
  senderContact: string | null;
  subject: string | null;
  question: string;
  status: InquiryStatus;
  aiDraftSubject: string | null;
  aiDraftBody: string | null;
  aiCitations: InboxCitation[];
  reviewedBy: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InboxStatusCounts = {
  all: number;
  needsReview: number;
  new: number;
  draftReady: number;
  approved: number;
  sent: number;
  dismissed: number;
};

export type InboxListResponse = {
  inquiries: ResidentInquiry[];
  counts: InboxStatusCounts;
  inboundEmailToken: string | null;
  emailConfigured: boolean;
};

export type PropertyTokenRow = {
  id: string;
  org_id: string;
  name: string;
  status: string;
  inbound_email_token: string | null;
};

/**
 * Typed Database view for `resident_inquiries` and `properties.inbound_email_token`
 * so API routes typecheck cleanly before `lib/supabase/database.types.ts` is regenerated.
 */
export type InboxTablesDatabase = {
  public: {
    Tables: {
      resident_inquiries: {
        Row: ResidentInquiryRow;
        Insert: ResidentInquiryInsert;
        Update: ResidentInquiryUpdate;
        Relationships: [];
      };
      properties: {
        Row: PropertyTokenRow;
        Insert: Partial<PropertyTokenRow>;
        Update: { inbound_email_token?: string | null };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export function asInboxClient(supabase: unknown): SupabaseClient<InboxTablesDatabase> {
  return supabase as SupabaseClient<InboxTablesDatabase>;
}

export const INQUIRY_CHANNELS: readonly InquiryChannel[] = ["portal", "email", "sms", "manual"];
export const INQUIRY_STATUSES: readonly InquiryStatus[] = [
  "new",
  "draft_ready",
  "approved",
  "sent",
  "dismissed"
];

export const CHANNEL_META: Record<InquiryChannel, { label: string }> = {
  portal: { label: "Portal" },
  email: { label: "Email" },
  sms: { label: "SMS" },
  manual: { label: "Manual" }
};

export const STATUS_META: Record<InquiryStatus, { label: string }> = {
  new: { label: "New" },
  draft_ready: { label: "Draft ready" },
  approved: { label: "Approved" },
  sent: { label: "Sent" },
  dismissed: { label: "Dismissed" }
};

export function isInquiryChannel(value: unknown): value is InquiryChannel {
  return typeof value === "string" && (INQUIRY_CHANNELS as readonly string[]).includes(value);
}

export function isInquiryStatus(value: unknown): value is InquiryStatus {
  return typeof value === "string" && (INQUIRY_STATUSES as readonly string[]).includes(value);
}

/** Validates that a citation href is a safe internal relative path. */
export function sanitizeInternalHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

function positiveIntOrNull(value: unknown): number | null {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function nonNegativeIntOrNull(value: unknown): number | null {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

function buildCitationHref(
  documentId: string | null,
  chunkIndex: number | null,
  pageStart: number | null
): string | null {
  if (!documentId) return null;
  const query = chunkIndex !== null ? `?chunk=${chunkIndex}` : "";
  const page = pageStart !== null ? `#page=${pageStart}` : "";
  return `/api/documents/${documentId}/view${query}${page}`;
}

export function parseInboxCitations(raw: unknown): InboxCitation[] {
  if (!Array.isArray(raw)) return [];
  const parsed: InboxCitation[] = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;

    const documentName =
      (typeof record.documentName === "string" && record.documentName.trim()) ||
      (typeof record.document_name === "string" && record.document_name.trim()) ||
      (typeof record.title === "string" && record.title.trim()) ||
      "";
    if (!documentName) continue;

    const documentId =
      (typeof record.documentId === "string" && record.documentId.trim()) ||
      (typeof record.document_id === "string" && record.document_id.trim()) ||
      null;
    const pageStart = positiveIntOrNull(record.pageStart ?? record.page_start ?? record.page);
    const pageEnd = positiveIntOrNull(record.pageEnd ?? record.page_end) ?? pageStart;
    const chunkIndex = nonNegativeIntOrNull(record.chunkIndex ?? record.chunk_index);
    const label =
      typeof record.label === "string" && record.label.trim() ? record.label.trim() : `S${i + 1}`;
    const docType = parseDocumentType(record.docType ?? record.doc_type);
    const effectiveDate =
      typeof record.effectiveDate === "string" && record.effectiveDate.trim()
        ? record.effectiveDate.trim()
        : typeof record.effective_date === "string" && record.effective_date.trim()
          ? record.effective_date.trim()
          : null;
    const href =
      sanitizeInternalHref(record.href ?? record.url) ??
      buildCitationHref(documentId, chunkIndex, pageStart);
    const publishedForResidents =
      typeof record.publishedForResidents === "boolean"
        ? record.publishedForResidents
        : typeof record.published_for_residents === "boolean"
          ? record.published_for_residents
          : undefined;

    parsed.push({
      label,
      documentId,
      documentName,
      docType,
      effectiveDate,
      pageStart,
      pageEnd,
      chunkIndex,
      href,
      ...(publishedForResidents !== undefined ? { publishedForResidents } : {})
    });
  }

  return parsed;
}

export function rowToResidentInquiry(row: ResidentInquiryRow): ResidentInquiry {
  return {
    id: row.id,
    propertyId: row.property_id,
    channel: isInquiryChannel(row.channel) ? row.channel : "manual",
    senderName: row.sender_name,
    senderContact: row.sender_contact,
    subject: row.subject,
    question: row.question,
    status: isInquiryStatus(row.status) ? row.status : "new",
    aiDraftSubject: row.ai_draft_subject,
    aiDraftBody: row.ai_draft_body,
    aiCitations: parseInboxCitations(row.ai_citations),
    reviewedBy: row.reviewed_by,
    sentAt: row.sent_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function formatCitationChipLabel(citation: InboxCitation): string {
  const pageText = citation.pageStart
    ? citation.pageEnd && citation.pageEnd !== citation.pageStart
      ? `pp. ${citation.pageStart}–${citation.pageEnd}`
      : `p. ${citation.pageStart}`
    : null;
  if (pageText && !/\bp{1,2}\.\s*\d+/i.test(citation.documentName)) {
    return `${citation.documentName}, ${pageText}`;
  }
  return citation.documentName;
}

export function emptyInboxCounts(): InboxStatusCounts {
  return {
    all: 0,
    needsReview: 0,
    new: 0,
    draftReady: 0,
    approved: 0,
    sent: 0,
    dismissed: 0
  };
}

/** Extracts a bare email address from formats like `Name <user@domain.com>` or validates plain input. */
export function extractEmailAddress(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const angleMatch = trimmed.match(/<([^<>]+)>/);
  const candidate = (angleMatch ? angleMatch[1] : trimmed).trim().toLowerCase();
  if (candidate.length > 254 || /\s/.test(candidate)) return null;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(candidate) ? candidate : null;
}

export function formatInboxTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = Date.now();
  const diffSeconds = Math.round((now - date.getTime()) / 1000);
  if (diffSeconds >= 0 && diffSeconds < 60) return "Just now";
  const diffMinutes = Math.round(diffSeconds / 60);
  if (diffMinutes > 0 && diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours > 0 && diffHours < 24) return `${diffHours}h ago`;
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" })
  }).format(date);
}
