"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { useAuiState } from "@assistant-ui/react";
import { Printer } from "lucide-react";
import { parseCitationHref } from "@/components/chat/document-panel";
import { usePropertyChatContext } from "@/components/chat/property-chat";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics/posthog";
import {
  formatBoardDate,
  stripCitationMarkers,
  type CommunityTask,
  type SavedAnswer
} from "@/lib/board/types";
import { citedLabels, sourceLabel } from "@/lib/chat/citations";
import { extractAnswerQuotes, extractQuoteForLabel } from "@/lib/documents/highlight";
import { cn } from "@/lib/utils";

export const PRINT_DISCLAIMER =
  "Informational only — not legal advice. Answers are summarized from uploaded community governing documents. Confirm document precedence, effective dates, and enforcement decisions with your association's legal counsel.";

const PRINT_START_EVENT = "hoabud:print-start";
const CITATION_GROUP_RE =
  /\[(S\d+(?:\s*[,;]\s*(?:S\d+|(?:pdf\s*)?p(?:age|\.)?\s*\d+))*)\](?!\()/gi;
const INLINE_MARKDOWN_TOKEN_RE =
  /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\[[^\]]+\]\([^)]+\)|\[\d+(?:\s*,\s*\d+)*\]|\*[^*\n]+\*)/g;

export type PrintCitation = {
  title: string;
  page: number | null;
  url?: string;
  quote?: string | null;
  marker?: string;
};

export type AnswerBriefingData = {
  kind: "answer";
  communityName: string;
  dateLabel: string;
  question: string;
  answerMarkdown: string;
  bodyMarkdown: string;
  verbatimQuotes: string[];
  citations: PrintCitation[];
  disclaimer: string;
};

export type BoardPacketAnswerItem = {
  id: string;
  title: string;
  dateLabel: string;
  note: string | null;
  bodyMarkdown: string;
  verbatimQuotes: string[];
  citations: PrintCitation[];
};

export type BoardPacketData = {
  kind: "board-packet";
  communityName: string;
  dateLabel: string;
  savedAnswers: BoardPacketAnswerItem[];
  openTasks: CommunityTask[];
  doneTasks: CommunityTask[];
  disclaimer: string;
};

export type PrintBriefingData = AnswerBriefingData | BoardPacketData;

type RawMessagePart = {
  type: string;
  text?: string;
  url?: string;
  title?: string;
};

/** Formats a long human-readable date suitable for printed HOA board packets. */
export function formatBriefingDate(input?: string | Date): string {
  const date = input instanceof Date ? input : input ? new Date(input) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    }).format(new Date());
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function normalizeCitationForPrint(
  citation: PrintCitation,
  index: number
): PrintCitation {
  const rawTitle = citation.title.replace(/^\[S\d+\]\s*/, "").trim() || "Source document";
  const pageMatch = rawTitle.match(/^(.*?)(?:,\s*p\.\s*(\d+))$/i);
  const title = pageMatch ? pageMatch[1].trim() : rawTitle;
  const parsedPage = pageMatch ? Number(pageMatch[2]) : citation.page;
  const page =
    typeof parsedPage === "number" && Number.isInteger(parsedPage) && parsedPage > 0
      ? parsedPage
      : null;

  return {
    ...citation,
    title,
    page,
    marker: citation.marker ?? String(index + 1)
  };
}

function formatCitationDisplay(citation: PrintCitation): string {
  return citation.page ? `${citation.title} — Page ${citation.page}` : citation.title;
}

