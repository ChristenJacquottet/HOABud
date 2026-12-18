"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  FileText,
  Loader2,
  Plus,
  Trash2,
  X
} from "lucide-react";
import { toast } from "sonner";
import { formatBoardPacket, PrintBriefingButton } from "@/components/chat/print-briefing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatBoardDate,
  stripCitationMarkers,
  type BoardItemsResponse,
  type CommunityTask,
  type SavedAnswer
} from "@/lib/board/types";
import { cn } from "@/lib/utils";

export type BoardNotesSectionProps = {
  propertyId: string;
  propertyName: string;
  initialSavedAnswers?: SavedAnswer[];
  initialTasks?: CommunityTask[];
};

async function requestBoardItems(
  propertyId: string,
  signal?: AbortSignal
): Promise<{ ok: true; data: BoardItemsResponse } | { ok: false; error: string }> {
  const response = await fetch(
    `/api/board-items?propertyId=${encodeURIComponent(propertyId)}`,
    { signal }
  );
  const payload = (await response.json().catch(() => null)) as
    | (BoardItemsResponse & { error?: undefined })
    | { error?: string }
    | null;

  if (!response.ok || !payload || !("savedAnswers" in payload)) {
    return {
      ok: false,
      error:
        payload && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "Could not load board notes."
    };
  }
  return { ok: true, data: payload };
}

