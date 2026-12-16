import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getPropertyAccess } from "@/lib/auth/access";
import {
  asBoardClient,
  rowToCommunityTask,
  rowToSavedAnswer,
  sanitizeInternalUrl
} from "@/lib/board/types";

export const runtime = "nodejs";

const uuidSchema = z.string().uuid();

const citationSchema = z.object({
  title: z.string().trim().min(1).max(300),
  url: z.string().trim().max(500).optional().default(""),
  page: z.number().int().positive().nullable().optional().default(null)
});

const createAnswerSchema = z.object({
  kind: z.literal("answer"),
  propertyId: z.string().uuid(),
  conversationId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1).max(240),
  answerMarkdown: z.string().trim().min(1).max(20000),
  citations: z.array(citationSchema).max(20).optional().default([]),
  note: z.string().trim().max(2000).nullable().optional()
});

const createTaskSchema = z.object({
  kind: z.literal("task"),
  propertyId: z.string().uuid(),
  title: z.string().trim().min(1).max(240),
  sourceUrl: z.string().trim().max(500).nullable().optional(),
  sourceLabel: z.string().trim().max(240).nullable().optional()
});

const createBodySchema = z.discriminatedUnion("kind", [createAnswerSchema, createTaskSchema]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawPropertyId = searchParams.get("propertyId");
  const parsedPropertyId = uuidSchema.safeParse(rawPropertyId);
  if (!parsedPropertyId.success) {
    return NextResponse.json({ error: "A valid propertyId is required." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const access = await getPropertyAccess(context, parsedPropertyId.data);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const boardDb = asBoardClient(context.supabase);
  const [answersResult, tasksResult] = await Promise.all([
    boardDb
      .from("saved_answers")
      .select("*")
      .eq("property_id", access.property.id)
      .order("created_at", { ascending: false })
      .limit(100),
    boardDb
      .from("community_tasks")
      .select("*")
      .eq("property_id", access.property.id)
      .order("created_at", { ascending: false })
      .limit(100)
  ]);

  if (answersResult.error || tasksResult.error) {
    console.error("[board-items] GET failed", {
      answersError: answersResult.error,
      tasksError: tasksResult.error
    });
    return NextResponse.json({ error: "Could not load board items." }, { status: 500 });
  }

  return NextResponse.json({
    savedAnswers: (answersResult.data ?? []).map(rowToSavedAnswer),
    tasks: (tasksResult.data ?? []).map(rowToCommunityTask)
  });
}

export async function POST(request: Request) {
  const parsed = createBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid board item payload." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const access = await getPropertyAccess(context, parsed.data.propertyId);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const boardDb = asBoardClient(context.supabase);

  if (parsed.data.kind === "answer") {
    const { conversationId, title, answerMarkdown, citations, note } = parsed.data;

    let verifiedConversationId: string | null = null;
    if (conversationId) {
      const { data: convo } = await context.supabase
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("property_id", access.property.id)
        .maybeSingle();
      verifiedConversationId = convo?.id ?? null;
    }

    const sanitizedCitations = citations.map((c) => ({
      title: c.title,
      url: sanitizeInternalUrl(c.url) ?? "",
      page: c.page ?? null
    }));

    const { data, error } = await boardDb
      .from("saved_answers")
      .insert({
        org_id: access.property.org_id,
        property_id: access.property.id,
        conversation_id: verifiedConversationId,
        created_by: context.user.id,
        title,
        answer_markdown: answerMarkdown,
        citations: sanitizedCitations,
        note: note?.trim() ? note.trim() : null
      })
      .select("*")
      .single();

    if (error || !data) {
      console.error("[board-items] POST saved_answer failed", error);
      return NextResponse.json({ error: "Could not save this answer for the board." }, { status: 500 });
    }

    return NextResponse.json({ kind: "answer", item: rowToSavedAnswer(data) }, { status: 201 });
  }

  const { title, sourceUrl, sourceLabel } = parsed.data;
  const cleanSourceUrl = sanitizeInternalUrl(sourceUrl);
  const cleanSourceLabel = sourceLabel?.trim() ? sourceLabel.trim() : null;

  const { data, error } = await boardDb
    .from("community_tasks")
    .insert({
      org_id: access.property.org_id,
      property_id: access.property.id,
      created_by: context.user.id,
      title,
      source_url: cleanSourceUrl,
      source_label: cleanSourceLabel,
      status: "open"
    })
    .select("*")
    .single();

  if (error || !data) {
    console.error("[board-items] POST community_task failed", error);
    return NextResponse.json({ error: "Could not add checklist item." }, { status: 500 });
  }

  return NextResponse.json({ kind: "task", item: rowToCommunityTask(data) }, { status: 201 });
}
