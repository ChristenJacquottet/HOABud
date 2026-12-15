import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext } from "@/lib/auth/access";
import {
  asBoardClient,
  rowToCommunityTask,
  rowToSavedAnswer,
  type CommunityTaskUpdate,
  type SavedAnswerUpdate
} from "@/lib/board/types";

export const runtime = "nodejs";

const uuidSchema = z.string().uuid();
const kindSchema = z.enum(["answer", "task"]);

const patchTaskSchema = z.object({
  kind: z.literal("task"),
  status: z.enum(["open", "done"]).optional(),
  title: z.string().trim().min(1).max(240).optional()
});

const patchAnswerSchema = z.object({
  kind: z.literal("answer"),
  note: z.string().trim().max(2000).nullable().optional(),
  title: z.string().trim().min(1).max(240).optional()
});

const patchBodySchema = z.discriminatedUnion("kind", [patchTaskSchema, patchAnswerSchema]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid item id." }, { status: 400 });
  }

  const parsed = patchBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const boardDb = asBoardClient(context.supabase);

  if (parsed.data.kind === "task") {
    const update: CommunityTaskUpdate = {};
    if (parsed.data.status !== undefined) {
      update.status = parsed.data.status;
      update.completed_at = parsed.data.status === "done" ? new Date().toISOString() : null;
    }
    if (parsed.data.title !== undefined) {
      update.title = parsed.data.title;
    }
    if (!Object.keys(update).length) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    const { data, error } = await boardDb
      .from("community_tasks")
      .update(update)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("[board-items] PATCH task failed", error);
      return NextResponse.json({ error: "Could not update checklist item." }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    return NextResponse.json({ kind: "task", item: rowToCommunityTask(data) });
  }

  const update: SavedAnswerUpdate = {};
  if (parsed.data.note !== undefined) {
    update.note = parsed.data.note?.trim() ? parsed.data.note.trim() : null;
  }
  if (parsed.data.title !== undefined) {
    update.title = parsed.data.title;
  }
  if (!Object.keys(update).length) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { data, error } = await boardDb
    .from("saved_answers")
    .update(update)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("[board-items] PATCH saved_answer failed", error);
    return NextResponse.json({ error: "Could not update saved answer." }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  return NextResponse.json({ kind: "answer", item: rowToSavedAnswer(data) });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid item id." }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  let rawKind: unknown = searchParams.get("kind");
  if (!rawKind) {
    const body = await request.json().catch(() => null);
    if (body && typeof body === "object" && "kind" in body) {
      rawKind = (body as { kind?: unknown }).kind;
    }
  }

  const parsedKind = kindSchema.safeParse(rawKind);
  if (!parsedKind.success) {
    return NextResponse.json({ error: "kind ('answer' or 'task') is required." }, { status: 400 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const boardDb = asBoardClient(context.supabase);
  const table = parsedKind.data === "answer" ? "saved_answers" : "community_tasks";

  const { data, error } = await boardDb
    .from(table)
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error(`[board-items] DELETE ${table} failed`, error);
    return NextResponse.json({ error: "Could not delete item." }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id: data.id, kind: parsedKind.data });
}
