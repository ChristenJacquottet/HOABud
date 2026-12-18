"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, FileText, RotateCcw, Send, Sparkles } from "lucide-react";
import { Bud, type BudMood } from "@/components/bud";
import { PdfViewer } from "@/components/documents/pdf-viewer";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics/posthog";
import {
  DEMO_DOCUMENT_LIST,
  DEMO_SUGGESTED_QUESTIONS,
  getDemoEntryById,
  matchDemoQuestion,
  type DemoAnswer,
  type DemoCitation,
  type DemoDocumentMeta
} from "@/lib/demo/sample-demo";
import { cn } from "@/lib/utils";

type ActivePdfTarget = {
  documentId: string;
  pdfUrl: string;
  title: string;
  page: number;
  quote: string | null;
  citationId: string | null;
};

type DemoMessage =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; answer: DemoAnswer; thinking?: boolean };

const STARTER_ENTRY = getDemoEntryById("fences");

function createStarterMessages(): DemoMessage[] {
  if (!STARTER_ENTRY) return [];
  return [
    {
      id: "starter-user",
      role: "user",
      text: STARTER_ENTRY.suggestedQuestion ?? "How tall can my fence be?"
    },
    {
      id: "starter-assistant",
      role: "assistant",
      answer: STARTER_ENTRY.answer
    }
  ];
}

const NARROW_MEDIA_QUERY = "(max-width: 1023px)";
const subscribeNoop = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

function subscribeNarrowViewer(onStoreChange: () => void) {
  const mq = window.matchMedia(NARROW_MEDIA_QUERY);
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getNarrowViewerSnapshot() {
  return window.matchMedia(NARROW_MEDIA_QUERY).matches;
}

function getServerNarrowViewerSnapshot() {
  return false;
}

function useIsNarrowViewer() {
  return useSyncExternalStore(
    subscribeNarrowViewer,
    getNarrowViewerSnapshot,
    getServerNarrowViewerSnapshot
  );
}

function isCitationActive(activeDoc: ActivePdfTarget | null, citation: DemoCitation): boolean {
  if (!activeDoc) return false;
  if (activeDoc.citationId === citation.id) return true;
  return activeDoc.documentId === citation.documentId && activeDoc.page === citation.page;
}

function renderInlineSegments(
  text: string,
  citations: DemoCitation[],
  activeDoc: ActivePdfTarget | null,
  onOpenCitation: (citation: DemoCitation, trigger: HTMLElement | null) => void
): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\[S\d+\])/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, index) => {
    if (!part) return null;

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`b-${index}`} className="font-extrabold">
          {part.slice(2, -2)}
        </strong>
      );
    }

    const citeMatch = part.match(/^\[(S\d+)\]$/);
    if (citeMatch) {
      const label = citeMatch[1];
      const citation = citations.find((c) => c.label === label);
      if (!citation) return <Fragment key={`t-${index}`}>{part}</Fragment>;

      const active = isCitationActive(activeDoc, citation);
      return (
        <button
          key={`c-${index}-${citation.id}`}
          type="button"
          aria-pressed={active}
          aria-label={`Source ${citation.number}: ${citation.fileName}, page ${citation.page}`}
          title={`${citation.fileName}, page ${citation.page}`}
          onClick={(event) => onOpenCitation(citation, event.currentTarget)}
          className={cn(
            "mx-0.5 inline-grid size-6 -translate-y-0.5 cursor-pointer place-items-center rounded-full border-2 border-border align-middle text-[13px] leading-none font-black text-[#152232] tabular-nums transition-colors hover:bg-[var(--bb-yellow)]",
            active ? "bg-[var(--bb-yellow)]" : "bg-[var(--bb-blue)]"
          )}
        >
          {citation.number}
        </button>
      );
    }

    return <Fragment key={`t-${index}`}>{part}</Fragment>;
  });
}