function replaceCitationsWithPrintMarkers(
  markdown: string,
  labelToMarker?: ReadonlyMap<string, string>
): string {
  if (!labelToMarker || labelToMarker.size === 0) {
    return stripCitationMarkers(markdown);
  }

  return markdown
    .replace(CITATION_GROUP_RE, (_match, group: string) => {
      const seen = new Set<string>();
      const markers: string[] = [];
      for (const token of group.matchAll(/\b(S\d+)\b/gi)) {
        const mapped = labelToMarker.get(token[1].toUpperCase());
        if (mapped && !seen.has(mapped)) {
          seen.add(mapped);
          markers.push(mapped);
        }
      }
      return markers.length ? `[${markers.join(", ")}]` : "";
    })
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

function stripStandaloneBlockquotes(markdown: string): string {
  const kept = markdown
    .split(/\r?\n/)
    .filter((line) => !/^\s*>/.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return kept;
}

export type FormatCitedAnswerInput = {
  communityName: string;
  question: string;
  answerMarkdown: string;
  citations?: PrintCitation[];
  labelToMarker?: ReadonlyMap<string, string>;
  date?: string | Date;
  disclaimer?: string;
};

/**
 * Normalizes a cited HOA Bud Q&A response into a print-ready briefing structure
 * with Community Name, Date, Question, Cited Answer, Verbatim Quotes, Cited
 * Documents & Pages, and the informational-only disclaimer.
 */
export function formatCitedAnswerBriefing(
  input: FormatCitedAnswerInput
): AnswerBriefingData {
  const communityName = input.communityName.trim() || "HOA Community";
  const question = input.question.trim() || `Question about ${communityName}`;
  const rawAnswer = input.answerMarkdown.trim();
  const verbatimQuotes = extractAnswerQuotes(rawAnswer);

  const hasBlockquoteLines = rawAnswer
    .split(/\r?\n/)
    .some((line) => /^\s*>/.test(line));

  const bodySource =
    verbatimQuotes.length > 0 && hasBlockquoteLines
      ? stripStandaloneBlockquotes(rawAnswer) || rawAnswer
      : rawAnswer;

  const bodyMarkdown = replaceCitationsWithPrintMarkers(
    bodySource,
    input.labelToMarker
  );

  const citations = (input.citations ?? []).map((citation, index) =>
    normalizeCitationForPrint(citation, index)
  );

  return {
    kind: "answer",
    communityName,
    dateLabel: formatBriefingDate(input.date),
    question,
    answerMarkdown: rawAnswer,
    bodyMarkdown,
    verbatimQuotes,
    citations,
    disclaimer: input.disclaimer?.trim() || PRINT_DISCLAIMER
  };
}

export type FormatBoardPacketInput = {
  communityName: string;
  savedAnswers: SavedAnswer[];
  tasks: CommunityTask[];
  date?: string | Date;
  disclaimer?: string;
};

/**
 * Formats saved board briefings and follow-up tasks into a clean, structured
 * monthly board meeting packet.
 */
export function formatBoardPacket(input: FormatBoardPacketInput): BoardPacketData {
  const communityName = input.communityName.trim() || "HOA Community";

  const savedAnswers: BoardPacketAnswerItem[] = input.savedAnswers.map((answer) => {
    const formatted = formatCitedAnswerBriefing({
      communityName,
      question: answer.title,
      answerMarkdown: answer.answerMarkdown,
      citations: answer.citations,
      date: answer.createdAt
    });

    return {
      id: answer.id,
      title: answer.title,
      dateLabel: formatBoardDate(answer.createdAt) || formatted.dateLabel,
      note: answer.note,
      bodyMarkdown: formatted.bodyMarkdown,
      verbatimQuotes: formatted.verbatimQuotes,
      citations: formatted.citations
    };
  });

  return {
    kind: "board-packet",
    communityName,
    dateLabel: formatBriefingDate(input.date),
    savedAnswers,
    openTasks: input.tasks.filter((task) => task.status === "open"),
    doneTasks: input.tasks.filter((task) => task.status === "done"),
    disclaimer: input.disclaimer?.trim() || PRINT_DISCLAIMER
  };
}

function extractChatCitationsWithMap(
  parts: readonly RawMessagePart[],
  answerText: string
): { citations: PrintCitation[]; labelToMarker: Map<string, string> } {
  const cited = citedLabels(answerText);
  const dedupeKeyToMarker = new Map<string, string>();
  const labelToMarker = new Map<string, string>();
  const citations: PrintCitation[] = [];

  for (const part of parts) {
    if (part.type !== "source") continue;
    const rawLabel = sourceLabel(part.title);
    if (cited.size > 0 && (!rawLabel || !cited.has(rawLabel))) continue;

    const rawUrl = typeof part.url === "string" ? part.url : "";
    const dedupeKey = (rawUrl || rawLabel || part.title || "").replace(/\?chunk=\d+/, "");
    if (!dedupeKey) continue;

    const existingMarker = dedupeKeyToMarker.get(dedupeKey);
    if (existingMarker) {
      if (rawLabel) labelToMarker.set(rawLabel.toUpperCase(), existingMarker);
      continue;
    }

    const marker = String(citations.length + 1);
    dedupeKeyToMarker.set(dedupeKey, marker);
    if (rawLabel) labelToMarker.set(rawLabel.toUpperCase(), marker);

    const cleanTitle = (part.title ?? "Source document").replace(/^\[S\d+\]\s*/, "").trim();
    const pageMatch = cleanTitle.match(/,\s*p\.\s*(\d+)$/i);
    const parsed = rawUrl.startsWith("/") ? parseCitationHref(rawUrl) : null;
    const page = pageMatch ? Number(pageMatch[1]) : parsed?.documentId ? parsed.page : null;

    citations.push(
      normalizeCitationForPrint(
        {
          title: cleanTitle,
          url: rawUrl,
          page: page && Number.isInteger(page) && page > 0 ? page : null,
          quote: rawLabel ? extractQuoteForLabel(answerText, rawLabel) : null,
          marker
        },
        citations.length
      )
    );
  }

  return { citations, labelToMarker };
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let keyIndex = 0;

  for (const match of text.matchAll(INLINE_MARKDOWN_TOKEN_RE)) {
    const token = match[0];
    const index = match.index ?? 0;

    if (index > lastIndex) {
      nodes.push(text.slice(lastIndex, index));
    }

    if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      nodes.push(
        <strong key={`b-${keyIndex++}`} className="font-extrabold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={`i-${keyIndex++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={`c-${keyIndex++}`}
          className="font-doc rounded border border-black/30 px-1 py-0.5 text-[0.9em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[") && token.includes("](")) {
      const splitIndex = token.indexOf("](");
      const linkText = token.slice(1, splitIndex);
      nodes.push(
        <span key={`l-${keyIndex++}`} className="underline underline-offset-2">
          {linkText}
        </span>
      );
    } else if (/^\[\d+(?:\s*,\s*\d+)*\]$/.test(token)) {
      nodes.push(
        <sup
          key={`m-${keyIndex++}`}
          className="bb-print-pill ml-0.5 inline-block rounded-[4px] border border-black px-1 py-0 text-[8.5pt] font-extrabold leading-tight tabular-nums"
        >
          {token.slice(1, -1)}
        </sup>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function PrintMarkdown({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(
        <h3
          key={`h-${blockKey++}`}
          className={cn(
            "mt-3 mb-1 font-black tracking-[-0.015em] first:mt-0",
            level <= 2 ? "text-[13pt]" : "text-[11.5pt]"
          )}
        >
          {renderInlineMarkdown(headingMatch[2])}
        </h3>
      );
      i += 1;
      continue;
    }

    if (/^\s*>\s?/.test(rawLine)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, "").trim());
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${blockKey++}`}
          className="bb-print-callout font-doc my-2.5 rounded-[6px] border-2 border-l-[6px] border-black px-3.5 py-2.5 text-[10.5pt] leading-[1.55]"
        >
          {renderInlineMarkdown(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    if (/^\s*[-*•]\s+/.test(rawLine)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, "").trim());
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${blockKey++}`} className="my-2 list-disc space-y-1 pl-5">
          {items.map((item, idx) => (
            <li key={idx} className="leading-[1.55]">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\s*\d+\.\s+/.test(rawLine)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, "").trim());
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${blockKey++}`} className="my-2 list-decimal space-y-1 pl-5">
          {items.map((item, idx) => (
            <li key={idx} className="leading-[1.55]">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6})\s+/.test(lines[i].trim()) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p-${blockKey++}`} className="my-2 leading-[1.6] first:mt-0 last:mb-0">
        {renderInlineMarkdown(paragraphLines.join(" "))}
      </p>
    );
  }

  return <div className="space-y-1.5 text-[11pt]">{blocks}</div>;
}

function CitationsPrintList({ citations }: { citations: PrintCitation[] }) {
  if (citations.length === 0) {
    return (
      <p className="text-[10pt] italic">
        No specific governing document pages were cited for this response.
      </p>
    );
  }

  return (
    <ol className="space-y-1.5 pl-0 list-none">
      {citations.map((citation, index) => {
        const marker = citation.marker ?? String(index + 1);
        return (
          <li key={`${citation.title}-${citation.page ?? "na"}-${index}`} className="flex items-baseline gap-2 text-[10.5pt] leading-snug">
            <span className="bb-print-pill inline-block shrink-0 rounded-[4px] border border-black px-1.5 py-0.5 text-[9pt] font-extrabold tabular-nums">
              {marker}
            </span>
            <span className="font-bold wrap-break-word">{formatCitationDisplay(citation)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Dedicated print-only briefing & board-packet document. Hidden on screen and
 * shown exclusively during print / PDF export so navigation chrome never appears.
 */
export function PrintBriefingDocument({ briefing }: { briefing: PrintBriefingData }) {
  return (
    <article
      data-bb-print-root="true"
      aria-hidden="true"
      className="bb-print-only mx-auto w-full max-w-[7.2in] bg-white text-black"
    >
      {/* Print banner (uses div[data-bb-print-header] so app header rules never hide it) */}
      <div
        data-bb-print-header="true"
        className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b-[3px] border-black pb-3.5"
      >
        <div className="min-w-0">
          <p className="text-[9.5pt] font-extrabold tracking-[0.08em] uppercase">
            HOA Bud · {briefing.kind === "answer" ? "Board Briefing" : "Board Meeting Packet"}
          </p>
          <h1 className="mt-0.5 text-[20pt] leading-tight font-black tracking-[-0.025em]">
            {briefing.communityName}
          </h1>
        </div>
        <div className="text-right">
          <p className="text-[10.5pt] font-extrabold">{briefing.dateLabel}</p>
          {briefing.kind === "board-packet" ? (
            <p className="mt-0.5 text-[9.5pt] font-bold">
              {briefing.savedAnswers.length}{" "}
              {briefing.savedAnswers.length === 1 ? "saved briefing" : "saved briefings"} ·{" "}
              {briefing.openTasks.length} open{" "}
              {briefing.openTasks.length === 1 ? "follow-up" : "follow-ups"}
            </p>
          ) : null}
        </div>
      </div>

      {briefing.kind === "answer" ? (
        <div className="space-y-4">
          {/* Question */}
          <section className="bb-print-question rounded-[8px] border-2 border-black px-4 py-3">
            <p className="bb-print-section-label text-[9pt] font-extrabold tracking-[0.07em] uppercase">
              Question
            </p>
            <p className="mt-1 text-[13pt] leading-snug font-black">{briefing.question}</p>
          </section>

          {/* Cited Answer */}
          <section>
            <h2 className="bb-print-section-label mb-2 border-b-2 border-black pb-1 text-[9.5pt] font-extrabold tracking-[0.07em] uppercase">
              Cited Answer
            </h2>
            <PrintMarkdown markdown={briefing.bodyMarkdown} />
          </section>

          {/* Verbatim Quote */}
          {briefing.verbatimQuotes.length > 0 ? (
            <section className="bb-print-break-avoid">
              <h2 className="bb-print-section-label mb-2 border-b-2 border-black pb-1 text-[9.5pt] font-extrabold tracking-[0.07em] uppercase">
                {briefing.verbatimQuotes.length > 1 ? "Verbatim Quotes" : "Verbatim Quote"}
              </h2>
              <div className="space-y-2.5">
                {briefing.verbatimQuotes.map((quote, idx) => (
                  <blockquote
                    key={idx}
                    className="bb-print-callout font-doc rounded-[6px] border-2 border-l-[6px] border-black px-4 py-3 text-[10.5pt] leading-[1.55]"
                  >
                    &ldquo;{quote}&rdquo;
                  </blockquote>
                ))}
              </div>
            </section>
          ) : null}

          {/* Cited Documents & Pages */}
          <section className="bb-print-citations rounded-[8px] border-2 border-black px-4 py-3">
            <h2 className="bb-print-section-label mb-2 text-[9.5pt] font-extrabold tracking-[0.07em] uppercase">
              Cited Documents &amp; Pages
            </h2>
            <CitationsPrintList citations={briefing.citations} />
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Saved Board Briefings */}
          <section>
            <h2 className="bb-print-section-label mb-3 border-b-2 border-black pb-1 text-[10pt] font-extrabold tracking-[0.07em] uppercase">
              Saved for the Board ({briefing.savedAnswers.length})
            </h2>
            {briefing.savedAnswers.length > 0 ? (
              <div className="space-y-5">
                {briefing.savedAnswers.map((item, idx) => (
                  <div
                    key={item.id}
                    className="border-b-2 border-black/30 pb-4 last:border-b-0 last:pb-0"
                  >
                    <div className="bb-print-break-avoid mb-2">
                      <p className="text-[9pt] font-extrabold tracking-[0.05em] uppercase">
                        Item {idx + 1} · Saved {item.dateLabel}
                        {item.note ? ` · ${item.note}` : ""}
                      </p>
                      <h3 className="mt-0.5 text-[13pt] leading-snug font-black">
                        {item.title}
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        <p className="bb-print-section-label mb-1 text-[8.5pt] font-extrabold tracking-[0.06em] uppercase">
                          Cited Answer
                        </p>
                        <PrintMarkdown markdown={item.bodyMarkdown} />
                      </div>

                      {item.verbatimQuotes.length > 0 ? (
                        <div className="bb-print-break-avoid space-y-1.5">
                          <p className="bb-print-section-label text-[8.5pt] font-extrabold tracking-[0.06em] uppercase">
                            {item.verbatimQuotes.length > 1
                              ? "Verbatim Quotes"
                              : "Verbatim Quote"}
                          </p>
                          {item.verbatimQuotes.map((quote, qIdx) => (
                            <blockquote
                              key={qIdx}
                              className="bb-print-callout font-doc rounded-[6px] border-2 border-l-[6px] border-black px-3.5 py-2.5 text-[10pt] leading-[1.5]"
                            >
                              &ldquo;{quote}&rdquo;
                            </blockquote>
                          ))}
                        </div>
                      ) : null}

                      <div className="bb-print-citations pt-1">
                        <p className="bb-print-section-label mb-1 text-[8.5pt] font-extrabold tracking-[0.06em] uppercase">
                          Cited Documents &amp; Pages
                        </p>
                        <CitationsPrintList citations={item.citations} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10.5pt] italic">
                No briefings saved for the board yet.
              </p>
            )}
          </section>

          {/* Still to check / Board follow-up tasks */}
          <section>
            <h2 className="bb-print-section-label mb-3 border-b-2 border-black pb-1 text-[10pt] font-extrabold tracking-[0.07em] uppercase">
              Still to Check — Follow-up Checklist ({briefing.openTasks.length} open)
            </h2>
            {briefing.openTasks.length === 0 && briefing.doneTasks.length === 0 ? (
              <p className="text-[10.5pt] italic">No follow-up items recorded.</p>
            ) : (
              <ul className="list-none space-y-2 pl-0">
                {[...briefing.openTasks, ...briefing.doneTasks].map((task) => {
                  const isDone = task.status === "done";
                  return (
                    <li
                      key={task.id}
                      className="flex items-start gap-2.5 border-b border-black/20 pb-2 text-[10.5pt] last:border-b-0"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] border-2 border-black text-[9pt] font-black leading-none"
                      >
                        {isDone ? "✓" : ""}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={cn("font-bold leading-snug", isDone && "line-through")}>
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-[9.5pt]">
                          Added {formatBoardDate(task.createdAt) || briefing.dateLabel}
                          {task.sourceLabel ? ` · Source: ${task.sourceLabel}` : ""}
                          {isDone ? " · Completed" : ""}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Disclaimer Footer */}
      <div className="bb-print-disclaimer mt-6 border-t-[3px] border-black pt-3 text-[9.5pt] leading-snug">
        <p className="font-extrabold">Informational only — not legal advice.</p>
        <p className="mt-0.5">{briefing.disclaimer}</p>
      </div>
    </article>
  );
}

function usePrintTrigger() {
  const instanceId = useId();
  const [activeBriefing, setActiveBriefing] = useState<PrintBriefingData | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onOtherPrintStart = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string }>).detail;
      if (detail?.id !== instanceId) {
        cleanupRef.current?.();
        cleanupRef.current = null;
        setActiveBriefing(null);
      }
    };
    window.addEventListener(PRINT_START_EVENT, onOtherPrintStart);
    return () => {
      window.removeEventListener(PRINT_START_EVENT, onOtherPrintStart);
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [instanceId]);

  const triggerPrint = useCallback(
    (briefing: PrintBriefingData) => {
      if (typeof window === "undefined" || typeof document === "undefined") return;

      window.dispatchEvent(
        new CustomEvent(PRINT_START_EVENT, { detail: { id: instanceId } })
      );
      cleanupRef.current?.();

      flushSync(() => {
        setActiveBriefing(briefing);
      });

      let cleaned = false;
      const mediaQuery =
        typeof window.matchMedia === "function" ? window.matchMedia("print") : null;

      const handleMediaChange = (event: MediaQueryListEvent) => {
        if (!event.matches) finish();
      };

      const finish = () => {
        if (cleaned) return;
        cleaned = true;
        document.body.removeAttribute("data-bb-print-active");
        window.removeEventListener("afterprint", finish);
        mediaQuery?.removeEventListener("change", handleMediaChange);
        cleanupRef.current = null;
        setActiveBriefing(null);
      };

      cleanupRef.current = finish;
      document.body.setAttribute("data-bb-print-active", "true");
      window.addEventListener("afterprint", finish);
      mediaQuery?.addEventListener("change", handleMediaChange);

      trackEvent("briefing_printed", {
        kind: briefing.kind === "board-packet" ? "board_packet" : "answer"
      });

      try {
        window.print();
      } catch {
        finish();
      }
    },
    [instanceId]
  );

  const portal =
    activeBriefing && typeof document !== "undefined"
      ? createPortal(<PrintBriefingDocument briefing={activeBriefing} />, document.body)
      : null;

  return { triggerPrint, portal };
}

export type PrintBriefingButtonProps = {
  /** Explicit briefing or board-packet data. When omitted, reads the current assistant message in chat. */
  briefing?: PrintBriefingData | null;
  /** Optional community name fallback when used in chat without PropertyChatContext. */
  communityName?: string;
  /** Button label (defaults to "Print briefing"). */
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  className?: string;
  disabled?: boolean;
  title?: string;
  "aria-label"?: string;
};

function ExplicitPrintBriefingButton({
  briefing,
  label = "Print briefing",
  variant = "outline",
  size = "sm",
  className,
  disabled,
  title,
  "aria-label": ariaLabel
}: PrintBriefingButtonProps & { briefing: PrintBriefingData | null }) {
  const { triggerPrint, portal } = usePrintTrigger();

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled || !briefing}
        title={title}
        aria-label={ariaLabel}
        onClick={() => {
          if (briefing) triggerPrint(briefing);
        }}
        className={cn(
          "bb-no-print hover:bg-[var(--bb-yellow)] hover:text-[#152232]",
          className
        )}
      >
        <Printer className="size-4" aria-hidden="true" />
        {label}
      </Button>
      {portal}
    </>
  );
}

function ChatMessagePrintBriefingButton({
  communityName: communityNameProp,
  label = "Print briefing",
  variant = "outline",
  size = "sm",
  className,
  disabled,
  title,
  "aria-label": ariaLabel
}: PrintBriefingButtonProps) {
  const chat = usePropertyChatContext();
  const parts = useAuiState((s) => s.message.parts) as readonly RawMessagePart[];
  const isRunning = useAuiState((s) => s.message.status?.type === "running");

  const question = useAuiState((s) => {
    const messages = s.thread.messages;
    for (let i = s.message.index - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (msg?.role === "user") {
        const msgParts = msg.parts as readonly RawMessagePart[];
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

  const { triggerPrint, portal } = usePrintTrigger();

  if (isRunning || !answerText) return null;

  const resolvedCommunity = chat?.propertyName || communityNameProp || "HOA Community";

  function handlePrint() {
    const { citations, labelToMarker } = extractChatCitationsWithMap(parts, answerText);
    const briefing = formatCitedAnswerBriefing({
      communityName: resolvedCommunity,
      question: question || `Question about ${resolvedCommunity}`,
      answerMarkdown: answerText,
      citations,
      labelToMarker
    });
    triggerPrint(briefing);
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        title={title ?? `Print cited briefing for ${resolvedCommunity}`}
        aria-label={ariaLabel}
        onClick={handlePrint}
        className={cn(
          "bb-no-print hover:bg-[var(--bb-yellow)] hover:text-[#152232]",
          className
        )}
      >
        <Printer className="size-4" aria-hidden="true" />
        {label}
      </Button>
      {portal}
    </>
  );
}

/**
 * Bold Buddy print button that exports either a cited HOA Bud chat answer
 * (when placed inside a message action bar) or an explicit briefing / board packet.
 */
export function PrintBriefingButton(props: PrintBriefingButtonProps) {
  if (props.briefing !== undefined) {
    return <ExplicitPrintBriefingButton {...props} briefing={props.briefing} />;
  }
  return <ChatMessagePrintBriefingButton {...props} />;
}
