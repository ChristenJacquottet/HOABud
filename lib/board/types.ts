import type { SupabaseClient } from "@supabase/supabase-js";
import type { Json } from "@/lib/supabase/database.types";

export type BoardCitation = {
  title: string;
  url: string;
  page: number | null;
};

export type TaskStatus = "open" | "done";

export type DraftFormat = "homeowner_email" | "board_summary" | "notice_draft";

export type DraftReplyResult = {
  subject: string;
  body: string;
};

export type SavedAnswerRow = {
  id: string;
  org_id: string;
  property_id: string;
  conversation_id: string | null;
  created_by: string;
  title: string;
  answer_markdown: string;
  citations: Json;
  note: string | null;
  created_at: string;
};

export type SavedAnswerInsert = {
  id?: string;
  org_id: string;
  property_id: string;
  conversation_id?: string | null;
  created_by: string;
  title: string;
  answer_markdown: string;
  citations?: Json;
  note?: string | null;
  created_at?: string;
};

export type SavedAnswerUpdate = {
  title?: string;
  note?: string | null;
};

export type CommunityTaskRow = {
  id: string;
  org_id: string;
  property_id: string;
  created_by: string;
  title: string;
  source_url: string | null;
  source_label: string | null;
  status: TaskStatus;
  completed_at: string | null;
  created_at: string;
};

export type CommunityTaskInsert = {
  id?: string;
  org_id: string;
  property_id: string;
  created_by: string;
  title: string;
  source_url?: string | null;
  source_label?: string | null;
  status?: TaskStatus;
  completed_at?: string | null;
  created_at?: string;
};

export type CommunityTaskUpdate = {
  title?: string;
  status?: TaskStatus;
  completed_at?: string | null;
};

export type SavedAnswer = {
  id: string;
  propertyId: string;
  conversationId: string | null;
  title: string;
  answerMarkdown: string;
  citations: BoardCitation[];
  note: string | null;
  createdAt: string;
};

export type CommunityTask = {
  id: string;
  propertyId: string;
  title: string;
  sourceUrl: string | null;
  sourceLabel: string | null;
  status: TaskStatus;
  completedAt: string | null;
  createdAt: string;
};

export type BoardItemsResponse = {
  savedAnswers: SavedAnswer[];
  tasks: CommunityTask[];
};

/**
 * Typed Database view for `saved_answers` and `community_tasks` so API routes
 * typecheck cleanly before `lib/supabase/database.types.ts` is regenerated.
 */
export type BoardTablesDatabase = {
  public: {
    Tables: {
      saved_answers: {
        Row: SavedAnswerRow;
        Insert: SavedAnswerInsert;
        Update: SavedAnswerUpdate;
        Relationships: [];
      };
      community_tasks: {
        Row: CommunityTaskRow;
        Insert: CommunityTaskInsert;
        Update: CommunityTaskUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export function asBoardClient(supabase: unknown): SupabaseClient<BoardTablesDatabase> {
  return supabase as SupabaseClient<BoardTablesDatabase>;
}

/** Validates that a source link is a safe internal relative path (e.g. /chat/... or /api/documents/...). */
export function sanitizeInternalUrl(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

export function parseBoardCitations(raw: unknown): BoardCitation[] {
  if (!Array.isArray(raw)) return [];
  const citations: BoardCitation[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const title = typeof record.title === "string" ? record.title.trim() : "";
    if (!title) continue;
    const rawUrl = typeof record.url === "string" ? record.url.trim() : "";
    const url = sanitizeInternalUrl(rawUrl) ?? "";
    const rawPage = record.page;
    const page =
      typeof rawPage === "number" && Number.isInteger(rawPage) && rawPage > 0
        ? rawPage
        : null;
    citations.push({ title, url, page });
  }
  return citations;
}

export function rowToSavedAnswer(row: SavedAnswerRow): SavedAnswer {
  return {
    id: row.id,
    propertyId: row.property_id,
    conversationId: row.conversation_id,
    title: row.title,
    answerMarkdown: row.answer_markdown,
    citations: parseBoardCitations(row.citations),
    note: row.note,
    createdAt: row.created_at
  };
}

export function rowToCommunityTask(row: CommunityTaskRow): CommunityTask {
  return {
    id: row.id,
    propertyId: row.property_id,
    title: row.title,
    sourceUrl: sanitizeInternalUrl(row.source_url),
    sourceLabel: row.source_label,
    status: row.status === "done" ? "done" : "open",
    completedAt: row.completed_at,
    createdAt: row.created_at
  };
}

/** Removes inline "[S1]" / "[S1, S2]" markers for clean copied notes & previews. */
export function stripCitationMarkers(text: string): string {
  return text
    .replace(/\s*\[(S\d+(?:\s*[,;]\s*(?:S\d+|(?:pdf\s*)?p(?:age|\.)?\s*\d+))*)\](?!\()/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

export function formatBoardDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" })
  }).format(date);
}