function DemoAnswerBody({
  answer,
  activeDoc,
  onOpenCitation
}: {
  answer: DemoAnswer;
  activeDoc: ActivePdfTarget | null;
  onOpenCitation: (citation: DemoCitation, trigger: HTMLElement | null) => void;
}) {
  const blocks = answer.bodyMarkdown
    .split(/\n\n+/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3 text-[15px] leading-relaxed sm:text-base">
      <p className="text-lg leading-snug font-black tracking-[-0.02em] sm:text-[19px]">
        {answer.headline}
      </p>

      {blocks.map((block, index) => {
        if (block.startsWith(">")) {
          const quoteText = block.replace(/^>\s?/, "").trim();
          return (
            <blockquote
              key={`q-${index}`}
              className="font-doc rounded-[6px] border-[3px] border-l-[10px] border-border bg-[var(--bb-yellow)] px-4 py-3 text-[14px] leading-relaxed text-[#152232] sm:text-[15px]"
            >
              {renderInlineSegments(quoteText, answer.citations, activeDoc, onOpenCitation)}
            </blockquote>
          );
        }

        return (
          <p key={`p-${index}`} className="leading-relaxed">
            {renderInlineSegments(block, answer.citations, activeDoc, onOpenCitation)}
          </p>
        );
      })}
    </div>
  );
}

const STARTER_ACTIVE_DOC: ActivePdfTarget | null = STARTER_ENTRY?.answer.citations[0]
  ? {
      documentId: STARTER_ENTRY.answer.citations[0].documentId,
      pdfUrl: STARTER_ENTRY.answer.citations[0].pdfUrl,
      title: `${STARTER_ENTRY.answer.citations[0].fileName}, p. ${STARTER_ENTRY.answer.citations[0].page}`,
      page: STARTER_ENTRY.answer.citations[0].page,
      quote: STARTER_ENTRY.answer.citations[0].quote,
      citationId: STARTER_ENTRY.answer.citations[0].id
    }
  : null;

