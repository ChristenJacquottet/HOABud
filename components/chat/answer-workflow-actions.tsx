"use client";

import { useMemo, useState } from "react";
import { useAuiState } from "@assistant-ui/react";
import { Bookmark, BookmarkCheck, Check, ListPlus, Loader2, Mail, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { parseCitationHref } from "@/components/chat/document-panel";
import { DraftReplyDialog } from "@/components/chat/draft-reply-dialog";
import { usePropertyChatContext } from "@/components/chat/property-chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trackEvent } from "@/lib/analytics/posthog";
import type { BoardCitation } from "@/lib/board/types";
import { citedLabels, sourceLabel } from "@/lib/chat/citations";
import { conversationTitle } from "@/lib/chat/messages";
import { cn } from "@/lib/utils";

type RawPart = {
  type: string;
  text?: string;
  url?: string;
  title?: string;
};

function extractCitations(parts: readonly RawPart[], answerText: string): BoardCitation[] {
  const cited = citedLabels(answerText);
  const seen = new Set<string>();
  const result: BoardCitation[] = [];

  for (const part of parts) {
    if (part.type !== "source") continue;
    const label = sourceLabel(part.title);
    if (cited.size > 0 && (!label || !cited.has(label))) continue;

    const rawUrl = typeof part.url === "string" ? part.url : "";
    const dedupeKey = (rawUrl || label || part.title || "").replace(/\?chunk=\d+/, "");
    if (!dedupeKey || seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const cleanTitle = (part.title ?? "Source document").replace(/^\[S\d+\]\s*/, "").trim();
    const pageMatch = cleanTitle.match(/,\s*p\.\s*(\d+)$/);
    const parsed = rawUrl.startsWith("/") ? parseCitationHref(rawUrl) : null;
    const page = pageMatch ? Number(pageMatch[1]) : parsed?.documentId ? parsed.page : null;

    result.push({
      title: cleanTitle,
      url: rawUrl,
      page: page && Number.isInteger(page) && page > 0 ? page : null
    });
  }

  return result;
}

function buildSuggestedTaskTitle(question: string): string {
  const clean = question.replace(/\s+/g, " ").trim().replace(/\?+$/, "");
  if (!clean) return "Follow up with the board";
  const prefix = "Confirm with board: ";
  const maxBody = 120 - prefix.length;
  const trimmed = clean.length > maxBody ? `${clean.slice(0, maxBody - 1).trimEnd()}…` : clean;
  return `${prefix}${trimmed}`;
}

export function AnswerWorkflowActions() {
  const chat = usePropertyChatContext();
  const parts = useAuiState((s) => s.message.parts) as readonly RawPart[];
  const isRunning = useAuiState((s) => s.message.status?.type === "running");

  const question = useAuiState((s) => {
    const messages = s.thread.messages;
    for (let i = s.message.index - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (msg?.role === "user") {
        const msgParts = msg.parts as readonly RawPart[];
        const text = msgParts
          .filter((p) => p.type === "text" && typeof p.text === "string")
          .map((p) => p.text ?? "")
          .join("\n")
          .trim();
        if (text) return text;
      }
    }
    return "";
  });

  const answerText = useMemo(
    () =>
      parts
        .filter((part) => part.type === "text" && typeof part.text === "string")
        .map((part) => part.text ?? "")
        .join("\n")
        .trim(),
    [parts]
  );

  const citations = useMemo(() => extractCitations(parts, answerText), [parts, answerText]);

  const [draftOpen, setDraftOpen] = useState(false);
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [savedAnswerId, setSavedAnswerId] = useState<string | null>(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [savingTask, setSavingTask] = useState(false);
  const [addedTask, setAddedTask] = useState(false);

  if (!chat || isRunning || !answerText) return null;

  const effectiveQuestion = question || `Question about ${chat.propertyName}`;
  const headline = conversationTitle(effectiveQuestion);
  const primaryCitation = citations[0] ?? null;

  async function handleSaveForBoard() {
    if (!chat || savingAnswer || savedAnswerId) return;
    setSavingAnswer(true);
    try {
      const response = await fetch("/api/board-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "answer",
          propertyId: chat.propertyId,
          conversationId: chat.conversationId,
          title: headline,
          answerMarkdown: answerText,
          citations
        })
      });

      const payload = (await response.json().catch(() => null)) as
        | { item?: { id?: string }; error?: string }
        | null;

      if (!response.ok || !payload?.item?.id) {
        toast.error(payload?.error ?? "Could not save this answer for the board.");
        return;
      }

      setSavedAnswerId(payload.item.id);
      setTaskTitle(buildSuggestedTaskTitle(effectiveQuestion));
      trackEvent("answer_workflow_used", { action: "save_board" });
      toast.success("Saved for the board", {
        description: `Added to ${chat.propertyName}'s board briefings.`
      });
    } catch {
      toast.error("Could not save this answer right now. Please try again.");
    } finally {
      setSavingAnswer(false);
    }
  }

  async function handleAddTask(event: React.FormEvent) {
    event.preventDefault();
    if (!chat || savingTask) return;
    const clean = taskTitle.trim();
    if (!clean) return;

    setSavingTask(true);
    try {
      const sourceUrl = primaryCitation?.url || `/chat/${chat.conversationId}`;
      const sourceLabelValue = primaryCitation?.title || headline;

      const response = await fetch("/api/board-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "task",
          propertyId: chat.propertyId,
          title: clean,
          sourceUrl,
          sourceLabel: sourceLabelValue
        })
      });

      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        toast.error(payload?.error ?? "Could not add follow-up item.");
        return;
      }

      setAddedTask(true);
      setShowTaskForm(false);
      trackEvent("answer_workflow_used", { action: "still_to_check" });
      toast.success("Added to Still to check", {
        description: `Tracked on ${chat.propertyName}'s home checklist.`
      });
    } catch {
      toast.error("Could not add follow-up item right now.");
    } finally {
      setSavingTask(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          trackEvent("answer_workflow_used", {
            action: "draft_reply",
            format: "homeowner_email"
          });
          setDraftOpen(true);
        }}
        className="min-h-9 border-2 px-3 shadow-none hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
      >
        <Mail className="size-4" aria-hidden="true" />
        Draft a reply
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={savingAnswer}
        aria-pressed={Boolean(savedAnswerId)}
        onClick={() => void handleSaveForBoard()}
        className={cn(
          "min-h-9 border-2 px-3 shadow-none",
          savedAnswerId
            ? "bg-[var(--bb-green)] text-[#152232] hover:bg-[var(--bb-green)]"
            : "hover:bg-[var(--bb-green)] hover:text-[#152232]"
        )}
      >
        {savingAnswer ? (
          <>
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Saving…
          </>
        ) : savedAnswerId ? (
          <>
            <BookmarkCheck className="size-4" aria-hidden="true" />
            Saved
          </>
        ) : (
          <>
            <Bookmark className="size-4" aria-hidden="true" />
            Save for the board
          </>
        )}
      </Button>

      {savedAnswerId && !addedTask ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={showTaskForm}
          onClick={() => {
            if (!taskTitle) setTaskTitle(buildSuggestedTaskTitle(effectiveQuestion));
            setShowTaskForm((open) => !open);
          }}
          className={cn(
            "min-h-9 border-2 px-3 shadow-none",
            showTaskForm
              ? "bg-[var(--bb-yellow)] text-[#152232]"
              : "hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
          )}
        >
          <ListPlus className="size-4" aria-hidden="true" />
          Still to check
        </Button>
      ) : null}

      {addedTask ? (
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-border bg-[var(--bb-yellow)] px-3 text-xs font-extrabold text-[#152232]">
          <Check className="size-3.5" aria-hidden="true" />
          Added to Still to check
        </span>
      ) : null}

      {showTaskForm ? (
        <form
          onSubmit={(event) => void handleAddTask(event)}
          className="mt-1.5 flex w-full basis-full flex-col gap-2 rounded-lg border-[3px] border-border bg-muted/60 p-3 sm:flex-row sm:items-center"
        >
          <label htmlFor={`task-title-${savedAnswerId ?? "draft"}`} className="sr-only">
            Add follow-up item to Still to check
          </label>
          <Input
            id={`task-title-${savedAnswerId ?? "draft"}`}
            value={taskTitle}
            onChange={(event) => setTaskTitle(event.target.value)}
            placeholder="e.g. Confirm fence height limit with ACC"
            maxLength={240}
            disabled={savingTask}
            className="h-10 flex-1 text-sm"
            autoFocus
          />
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" disabled={savingTask || !taskTitle.trim()} className="min-h-10">
              {savingTask ? (
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              Add item
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setShowTaskForm(false)}
              aria-label="Cancel follow-up item"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </form>
      ) : null}

      {draftOpen ? (
        <DraftReplyDialog
          open={draftOpen}
          onOpenChange={setDraftOpen}
          propertyId={chat.propertyId}
          propertyName={chat.propertyName}
          question={effectiveQuestion}
          answerText={answerText}
          citations={citations}
          onFormatGenerated={(format) =>
            trackEvent("answer_workflow_used", { action: "draft_reply", format })
          }
        />
      ) : null}
    </>
  );
}
