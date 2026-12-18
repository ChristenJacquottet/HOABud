"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, FileText, RefreshCw, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Bud, type BudMood } from "@/components/bud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { BoardCitation, DraftFormat, DraftReplyResult } from "@/lib/board/types";
import { cn } from "@/lib/utils";

export type DraftReplyDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  question: string;
  answerText: string;
  citations: BoardCitation[];
  onFormatGenerated?: (format: DraftFormat) => void;
};

const FORMAT_TABS: readonly { value: DraftFormat; label: string }[] = [
  { value: "homeowner_email", label: "Homeowner email" },
  { value: "board_summary", label: "Board summary" },
  { value: "notice_draft", label: "Formal notice" }
];

export function DraftReplyDialog({
  open,
  onOpenChange,
  propertyId,
  propertyName,
  question,
  answerText,
  citations,
  onFormatGenerated
}: DraftReplyDialogProps) {
  const [format, setFormat] = useState<DraftFormat>("homeowner_email");
  const [recipientName, setRecipientName] = useState("");
  const [drafts, setDrafts] = useState<Partial<Record<DraftFormat, DraftReplyResult>>>({});
  const [loadingFormat, setLoadingFormat] = useState<DraftFormat | null>(open ? "homeowner_email" : null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const initializedRef = useRef(false);

  const runDraftRequest = useCallback(
    async (targetFormat: DraftFormat, recipient?: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/chat/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            propertyId,
            question,
            answerText,
            citations,
            format: targetFormat,
            recipientName: targetFormat === "homeowner_email" && recipient?.trim() ? recipient.trim() : undefined
          })
        });

        const payload = (await response.json().catch(() => null)) as
          | (DraftReplyResult & { error?: undefined })
          | { error?: string }
          | null;

        if (!response.ok || !payload || !("body" in payload) || typeof payload.body !== "string") {
          const message =
            payload && "error" in payload && typeof payload.error === "string"
              ? payload.error
              : "Could not draft a reply right now. Please try again.";
          setError(message);
          return;
        }

        setError(null);
        setDrafts((prev) => ({
          ...prev,
          [targetFormat]: {
            subject: payload.subject ?? "",
            body: payload.body
          }
        }));
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("Could not reach Bud to draft this reply. Please try again.");
      } finally {
        if (abortRef.current === controller) {
          setLoadingFormat(null);
        }
      }
    },
    [propertyId, question, answerText, citations]
  );

  const triggerDraft = useCallback(
    (targetFormat: DraftFormat, recipient?: string) => {
      setLoadingFormat(targetFormat);
      setError(null);
      setCopied(false);
      void runDraftRequest(targetFormat, recipient);
    },
    [runDraftRequest]
  );

  // Kick off the initial draft when opened; handle Strict Mode remounts cleanly.
  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      initializedRef.current = false;
      return;
    }
    if (!initializedRef.current) {
      initializedRef.current = true;
      void runDraftRequest("homeowner_email", "");
    }
    return () => {
      abortRef.current?.abort();
      initializedRef.current = false;
    };
  }, [open, runDraftRequest]);

  const currentDraft = drafts[format] ?? { subject: "", body: "" };
  const isDrafting = loadingFormat === format;
  const isReady = !isDrafting && !error && Boolean(currentDraft.body.trim());

  const budMood: BudMood = isDrafting ? "thinking" : error ? "oops" : isReady ? "found" : "idle";

  function handleFormatChange(nextValue: string) {
    const nextFormat = nextValue as DraftFormat;
    setFormat(nextFormat);
    setError(null);
    setCopied(false);
    if (!drafts[nextFormat]) {
      onFormatGenerated?.(nextFormat);
      triggerDraft(nextFormat, recipientName);
    }
  }

  function updateField(field: "subject" | "body", value: string) {
    setCopied(false);
    setDrafts((prev) => ({
      ...prev,
      [format]: {
        subject: prev[format]?.subject ?? "",
        body: prev[format]?.body ?? "",
        [field]: value
      }
    }));
  }

  async function handleCopy() {
    const subjectLine = currentDraft.subject.trim();
    const bodyText = currentDraft.body.trim();
    if (!bodyText) return;
    const combined = subjectLine ? `Subject: ${subjectLine}\n\n${bodyText}` : bodyText;
    try {
      await navigator.clipboard.writeText(combined);
      setCopied(true);
      toast.success("Draft copied to clipboard");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy automatically. Select the text to copy it.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-3.5">
            <div className="w-12 shrink-0 sm:w-14">
              <Bud mood={budMood} className="w-full" />
            </div>
            <div className="min-w-0">
              <DialogTitle>Draft a reply</DialogTitle>
              <DialogDescription>
                {isDrafting
                  ? `Writing from ${propertyName}'s cited pages…`
                  : `Grounded only in ${propertyName}'s cited answer. Edit freely before sending.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Format tabs */}
        <Tabs value={format} onValueChange={handleFormatChange}>
          <TabsList aria-label="Draft format">
            {FORMAT_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="min-h-10 px-3.5 text-sm">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Bold Buddy yellow caution strip — never red */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-3.5 py-2.5 text-sm font-extrabold text-[#152232]"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Review before sending. Bud drafts from your documents and isn&apos;t legal advice.</span>
        </div>

        {/* Optional recipient name for Homeowner email */}
        {format === "homeowner_email" ? (
          <div className="grid gap-1.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-2.5">
            <div className="grid gap-1.5">
              <Label htmlFor="draft-recipient-name" className="text-sm">
                Homeowner name <span className="font-medium text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="draft-recipient-name"
                value={recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                placeholder="e.g. Jordan Patel"
                disabled={isDrafting}
                className="h-10 text-sm"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDrafting || !recipientName.trim()}
              onClick={() => triggerDraft("homeowner_email", recipientName)}
              className="min-h-10"
            >
              Personalize
            </Button>
          </div>
        ) : null}

        {/* Cited pages grounded in this draft */}
        {citations.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold tracking-[0.04em] text-muted-foreground uppercase">
              Grounded in:
            </span>
            {citations.map((citation, index) => (
              <Badge key={`${citation.title}-${index}`} variant="info" className="max-w-full">
                <FileText className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {citation.title}
                  {citation.page && !/p\.\s*\d+/i.test(citation.title) ? `, p. ${citation.page}` : ""}
                </span>
              </Badge>
            ))}
          </div>
        ) : null}

        {/* Error state (Bold Buddy ink surface — no red) */}
        {error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground bb-shadow-sm"
          >
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => triggerDraft(format, recipientName)}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : null}

        {/* Editable subject & body */}
        {isDrafting ? (
          <div className="grid gap-3 py-1" role="status" aria-label="Drafting reply">
            <div className="grid gap-1.5">
              <Skeleton className="h-4 w-20 motion-reduce:animate-none" />
              <Skeleton className="h-11 w-full rounded-lg motion-reduce:animate-none" />
            </div>
            <div className="grid gap-1.5">
              <Skeleton className="h-4 w-24 motion-reduce:animate-none" />
              <Skeleton className="h-48 w-full rounded-lg motion-reduce:animate-none" />
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="draft-subject" className="text-sm">
                Subject
              </Label>
              <Input
                id="draft-subject"
                value={currentDraft.subject}
                onChange={(event) => updateField("subject", event.target.value)}
                placeholder="Subject line"
                className="h-11 text-[15px] font-bold"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="draft-body" className="text-sm">
                Draft message
              </Label>
              <Textarea
                id="draft-body"
                value={currentDraft.body}
                onChange={(event) => updateField("body", event.target.value)}
                rows={7}
                placeholder="Your draft will appear here…"
                className="min-h-36 resize-y text-[15px] leading-relaxed"
              />
            </div>
          </div>
        )}

        <DialogFooter className="border-t-[3px] border-border pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={isDrafting}
            onClick={() => triggerDraft(format, recipientName)}
          >
            <RefreshCw
              className={cn("size-4", isDrafting && "animate-spin motion-reduce:animate-none")}
              aria-hidden="true"
            />
            Regenerate
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={isDrafting || !currentDraft.body.trim()}
            onClick={() => void handleCopy()}
            className={cn(copied && "bg-[var(--bb-green)] text-[#152232]")}
          >
            {copied ? (
              <>
                <Check className="size-4" aria-hidden="true" />
                Copied draft
              </>
            ) : (
              <>
                <Copy className="size-4" aria-hidden="true" />
                Copy draft
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
