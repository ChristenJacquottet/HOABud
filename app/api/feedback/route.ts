import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getAuthedContext, getPropertyAccess } from "@/lib/auth/access";
import { citationFeedbackSchema } from "@/lib/feedback/validation";

export const runtime = "nodejs";

type CitationFeedbackRow = {
  id: string;
  org_id: string;
  property_id: string;
  conversation_id: string | null;
  user_id: string;
  rating: "up" | "down";
  reason: string | null;
  document_name: string | null;
  page_number: number | null;
  created_at: string;
};

type CitationFeedbackInsert = {
  org_id: string;
  property_id: string;
  conversation_id: string | null;
  user_id: string;
  rating: "up" | "down";
  reason: string | null;
  document_name: string | null;
  page_number: number | null;
};

type FeedbackDatabase = {
  public: {
    Tables: {
      citation_feedback: {
        Row: CitationFeedbackRow;
        Insert: CitationFeedbackInsert;
        Update: Partial<CitationFeedbackInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export async function POST(request: Request) {
  const parsed = citationFeedbackSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid feedback payload." },
      { status: 400 }
    );
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const access = await getPropertyAccess(context, parsed.data.propertyId);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  let verifiedConversationId: string | null = null;
  if (parsed.data.conversationId) {
    const { data: convo } = await context.supabase
      .from("conversations")
      .select("id")
      .eq("id", parsed.data.conversationId)
      .eq("property_id", access.property.id)
      .maybeSingle();
    verifiedConversationId = convo?.id ?? null;
  }

  const feedbackDb = context.supabase as unknown as SupabaseClient<FeedbackDatabase>;
  const { data, error } = await feedbackDb
    .from("citation_feedback")
    .insert({
      org_id: access.property.org_id,
      property_id: access.property.id,
      conversation_id: verifiedConversationId,
      user_id: context.user.id,
      rating: parsed.data.rating,
      reason: parsed.data.reason,
      document_name: parsed.data.documentName,
      page_number: parsed.data.pageNumber
    })
    .select("id, rating, reason, document_name, page_number, created_at")
    .single();

  if (error || !data) {
    console.error("[feedback] POST citation_feedback failed", error);
    return NextResponse.json({ error: "Could not save citation feedback." }, { status: 500 });
  }

  return NextResponse.json(
    {
      feedback: {
        id: data.id,
        rating: data.rating,
        reason: data.reason,
        documentName: data.document_name,
        pageNumber: data.page_number,
        createdAt: data.created_at
      }
    },
    { status: 201 }
  );
}