export function DemoSandbox() {
  const isNarrow = useIsNarrowViewer();
  const isHydrated = useSyncExternalStore(subscribeNoop, getClientHydrated, getServerHydrated);
  const [messages, setMessages] = useState<DemoMessage[]>(() => createStarterMessages());
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [activeDocState, setActiveDocState] = useState<ActivePdfTarget | "auto" | null>("auto");

  const activeDoc =
    activeDocState === "auto" ? (isHydrated && !isNarrow ? STARTER_ACTIVE_DOC : null) : activeDocState;

  const threadScrollRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const thinkingTimerRef = useRef<number | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const activeDocRef = useRef<ActivePdfTarget | null>(null);

  useEffect(() => {
    activeDocRef.current = activeDoc;
  }, [activeDoc]);

  useEffect(() => {
    return () => {
      if (thinkingTimerRef.current !== null) {
        window.clearTimeout(thinkingTimerRef.current);
      }
    };
  }, []);

  const scrollThreadToBottom = useCallback(() => {
    const el = threadScrollRef.current;
    if (!el) return;
    const prefersReducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    });
  }, []);

  const openCitation = useCallback((citation: DemoCitation, trigger: HTMLElement | null = null) => {
    if (trigger) {
      lastTriggerRef.current = trigger;
    } else if (document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
    setActiveDocState({
      documentId: citation.documentId,
      pdfUrl: citation.pdfUrl,
      title: `${citation.fileName}, p. ${citation.page}`,
      page: citation.page,
      quote: citation.quote,
      citationId: citation.id
    });
    trackEvent("demo_citation_opened", {
      document_slug: citation.slug,
      page_number: citation.page
    });
  }, []);

  const openLibraryDocument = useCallback((doc: DemoDocumentMeta, trigger: HTMLElement | null = null) => {
    if (trigger) {
      lastTriggerRef.current = trigger;
    } else if (document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
    setActiveDocState({
      documentId: doc.documentId,
      pdfUrl: doc.pdfUrl,
      title: doc.fileName,
      page: 1,
      quote: null,
      citationId: null
    });
  }, []);

  const closeDocument = useCallback(() => {
    setActiveDocState(null);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (trigger && document.contains(trigger)) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const submitQuestion = useCallback(
    (rawQuestion: string, options?: { presetEntryId?: string; source?: "suggested" | "typed" }) => {
      const trimmed = rawQuestion.trim();
      if (!trimmed || isThinking) return;

      if (thinkingTimerRef.current !== null) {
        window.clearTimeout(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
      }

      const presetEntryId = options?.presetEntryId;
      const source = options?.source ?? "typed";
      const preset = presetEntryId ? getDemoEntryById(presetEntryId)?.answer : undefined;
      const resolvedAnswer = preset ?? matchDemoQuestion(trimmed);
      const topicId = resolvedAnswer.found
        ? presetEntryId ?? resolvedAnswer.id.replace(/^answer-/, "")
        : null;

      trackEvent("demo_question_submitted", {
        source,
        matched: resolvedAnswer.found,
        topic_id: topicId
      });

      const stamp = Date.now();
      const userId = `u-${stamp}`;
      const assistantId = `a-${stamp}`;

      setInput("");
      setIsThinking(true);
      setMessages((prev) => [
        ...prev,
        { id: userId, role: "user", text: trimmed },
        { id: assistantId, role: "assistant", answer: resolvedAnswer, thinking: true }
      ]);
      scrollThreadToBottom();

      const prefersReducedMotion =
        typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const delayMs = prefersReducedMotion ? 0 : 220;

      thinkingTimerRef.current = window.setTimeout(() => {
        thinkingTimerRef.current = null;
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantId && msg.role === "assistant" ? { ...msg, thinking: false } : msg
          )
        );
        setIsThinking(false);
        scrollThreadToBottom();

        // Keep desktop split pane synced when already open so a stale PDF never sits beside a new answer.
        const desktopNow =
          typeof window !== "undefined" && !window.matchMedia("(max-width: 1023px)").matches;
        if (desktopNow && activeDocRef.current !== null) {
          if (resolvedAnswer.found && resolvedAnswer.citations[0]) {
            const first = resolvedAnswer.citations[0];
            setActiveDocState({
              documentId: first.documentId,
              pdfUrl: first.pdfUrl,
              title: `${first.fileName}, p. ${first.page}`,
              page: first.page,
              quote: first.quote,
              citationId: first.id
            });
          } else {
            setActiveDocState(null);
          }
        }
      }, delayMs);
    },
    [isThinking, scrollThreadToBottom]
  );

  const handleReset = useCallback(() => {
    if (thinkingTimerRef.current !== null) {
      window.clearTimeout(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
    setIsThinking(false);
    setMessages([]);
    setActiveDocState(null);
    setInput("");
    composerRef.current?.focus();
  }, []);

  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.role === "assistant") return messages[i].id;
    }
    return null;
  }, [messages]);

  return (
    <div className="flex min-h-[calc(100svh-76px)] flex-col bg-background text-foreground lg:h-[calc(100svh-76px)] lg:min-h-[600px] lg:overflow-hidden">
      {/* Top Magnolia Creek sandbox header */}
      <div className="shrink-0 border-b-[4px] border-border bg-secondary px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[6px] border-[3px] border-border bg-[var(--bb-yellow)] text-sm font-black text-[#152232] bb-shadow-sm">
              MC
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg leading-tight font-black tracking-[-0.025em] sm:text-xl">
                  Magnolia Creek HOA
                </h1>
                <span className="rounded-[6px] border-2 border-border bg-[var(--bb-green)] px-2 py-0.5 text-xs font-extrabold text-[#152232]">
                  Live sandbox · No account needed
                </span>
              </div>
              <p className="truncate text-xs font-bold text-muted-foreground sm:text-sm">
                Austin, TX · Ask anything across 3 real sample PDFs and inspect the highlighted source page
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden text-xs font-extrabold tracking-[0.04em] text-muted-foreground uppercase xl:inline">
              Sample PDFs:
            </span>
            {DEMO_DOCUMENT_LIST.map((doc) => {
              const isDocOpen = activeDoc?.documentId === doc.documentId;
              return (
                <button
                  key={doc.slug}
                  type="button"
                  aria-pressed={isDocOpen}
                  onClick={(event) => openLibraryDocument(doc, event.currentTarget)}
                  className={cn(
                    "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border-2 border-border px-2.5 py-1 text-xs font-extrabold text-[#152232] bb-shadow-sm bb-press-sm",
                    isDocOpen ? "bg-[var(--bb-yellow)]" : "bg-card text-card-foreground hover:bg-[var(--bb-blue)] hover:text-[#152232]"
                  )}
                >
                  <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{doc.shortTitle}</span>
                  <span className="opacity-75">({doc.pageCount}p)</span>
                </button>
              );
            })}

            {messages.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleReset}
                className="min-h-9 px-2.5"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Friendly signup CTA strip */}
      <div className="shrink-0 border-b-[3px] border-border bg-[var(--bb-yellow)] px-4 py-2 text-[#152232] sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5">
          <p className="flex items-center gap-2 text-sm font-extrabold sm:text-[15px]">
            <Sparkles className="size-4 shrink-0" aria-hidden="true" />
            <span>Upload your own community&apos;s PDFs — 14 days free</span>
            <span className="hidden font-medium text-[#152232]/85 md:inline">
              · No card required. OCR reads crooked scans too.
            </span>
          </p>
          <Button asChild size="xs" variant="outline" className="min-h-8 bg-[#FFFDF9] text-[#152232]">
            <Link
              href="/signup"
              onClick={() => trackEvent("demo_signup_cta_clicked", { placement: "banner" })}
            >
              Start free trial
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Split-pane chat + live PdfViewer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <section
          aria-label="Magnolia Creek demo chat"
          className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background"
        >
          {/* Scrollable message feed */}
          <div
            ref={threadScrollRef}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6"
            aria-live="polite"
          >
            <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-5">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-6 text-center sm:py-10">
                  <div className="mb-1 w-24 sm:w-28">
                    <Bud mood="wave" sticker className="w-full" />
                  </div>
                  <h2 className="text-balance text-[clamp(1.65rem,3vw,2.35rem)] leading-none font-black tracking-[-0.035em]">
                    Ask about Magnolia Creek HOA
                  </h2>
                  <p className="max-w-[46ch] text-[15px] text-muted-foreground sm:text-base">
                    Pick a question below or type your own. Click any citation pill or{" "}
                    <strong className="font-extrabold text-foreground">Show me the page</strong> button to open the real PDF with the cited passage highlighted.
                  </p>
                  <div className="mt-2 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                    {DEMO_SUGGESTED_QUESTIONS.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() =>
                          submitQuestion(chip.question, {
                            source: "suggested",
                            presetEntryId: chip.id === "drones-not-found" ? undefined : chip.id
                          })
                        }
                        className={cn(
                          "min-h-14 cursor-pointer rounded-lg border-[3px] border-border px-4 py-2.5 text-left text-[15px] font-extrabold bb-shadow bb-press",
                          chip.isNotFoundExample
                            ? "bg-secondary text-foreground hover:bg-[var(--bb-blue)] hover:text-[#152232]"
                            : "bg-card text-card-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                        )}
                      >
                        {chip.question}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.role === "user") {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-lg border-[3px] border-border bg-[var(--bb-blue)] px-4 py-2.5 text-[15px] font-extrabold text-[#152232] bb-shadow sm:text-base">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  const isLast = msg.id === lastAssistantId;
                  const mood: BudMood = msg.thinking
                    ? "thinking"
                    : isLast
                      ? msg.answer.found
                        ? "found"
                        : "notfound"
                      : "logo";

                  return (
                    <div
                      key={msg.id}
                      className="grid grid-cols-[34px_minmax(0,1fr)] items-start gap-2.5 sm:grid-cols-[44px_minmax(0,1fr)] sm:gap-3.5"
                    >
                      <div className="mt-1 w-full">
                        <Bud mood={mood} className="w-full" />
                      </div>

                      <div className="min-w-0">
                        {msg.thinking ? (
                          <div
                            className="rounded-lg border-[3px] border-border bg-card p-4 text-sm font-extrabold text-foreground bb-shadow sm:p-5"
                            role="status"
                          >
                            Checking Magnolia Creek&apos;s 3 documents…
                          </div>
                        ) : (
                          <div className="rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow sm:p-5">
                            <DemoAnswerBody
                              answer={msg.answer}
                              activeDoc={activeDoc}
                              onOpenCitation={openCitation}
                            />

                            {msg.answer.citations.length > 0 ? (
                              <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t-[3px] border-border pt-3.5">
                                {msg.answer.citations.map((citation) => {
                                  const isOpen = isCitationActive(activeDoc, citation);
                                  return (
                                    <button
                                      key={citation.id}
                                      type="button"
                                      aria-pressed={isOpen}
                                      onClick={(event) => openCitation(citation, event.currentTarget)}
                                      className={cn(
                                        "inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-lg border-[3px] border-border px-3.5 py-2 text-left text-sm font-extrabold text-[#152232] bb-shadow-sm bb-press-sm",
                                        isOpen ? "bg-[var(--bb-yellow)]" : "bg-[var(--bb-blue)]"
                                      )}
                                    >
                                      <FileText className="size-4.5 shrink-0" aria-hidden="true" />
                                      <span className="truncate">
                                        Show me the page: {citation.fileName}
                                      </span>
                                      <span className="shrink-0 rounded-[4px] border-2 border-[#152232] bg-[#FFFDF9] px-1.5 py-0.5 text-xs font-black tabular-nums text-[#152232]">
                                        page {citation.page}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-border pt-3 text-xs font-bold text-muted-foreground sm:text-sm">
                                <span>Want to double-check the source PDFs yourself?</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {DEMO_DOCUMENT_LIST.map((doc) => (
                                    <button
                                      key={doc.slug}
                                      type="button"
                                      onClick={(event) => openLibraryDocument(doc, event.currentTarget)}
                                      className="cursor-pointer rounded-[6px] border-2 border-border bg-secondary px-2.5 py-1 text-xs font-extrabold text-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                                    >
                                      Open {doc.shortTitle}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick-ask chips + composer */}
          <div className="shrink-0 border-t-[3px] border-border bg-background px-4 pt-3 pb-3 sm:px-6 sm:pb-4">
            <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-2.5">
              {messages.length > 0 ? (
                <div
                  className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
                  role="group"
                  aria-label="Suggested sample questions"
                >
                  <span className="shrink-0 text-xs font-extrabold tracking-[0.04em] text-muted-foreground uppercase">
                    Try asking:
                  </span>
                  {DEMO_SUGGESTED_QUESTIONS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      disabled={isThinking}
                      onClick={() =>
                        submitQuestion(chip.question, {
                          source: "suggested",
                          presetEntryId: chip.id === "drones-not-found" ? undefined : chip.id
                        })
                      }
                      className={cn(
                        "shrink-0 cursor-pointer rounded-[6px] border-2 border-border px-2.5 py-1 text-xs font-extrabold bb-shadow-sm bb-press-sm disabled:opacity-50",
                        chip.isNotFoundExample
                          ? "bg-secondary text-foreground hover:bg-[var(--bb-blue)] hover:text-[#152232]"
                          : "bg-card text-card-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                      )}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitQuestion(input);
                }}
                className="flex w-full items-end gap-2.5"
              >
                <div className="flex min-w-0 flex-1 rounded-lg border-[3px] border-border bg-card px-3.5 py-2 focus-within:outline-[3px] focus-within:outline-offset-[2px] focus-within:outline-ring">
                  <label htmlFor="demo-question-input" className="sr-only">
                    Ask a question about Magnolia Creek HOA
                  </label>
                  <textarea
                    id="demo-question-input"
                    ref={composerRef}
                    rows={1}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        submitQuestion(input);
                      }
                    }}
                    placeholder="Ask about fences, pets, Airbnb, boat trailers, pool hours, or drones…"
                    enterKeyHint="send"
                    className="max-h-32 min-h-8 w-full resize-none bg-transparent py-0.5 text-base leading-6 font-medium text-foreground placeholder:text-muted-foreground outline-none"
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={!input.trim() || isThinking}
                  aria-label="Ask Bud"
                  className="min-h-[52px] shrink-0 px-5"
                >
                  <Send className="size-4" aria-hidden="true" />
                  Ask
                </Button>
              </form>

              <p className="text-center text-xs font-medium text-muted-foreground sm:text-[13px]">
                Instant local demo over Magnolia Creek&apos;s 3 sample PDFs. Bud shows what the documents say — not legal advice.
              </p>
            </div>
          </div>
        </section>

        {/* Desktop side-by-side live PdfViewer */}
        {activeDoc && !isNarrow ? (
          <aside
            className="w-[46%] max-w-[740px] shrink-0 border-l-[4px] border-border"
            aria-label="Source document"
          >
            <PdfViewer
              documentId={activeDoc.documentId}
              pdfUrl={activeDoc.pdfUrl}
              title={activeDoc.title}
              initialPage={activeDoc.page}
              quote={activeDoc.quote}
              isMobile={false}
              onClose={closeDocument}
            />
          </aside>
        ) : null}
      </div>

      {/* Mobile / tablet full-screen PdfViewer modal with "Back to answer" */}
      {activeDoc && isNarrow ? (
        <div
          className="fixed inset-0 z-50 bg-secondary"
          role="dialog"
          aria-modal="true"
          aria-label={activeDoc.title}
        >
          <PdfViewer
            documentId={activeDoc.documentId}
            pdfUrl={activeDoc.pdfUrl}
            title={activeDoc.title}
            initialPage={activeDoc.page}
            quote={activeDoc.quote}
            isMobile
            mobileBackLabel="Back to answer"
            onClose={closeDocument}
          />
        </div>
      ) : null}
    </div>
  );
}