export function BoardNotesSection({
  propertyId,
  propertyName,
  initialSavedAnswers,
  initialTasks
}: BoardNotesSectionProps) {
  const hasInitialData = initialSavedAnswers !== undefined || initialTasks !== undefined;
  const [savedAnswers, setSavedAnswers] = useState<SavedAnswer[]>(initialSavedAnswers ?? []);
  const [tasks, setTasks] = useState<CommunityTask[]>(initialTasks ?? []);
  const [loading, setLoading] = useState(!hasInitialData);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [expandedAnswerIds, setExpandedAnswerIds] = useState<Record<string, boolean>>({});
  const [copiedAnswerId, setCopiedAnswerId] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [addingTask, setAddingTask] = useState(false);
  const [togglingTaskIds, setTogglingTaskIds] = useState<Record<string, boolean>>({});

  const reloadBoardItems = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const result = await requestBoardItems(propertyId);
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      setSavedAnswers(result.data.savedAnswers);
      setTasks(result.data.tasks);
    } catch {
      setLoadError("Could not load board notes.");
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    const controller = new AbortController();
    requestBoardItems(propertyId, controller.signal)
      .then((result) => {
        if (!result.ok) {
          setLoadError(result.error);
          return;
        }
        setLoadError(null);
        setSavedAnswers(result.data.savedAnswers);
        setTasks(result.data.tasks);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadError("Could not load board notes.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [propertyId]);

  function toggleExpand(answerId: string) {
    setExpandedAnswerIds((prev) => ({ ...prev, [answerId]: !prev[answerId] }));
  }

  async function handleCopyAnswer(answer: SavedAnswer) {
    const cleanBody = stripCitationMarkers(answer.answerMarkdown);
    const citationLines = answer.citations.length
      ? `\n\nSources:\n${answer.citations
          .map((c) => `- ${c.title}${c.page && !/p\.\s*\d+/i.test(c.title) ? `, p. ${c.page}` : ""}`)
          .join("\n")}`
      : "";
    const text = `${answer.title}\n\n${cleanBody}${citationLines}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAnswerId(answer.id);
      toast.success("Copied saved answer");
      window.setTimeout(() => {
        setCopiedAnswerId((current) => (current === answer.id ? null : current));
      }, 2000);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  async function handleDeleteAnswer(answer: SavedAnswer) {
    const key = `answer:${answer.id}`;
    if (deletingKey === key) return;
    setDeletingKey(key);
    const previous = savedAnswers;
    setSavedAnswers((items) => items.filter((item) => item.id !== answer.id));

    try {
      const response = await fetch(`/api/board-items/${encodeURIComponent(answer.id)}?kind=answer`, {
        method: "DELETE"
      });
      if (!response.ok) {
        setSavedAnswers(previous);
        toast.error("Could not remove saved answer.");
        return;
      }
      toast.success("Removed from Saved for the board");
    } catch {
      setSavedAnswers(previous);
      toast.error("Could not remove saved answer.");
    } finally {
      setDeletingKey(null);
    }
  }

  async function handleAddTask(event: React.FormEvent) {
    event.preventDefault();
    const clean = newTaskTitle.trim();
    if (!clean || addingTask) return;
    setAddingTask(true);

    try {
      const response = await fetch("/api/board-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "task",
          propertyId,
          title: clean
        })
      });
      const payload = (await response.json().catch(() => null)) as
        | { item?: CommunityTask; error?: string }
        | null;

      if (!response.ok || !payload?.item) {
        toast.error(payload?.error ?? "Could not add checklist item.");
        return;
      }

      setTasks((prev) => [payload.item!, ...prev]);
      setNewTaskTitle("");
      setShowAddTask(false);
      toast.success("Added to Still to check");
    } catch {
      toast.error("Could not add checklist item right now.");
    } finally {
      setAddingTask(false);
    }
  }

  async function handleToggleTask(task: CommunityTask) {
    if (togglingTaskIds[task.id]) return;
    const nextStatus = task.status === "open" ? "done" : "open";
    const nextCompletedAt = nextStatus === "done" ? new Date().toISOString() : null;

    setTogglingTaskIds((prev) => ({ ...prev, [task.id]: true }));
    setTasks((prev) =>
      prev.map((item) =>
        item.id === task.id ? { ...item, status: nextStatus, completedAt: nextCompletedAt } : item
      )
    );

    try {
      const response = await fetch(`/api/board-items/${encodeURIComponent(task.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "task", status: nextStatus })
      });
      const payload = (await response.json().catch(() => null)) as
        | { item?: CommunityTask; error?: string }
        | null;

      if (!response.ok || !payload?.item) {
        setTasks((prev) => prev.map((item) => (item.id === task.id ? task : item)));
        toast.error(payload?.error ?? "Could not update checklist item.");
        return;
      }

      setTasks((prev) => prev.map((item) => (item.id === task.id ? payload.item! : item)));
    } catch {
      setTasks((prev) => prev.map((item) => (item.id === task.id ? task : item)));
      toast.error("Could not update checklist item.");
    } finally {
      setTogglingTaskIds((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
    }
  }

  async function handleDeleteTask(task: CommunityTask) {
    const key = `task:${task.id}`;
    if (deletingKey === key) return;
    setDeletingKey(key);
    const previous = tasks;
    setTasks((items) => items.filter((item) => item.id !== task.id));

    try {
      const response = await fetch(`/api/board-items/${encodeURIComponent(task.id)}?kind=task`, {
        method: "DELETE"
      });
      if (!response.ok) {
        setTasks(previous);
        toast.error("Could not remove checklist item.");
        return;
      }
      toast.success("Removed checklist item");
    } catch {
      setTasks(previous);
      toast.error("Could not remove checklist item.");
    } finally {
      setDeletingKey(null);
    }
  }

  const openTasks = tasks.filter((t) => t.status === "open");
  const doneTasks = tasks.filter((t) => t.status === "done");
  const orderedTasks = [...openTasks, ...doneTasks];

  const boardPacket = useMemo(
    () =>
      formatBoardPacket({
        communityName: propertyName,
        savedAnswers,
        tasks
      }),
    [propertyName, savedAnswers, tasks]
  );
  const canPrintPacket = !loading && (savedAnswers.length > 0 || tasks.length > 0);

  return (
    <section
      aria-label={`Board briefings and follow-ups for ${propertyName}`}
      className="flex flex-col gap-3.5"
    >
      <div className="bb-no-print flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-black tracking-[-0.025em]">Board meeting packet</h2>
          <p className="text-sm text-muted-foreground">
            Saved briefings and open follow-ups formatted cleanly for {propertyName}&apos;s next board meeting.
          </p>
        </div>
        <PrintBriefingButton
          briefing={boardPacket}
          label="Print packet"
          disabled={!canPrintPacket}
          title={
            canPrintPacket
              ? `Print board packet for ${propertyName}`
              : "Save an answer or add a checklist item to print a board packet"
          }
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      {/* Card 1: Saved for the board */}
      <Card className="gap-0 p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <h3 className="truncate text-lg font-black tracking-[-0.02em]">Saved for the board</h3>
            {!loading ? (
              <Badge variant="info" className="tabular-nums">
                {savedAnswers.length}
              </Badge>
            ) : null}
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/chat">Ask Bud</Link>
          </Button>
        </div>

        {loadError ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-border bg-[var(--bb-yellow)] px-3.5 py-2.5 text-sm font-bold text-[#152232]">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void reloadBoardItems()}
            >
              Retry
            </Button>
          </div>
        ) : loading ? (
          <div className="flex flex-col gap-3 py-1" role="status" aria-label="Loading saved answers">
            <Skeleton className="h-14 w-full rounded-lg motion-reduce:animate-none" />
            <Skeleton className="h-14 w-full rounded-lg motion-reduce:animate-none" />
          </div>
        ) : savedAnswers.length > 0 ? (
          <ul className="divide-y divide-[var(--bb-line)]">
            {savedAnswers.map((answer) => {
              const isExpanded = Boolean(expandedAnswerIds[answer.id]);
              const isCopied = copiedAnswerId === answer.id;
              const isDeleting = deletingKey === `answer:${answer.id}`;
              const cleanPreview = stripCitationMarkers(answer.answerMarkdown);

              return (
                <li key={answer.id} className="py-3.5 first:pt-1 last:pb-1">
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(answer.id)}
                      className="group min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-1.5 text-[15px] font-extrabold text-foreground group-hover:underline underline-offset-3">
                        <span className="line-clamp-2">{answer.title}</span>
                      </span>
                      <small className="mt-0.5 block text-[13px] font-medium text-muted-foreground">
                        Saved {formatBoardDate(answer.createdAt)}
                        {answer.note ? ` · ${answer.note}` : ""}
                      </small>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        aria-expanded={isExpanded}
                        aria-label={isExpanded ? `Collapse ${answer.title}` : `Expand ${answer.title}`}
                        onClick={() => toggleExpand(answer.id)}
                      >
                        {isExpanded ? (
                          <ChevronUp className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="size-3.5" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        aria-label={`Copy ${answer.title}`}
                        onClick={() => void handleCopyAnswer(answer)}
                        className={cn(isCopied && "bg-[var(--bb-green)] text-[#152232]")}
                      >
                        {isCopied ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="size-3.5" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-xs"
                        disabled={isDeleting}
                        aria-label={`Remove ${answer.title}`}
                        onClick={() => void handleDeleteAnswer(answer)}
                        className="hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {/* Cited page badges */}
                  {answer.citations.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {answer.citations.map((citation, index) => {
                        const label = `${citation.title}${
                          citation.page && !/p\.\s*\d+/i.test(citation.title) ? `, p. ${citation.page}` : ""
                        }`;
                        return citation.url ? (
                          <a
                            key={`${citation.url}-${index}`}
                            href={citation.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 rounded-[6px] border-2 border-border bg-[var(--bb-blue)] px-2 py-0.5 text-xs font-extrabold text-[#152232] hover:bg-[var(--bb-yellow)]"
                          >
                            <FileText className="size-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{label}</span>
                          </a>
                        ) : (
                          <Badge key={`${citation.title}-${index}`} variant="outline" className="max-w-full">
                            <FileText className="size-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{label}</span>
                          </Badge>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* Expand-to-read answer body */}
                  {isExpanded ? (
                    <div className="mt-3 rounded-lg border-2 border-border bg-muted/60 p-3.5 text-sm leading-relaxed text-foreground">
                      <p className="whitespace-pre-wrap">{cleanPreview}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-[var(--bb-line)] pt-2.5">
                        {answer.conversationId ? (
                          <Button asChild variant="outline" size="xs">
                            <Link href={`/chat/${answer.conversationId}`}>
                              Open original chat
                              <ArrowUpRight className="size-3.5" aria-hidden="true" />
                            </Link>
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => void handleCopyAnswer(answer)}
                        >
                          <Copy className="size-3.5" aria-hidden="true" />
                          {isCopied ? "Copied" : "Copy note"}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex items-start gap-3 py-2">
            <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border-2 border-border bg-[var(--bb-blue)] text-[#152232]">
              <Bookmark className="size-4" aria-hidden="true" />
            </span>
            <div>
              <b className="block text-[15px] font-extrabold">Nothing saved for the board yet</b>
              <small className="mt-0.5 block text-[13.5px] text-muted-foreground">
                Click &ldquo;Save for the board&rdquo; under any cited answer in chat to bookmark it for {propertyName}&apos;s board packet.
              </small>
            </div>
          </div>
        )}
      </Card>

      {/* Card 2: Still to check */}
      <Card className="gap-0 p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <h3 className="truncate text-lg font-black tracking-[-0.02em]">Still to check</h3>
            {!loading ? (
              <Badge variant="secondary" className="tabular-nums">
                {openTasks.length} open
              </Badge>
            ) : null}
          </div>
          <Button
            type="button"
            variant={showAddTask ? "outline" : "default"}
            size="sm"
            aria-expanded={showAddTask}
            onClick={() => setShowAddTask((open) => !open)}
          >
            {showAddTask ? (
              <>
                <X className="size-4" aria-hidden="true" />
                Close
              </>
            ) : (
              <>
                <Plus className="size-4" aria-hidden="true" />
                Add item
              </>
            )}
          </Button>
        </div>

        {/* Inline add item form */}
        {showAddTask ? (
          <form
            onSubmit={(event) => void handleAddTask(event)}
            className="mb-3 flex flex-col gap-2 rounded-lg border-[3px] border-border bg-muted/60 p-3 sm:flex-row sm:items-center"
          >
            <label htmlFor={`still-to-check-input-${propertyId}`} className="sr-only">
              New follow-up item for {propertyName}
            </label>
            <Input
              id={`still-to-check-input-${propertyId}`}
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
              placeholder="e.g. Confirm fence height limit with ACC"
              maxLength={240}
              disabled={addingTask}
              className="h-10 flex-1 text-sm"
              autoFocus
            />
            <Button
              type="submit"
              size="sm"
              disabled={addingTask || !newTaskTitle.trim()}
              className="min-h-10 shrink-0"
            >
              {addingTask ? (
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              Save
            </Button>
          </form>
        ) : null}

        {loading ? (
          <div className="flex flex-col gap-3 py-1" role="status" aria-label="Loading checklist">
            <Skeleton className="h-12 w-full rounded-lg motion-reduce:animate-none" />
            <Skeleton className="h-12 w-full rounded-lg motion-reduce:animate-none" />
          </div>
        ) : orderedTasks.length > 0 ? (
          <ul className="divide-y divide-[var(--bb-line)]">
            {orderedTasks.map((task) => {
              const isDone = task.status === "done";
              const isBusy = Boolean(togglingTaskIds[task.id]) || deletingKey === `task:${task.id}`;
              const isPdfSource = Boolean(task.sourceUrl?.startsWith("/api/documents/"));

              return (
                <li key={task.id} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={isDone ? `Mark "${task.title}" as open` : `Mark "${task.title}" as done`}
                    disabled={isBusy}
                    onClick={() => void handleToggleTask(task)}
                    className={cn(
                      "mt-0.5 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border-[3px] border-border transition-colors motion-reduce:transition-none",
                      isDone
                        ? "bg-[var(--bb-green)] text-[#152232]"
                        : "bg-card text-transparent hover:bg-[var(--bb-yellow)]"
                    )}
                  >
                    <Check className="size-3.5 stroke-[3]" aria-hidden="true" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-[15px] leading-snug font-extrabold",
                        isDone && "text-muted-foreground line-through"
                      )}
                    >
                      {task.title}
                    </span>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>Added {formatBoardDate(task.createdAt)}</span>
                      {task.sourceUrl ? (
                        isPdfSource ? (
                          <a
                            href={task.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 rounded-[5px] border-2 border-border bg-card px-2 py-0.5 font-extrabold text-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                          >
                            <FileText className="size-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{task.sourceLabel || "View page"}</span>
                          </a>
                        ) : (
                          <Link
                            href={task.sourceUrl}
                            className="inline-flex max-w-full items-center gap-1 rounded-[5px] border-2 border-border bg-card px-2 py-0.5 font-extrabold text-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                          >
                            <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{task.sourceLabel || "Open chat"}</span>
                          </Link>
                        )
                      ) : task.sourceLabel ? (
                        <span className="truncate font-bold">{task.sourceLabel}</span>
                      ) : null}
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    disabled={isBusy}
                    aria-label={`Delete "${task.title}"`}
                    onClick={() => void handleDeleteTask(task)}
                    className="shrink-0 hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex items-start gap-3 py-2">
            <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border-2 border-border bg-[var(--bb-yellow)] text-[#152232]">
              <ClipboardList className="size-4" aria-hidden="true" />
            </span>
            <div>
              <b className="block text-[15px] font-extrabold">Nothing left to check</b>
              <small className="mt-0.5 block text-[13.5px] text-muted-foreground">
                Track open questions for the board, ACC, or property counsel as you review {propertyName}&apos;s rules.
              </small>
            </div>
          </div>
        )}
      </Card>
      </div>
    </section>
  );
}
