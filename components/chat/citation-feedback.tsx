"use client";

import { useMemo, useState } from "react";
import { useAuiState } from "@assistant-ui/react";
import { Check, Loader2, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { toast } from "sonner";
import { parseCitationHref, useActiveDocument } from "@/components/chat/document-panel";
import { usePropertyChatContext } from "@/components/chat/property-chat";
import { trackEvent } from "@/lib/analytics/posthog";
import { citedLabels, sourceLabel } from "@/lib/chat/citations";
import {
  CITATION_FEEDBACK_REASONS,
  type CitationFeedbackRating,
  type CitationFeedbackReason
} from "@/lib/feedback/validation";
import { cn } from "@/lib/utils";

type RawPart = {
  type: string;
  text?: string;
  url?: string;
  title?: string;
};

type ParsedSourceRef = {
  documentName: string;
  pageNumber: number | null;
  href: string;
};

export type CitationFeedbackProps = {
  propertyId?: string;
  conversationId?: string | null;
  documentName?: string | null;
  pageNumber?: number | null;
  label?: string;
  className?: string;
};

function parseDocumentTitle(rawTitle: string, href = ""): { documentName: string; pageNumber: number | null } {
  const cleanTitle = rawTitle.replace(/^\[S\d+\]\s*/, "").trim();
  const pageMatch = cleanTitle.match(/^(.*?)(?:,\s*p\.\s*(\d+))$/);
  const documentName = (pageMatch ? pageMatch[1] : cleanTitle).trim();
  const parsedHref = href.startsWith("/") ? parseCitationHref(href) : null;
  const rawPage = pageMatch ? Number(pageMatch[2]) : parsedHref?.documentId ? parsedHref.page : null;
  const pageNumber = rawPage && Number.isInteger(rawPage) && rawPage > 0 ? rawPage : null;
  return { documentName, pageNumber };
}

function extractMessageCitations(parts: readonly RawPart[] | undefined): ParsedSourceRef[] {
  if (!parts?.length) return [];
  const text = parts
    .filter((part) => part.type === "text" && typeof part.text === "string")
    .map((part) => part.text ?? "")
    .join("\n");
  const cited = citedLabels(text);
  const seen = new Set<string>();
  const refs: ParsedSourceRef[] = [];

  for (const part of parts) {
    if (part.type !== "source") continue;
    const label = sourceLabel(part.title);
    if (cited.size > 0 && (!label || !cited.has(label))) continue;

    const href = typeof part.url === "string" ? part.url : "";
    const dedupeKey = (href || label || part.title || "").replace(/\?chunk=\d+/, "");
    if (!dedupeKey || seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const parsed = parseDocumentTitle(part.title ?? "Source document", href);
    refs.push({
      documentName: parsed.documentName,
      pageNumber: parsed.pageNumber,
      href
    });
  }

  return refs;
}

/**
 * Compact Bold Buddy thumbs up/down widget ("Was this page right?" / "Helpful?").
 * Thumbs up records immediately and shows "Thanks!"; thumbs down reveals 3 quick
 * reason pills ("Wrong page", "Highlight missed", "Incomplete answer") before
 * saving to `/api/feedback` and logging anonymized analytics.
 */
export function CitationFeedback({
  propertyId,
  conversationId,
  documentName,
  pageNumber,
  label,
  className
}: CitationFeedbackProps) {
  const chat = usePropertyChatContext();
  const activeDoc = useActiveDocument();
  const messageParts = useAuiState((s) => s.optional.message?.parts) as readonly RawPart[] | undefined;
  const isMessageRunning = useAuiState((s) => s.optional.message?.status?.type === "running");

  const effectivePropertyId = propertyId ?? chat?.propertyId ?? null;
  const effectiveConversationId =
    conversationId !== undefined ? conversationId : (chat?.conversationId ?? null);

  const messageCitations = useMemo(() => extractMessageCitations(messageParts), [messageParts]);
  const hasMessageText = Boolean(
    messageParts?.some((part) => part.type === "text" && Boolean(part.text?.trim()))
  );

  const resolvedCitation = useMemo(() => {
    if (documentName !== undefined || pageNumber !== undefined) {
      const parsed = documentName ? parseDocumentTitle(documentName) : null;
      return {
        documentName: parsed?.documentName || null,
        pageNumber:
          pageNumber !== undefined
            ? pageNumber && Number.isInteger(pageNumber) && pageNumber > 0
              ? pageNumber
              : null
            : (parsed?.pageNumber ?? null)
      };
    }

    if (messageCitations.length > 0) {
      if (activeDoc) {
        const activeBase = parseDocumentTitle(activeDoc.title, activeDoc.href);
        const matchingCitation = messageCitations.find(
          (ref) =>
            (activeDoc.href && ref.href === activeDoc.href) ||
            (ref.documentName === activeBase.documentName && ref.pageNumber === activeDoc.page)
        );
        if (matchingCitation) {
          return {
            documentName: matchingCitation.documentName,
            pageNumber: activeDoc.page
          };
        }
      }

      return {
        documentName: messageCitations[0].documentName,
        pageNumber: messageCitations[0].pageNumber
      };
    }

    if (activeDoc && messageParts === undefined) {
      const parsed = parseDocumentTitle(activeDoc.title, activeDoc.href);
      return {
        documentName: parsed.documentName || null,
        pageNumber: activeDoc.page || parsed.pageNumber
      };
    }

    return { documentName: null, pageNumber: null };
  }, [documentName, pageNumber, messageCitations, activeDoc, messageParts]);

  const resetDocKey =
    messageParts === undefined
      ? `${resolvedCitation.documentName ?? ""}:${resolvedCitation.pageNumber ?? ""}`
      : `${documentName ?? ""}:${pageNumber ?? ""}`;
  const scopeKey = `${effectivePropertyId ?? ""}:${effectiveConversationId ?? ""}:${resetDocKey}`;
  const [trackedScopeKey, setTrackedScopeKey] = useState(scopeKey);
  const [stage, setStage] = useState<"idle" | "reasons" | "submitting" | "submitted">("idle");

  if (trackedScopeKey !== scopeKey) {
    setTrackedScopeKey(scopeKey);
    setStage("idle");
  }

  if (!effectivePropertyId) return null;
  if (documentName === undefined && pageNumber === undefined) {
    if (isMessageRunning) return null;
    if (messageParts !== undefined && !hasMessageText) return null;
  }

  const hasPageContext = Boolean(resolvedCitation.documentName || resolvedCitation.pageNumber);
  const promptLabel = label ?? (hasPageContext ? "Was this page right?" : "Helpful?");

  async function submitFeedback(rating: CitationFeedbackRating, reason: CitationFeedbackReason | null) {
    if (!effectivePropertyId || stage === "submitting") return;

    const previousStage = stage;
    setStage("submitting");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: effectivePropertyId,
          conversationId: effectiveConversationId,
          rating,
          reason,
          documentName: resolvedCitation.documentName,
          pageNumber: resolvedCitation.pageNumber
        })
      });

      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        toast.error(payload?.error ?? "Could not record feedback right now.");
        setStage(previousStage);
        return;
      }

      trackEvent("citation_feedback_submitted", {
        rating,
        reason,
        page_number: resolvedCitation.pageNumber
      });
      setStage("submitted");
    } catch {
      toast.error("Could not record feedback right now. Please try again.");
      setStage(previousStage);
    }
  }

  if (stage === "submitted") {
    return (
      <span
        role="status"
        className={cn(
          "inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-border bg-[var(--bb-green)] px-3 text-xs font-extrabold text-[#152232]",
          className
        )}
      >
        <Check className="size-3.5" aria-hidden="true" />
        Thanks!
      </span>
    );
  }

  const busy = stage === "submitting";

  return (
    <div className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      <span className="text-xs font-extrabold text-muted-foreground">{promptLabel}</span>

      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={busy}
          aria-label="Yes, this citation was helpful"
          title="Yes, accurate"
          onClick={() => void submitFeedback("up", null)}
          className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border-2 border-border bg-card px-2.5 text-xs font-extrabold text-foreground transition-colors hover:bg-[var(--bb-green)] hover:text-[#152232] disabled:pointer-events-none disabled:opacity-45"
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <ThumbsUp className="size-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          disabled={busy}
          aria-expanded={stage === "reasons"}
          aria-pressed={stage === "reasons"}
          aria-label="No, report a citation issue"
          title="Report an issue"
          onClick={() => setStage((current) => (current === "reasons" ? "idle" : "reasons"))}
          className={cn(
            "inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border-2 border-border px-2.5 text-xs font-extrabold transition-colors disabled:pointer-events-none disabled:opacity-45",
            stage === "reasons"
              ? "bg-[var(--bb-yellow)] text-[#152232]"
              : "bg-card text-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
          )}
        >
          <ThumbsDown className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      {stage === "reasons" ? (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="What went wrong?">
          {CITATION_FEEDBACK_REASONS.map((reason) => (
            <button
              key={reason}
              type="button"
              disabled={busy}
              onClick={() => void submitFeedback("down", reason)}
              className="min-h-8 cursor-pointer rounded-lg border-2 border-border bg-card px-2.5 py-1 text-xs font-extrabold text-foreground bb-shadow-sm bb-press-sm hover:bg-[var(--bb-yellow)] hover:text-[#152232] disabled:pointer-events-none disabled:opacity-45"
            >
              {reason}
            </button>
          ))}
          <button
            type="button"
            disabled={busy}
            aria-label="Cancel feedback"
            onClick={() => setStage("idle")}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border-2 border-border bg-secondary text-foreground hover:bg-card disabled:pointer-events-none disabled:opacity-45"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
