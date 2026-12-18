"use client";

import { useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import {
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send
} from "lucide-react";
import { Bud, type BudMood } from "@/components/bud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DOCUMENT_TYPE_META } from "@/lib/documents/doc-types";
import {
  DEFAULT_PORTAL_WELCOME,
  formatPortalPageLabel,
  getContrastInk,
  PORTAL_DISCLAIMER,
  PORTAL_SUGGESTED_QUESTIONS,
  sanitizeBrandColor,
  type PortalAskResponse,
  type PortalCitation
} from "@/lib/portal/helpers";
import { cn } from "@/lib/utils";

type ResidentPortalClientProps = {
  slug: string;
  communityName: string;
  brandColor: string;
  welcomeText: string | null;
  requiresPasscode: boolean;
  showBranding: boolean;
  publishedDocumentCount: number;
  embed: boolean;
};

type PortalTurn = {
  id: string;
  question: string;
  answer: string;
  citations: PortalCitation[];
  found: boolean;
  escalated: boolean;
};

type EscalationDraft = {
  question: string;
  senderName: string;
  senderContact: string;
};

function EscalationForm({
  slug,
  passcode,
  initialQuestion,
  draft,
  onDraftChange,
  onInvalidPasscode,
  onSubmitted,
  onCancel
}: {
  slug: string;
  passcode: string;
  initialQuestion: string;
  draft?: EscalationDraft;
  onDraftChange: (next: EscalationDraft) => void;
  onInvalidPasscode: (message: string) => void;
  onSubmitted: () => void;
  onCancel?: () => void;
}) {
  const fieldId = useId();
  const questionId = `${fieldId}-question`;
  const nameId = `${fieldId}-name`;
  const contactId = `${fieldId}-contact`;
  const question = draft?.question ?? initialQuestion;
  const senderName = draft?.senderName ?? "";
  const senderContact = draft?.senderContact ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function updateDraft(patch: Partial<EscalationDraft>) {
    onDraftChange({
      question,
      senderName,
      senderContact,
      ...patch
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 2) {
      setError("Please enter your question before sending.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/portal/${encodeURIComponent(slug)}/escalate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          senderName: senderName.trim() || undefined,
          senderContact: senderContact.trim() || undefined,
          passcode: passcode || undefined
        })
      });
      const data = (await response.json().catch(() => null)) as
        | { submitted?: boolean; error?: string; code?: string }
        | null;

      if (response.status === 401 && data?.code === "INVALID_PASSCODE") {
        onInvalidPasscode(data.error ?? "Please re-enter the community passcode.");
        return;
      }

      if (!response.ok || !data?.submitted) {
        setError(data?.error ?? "Could not send your question right now. Please try again.");
        return;
      }

      setSubmitted(true);
      onSubmitted();
    } catch {
      setError("Network error while sending your question. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-lg border-[3px] border-[#152232] bg-[#86B16C] px-4 py-3 text-sm font-bold text-[#152232] shadow-[3px_3px_0_#152232]"
      >
        <CheckCircle2 className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-black">Sent to your community manager.</p>
          <p className="mt-0.5 font-medium">
            Your question is in their inbox. If you left an email or phone number, they can follow up with you there.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-lg border-[3px] border-[#152232] bg-[#F2EFE8] p-3.5 sm:p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-black text-[#152232]">Send this question to your manager</p>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-[6px] px-2 py-0.5 text-xs font-extrabold text-[#152232] underline decoration-2 underline-offset-2"
          >
            Close
          </button>
        ) : null}
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={questionId} className="text-xs font-extrabold uppercase tracking-[0.04em] text-[#152232]">
          Question
        </Label>
        <Textarea
          id={questionId}
          value={question}
          onChange={(event) => updateDraft({ question: event.target.value })}
          rows={2}
          maxLength={2000}
          required
          disabled={submitting}
          placeholder="What would you like your manager to clarify?"
          className="min-h-16 border-[#152232] bg-[#FFFDF9] text-sm text-[#152232] placeholder:text-[#455264]"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor={nameId} className="text-xs font-extrabold uppercase tracking-[0.04em] text-[#152232]">
            Your name <span className="font-semibold normal-case tracking-normal opacity-75">(optional)</span>
          </Label>
          <Input
            id={nameId}
            value={senderName}
            onChange={(event) => updateDraft({ senderName: event.target.value })}
            maxLength={120}
            disabled={submitting}
            placeholder="Alex Rivera"
            className="h-10 border-[#152232] bg-[#FFFDF9] text-sm text-[#152232] placeholder:text-[#455264]"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={contactId} className="text-xs font-extrabold uppercase tracking-[0.04em] text-[#152232]">
            Email or phone <span className="font-semibold normal-case tracking-normal opacity-75">(optional)</span>
          </Label>
          <Input
            id={contactId}
            value={senderContact}
            onChange={(event) => updateDraft({ senderContact: event.target.value })}
            maxLength={200}
            disabled={submitting}
            placeholder="alex@example.com"
            className="h-10 border-[#152232] bg-[#FFFDF9] text-sm text-[#152232] placeholder:text-[#455264]"
          />
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-[6px] border-2 border-[#152232] bg-[#FEF08A] px-3 py-2 text-xs font-extrabold text-[#152232]"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="submit"
          size="sm"
          disabled={submitting || question.trim().length < 2}
          className="border-[#152232] bg-[#152232] text-[#FAF8F4] shadow-[3px_3px_0_#4198CE]"
        >
          {submitting ? (
            <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Send aria-hidden="true" />
          )}
          {submitting ? "Sending…" : "Send to manager"}
        </Button>
      </div>
    </form>
  );
}

export function ResidentPortalClient({
  slug,
  communityName,
  brandColor,
  welcomeText,
  requiresPasscode,
  showBranding,
  publishedDocumentCount,
  embed
}: ResidentPortalClientProps) {
  const safeAccent = sanitizeBrandColor(brandColor);
  const accentText = getContrastInk(safeAccent);
  const welcomeCopy = welcomeText?.trim() || DEFAULT_PORTAL_WELCOME;

  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcode, setPasscode] = useState("");
  const [unlocked, setUnlocked] = useState(!requiresPasscode);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<PortalTurn[]>([]);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [activeEscalationId, setActiveEscalationId] = useState<string | null>(null);
  const [standaloneEscalationOpen, setStandaloneEscalationOpen] = useState(false);
  const [escalationDrafts, setEscalationDrafts] = useState<Record<string, EscalationDraft>>({});
  const [mood, setMood] = useState<BudMood>("idle");

  function updateEscalationDraft(key: string, next: EscalationDraft) {
    setEscalationDrafts((previous) => ({ ...previous, [key]: next }));
  }

  function clearEscalationDraft(key: string) {
    setEscalationDrafts((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  const nextTurnId = useRef(1);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const portalThemeStyle = {
    "--bb-shadow-color": "#152232",
    "--border": "#152232",
    "--input": "#152232",
    "--ring": "#152232",
    "--card": "#FFFDF9",
    "--card-foreground": "#152232",
    "--muted-foreground": "#455264",
    "--portal-accent": safeAccent,
    "--portal-accent-ink": accentText
  } as CSSProperties;

  function handleUnlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setPasscodeError("Enter your community passcode to continue.");
      return;
    }
    setPasscode(trimmed);
    setPasscodeError(null);
    setUnlocked(true);
  }

  function handleInvalidPasscode(message: string) {
    setPasscode("");
    setPasscodeInput("");
    setPasscodeError(message);
    setUnlocked(false);
    setMood("shy");
  }

  async function submitQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (trimmed.length < 2 || asking) return;

    setAsking(true);
    setAskError(null);
    setMood("thinking");

    try {
      const response = await fetch(`/api/portal/${encodeURIComponent(slug)}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          passcode: passcode || undefined
        })
      });

      const data = (await response.json().catch(() => null)) as
        | (PortalAskResponse & { error?: string; code?: string })
        | null;

      if (response.status === 401 && data?.code === "INVALID_PASSCODE") {
        handleInvalidPasscode(data.error ?? "That passcode didn't match. Please try again.");
        setQuestion(trimmed);
        return;
      }

      if (!response.ok || !data || typeof data.answer !== "string") {
        setAskError(data?.error ?? "Could not answer that question right now. Please try again.");
        setMood("oops");
        return;
      }

      const id = `turn-${nextTurnId.current++}`;
      setTurns((previous) => [
        ...previous,
        {
          id,
          question: trimmed,
          answer: data.answer,
          citations: Array.isArray(data.citations) ? data.citations : [],
          found: Boolean(data.found),
          escalated: false
        }
      ]);
      setQuestion("");
      setMood(data.found ? "found" : "notfound");
      if (!data.found) {
        setActiveEscalationId(id);
      }
      if (!embed) {
        requestAnimationFrame(() => {
          bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
        });
      }
    } catch {
      setAskError("Network error while searching published rules. Please try again.");
      setMood("oops");
    } finally {
      setAsking(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion(question);
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitQuestion(question);
    }
  }

  const docCountLabel =
    publishedDocumentCount === 1
      ? "1 published document"
      : `${publishedDocumentCount} published documents`;

  return (
    <div
      style={portalThemeStyle}
      className={cn(
        "bg-[#FAF8F4] text-[#152232]",
        embed ? "min-h-full p-2.5 sm:p-3.5" : "min-h-svh px-4 py-6 sm:px-6 sm:py-10"
      )}
    >
      <main
        className={cn(
          "mx-auto flex w-full flex-col",
          embed ? "max-w-3xl gap-3" : "max-w-3xl gap-5"
        )}
      >
        {/* Header Card */}
        <header
          className={cn(
            "overflow-hidden rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9]",
            embed ? "shadow-[3px_3px_0_#152232]" : "shadow-[5px_5px_0_#152232]"
          )}
        >
          <div
            className={cn(
              "flex items-center justify-between gap-3 border-b-[3px] border-[#152232]",
              embed ? "px-3.5 py-2.5" : "px-5 py-3.5"
            )}
            style={{ backgroundColor: "var(--portal-accent)", color: "var(--portal-accent-ink)" }}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={cn(
                  "shrink-0 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] p-1",
                  embed ? "size-9" : "size-11"
                )}
              >
                <Bud mood={mood} hoverMood="wink" className="size-full [--bud-ink:#152232]" />
              </div>
              <div className="min-w-0">
                <h1
                  className={cn(
                    "truncate font-black tracking-[-0.03em]",
                    embed ? "text-lg leading-tight" : "text-2xl leading-tight"
                  )}
                >
                  {communityName}
                </h1>
                <p className="text-xs font-extrabold opacity-90">Resident Q&amp;A Portal</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden rounded-[6px] border-2 border-[#152232] bg-[#FFFDF9] px-2.5 py-1 text-xs font-black text-[#152232] sm:inline-flex">
                {docCountLabel}
              </span>
              {requiresPasscode && unlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    setUnlocked(false);
                    setPasscode("");
                    setPasscodeInput("");
                    setPasscodeError(null);
                  }}
                  title="Change community passcode"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border-2 border-[#152232] bg-[#FFFDF9] px-2 py-1 text-xs font-extrabold text-[#152232] bb-press-sm"
                >
                  <Lock className="size-3" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Passcode</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Persistent non-legal-advice disclaimer strip */}
          <div
            role="note"
            className="flex items-start gap-2 border-b-[3px] border-[#152232] bg-[#FEF08A] px-4 py-2 text-xs font-extrabold leading-snug text-[#152232] sm:items-center sm:px-5"
          >
            <Info className="mt-0.5 size-3.5 shrink-0 sm:mt-0" aria-hidden="true" />
            <p>{PORTAL_DISCLAIMER}</p>
          </div>

          {!embed || unlocked ? (
            <p className={cn("font-medium text-[#152232]/85", embed ? "px-3.5 py-2.5 text-sm" : "px-5 py-3.5 text-[15px]")}>
              {welcomeCopy}
            </p>
          ) : null}
        </header>

        {/* Passcode Gate */}
        {!unlocked ? (
          <section
            aria-labelledby="passcode-heading"
            className="rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] p-5 shadow-[4px_4px_0_#152232] sm:p-6"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-10 items-center justify-center rounded-lg border-[3px] border-[#152232] bg-[#F2EFE8]">
                <Lock className="size-5 text-[#152232]" aria-hidden="true" />
              </span>
              <div>
                <h2 id="passcode-heading" className="text-lg font-black tracking-[-0.02em] text-[#152232]">
                  Enter community passcode
                </h2>
                <p className="text-sm font-medium text-[#455264]">
                  This community&apos;s resident Q&amp;A is protected by a shared passcode.
                </p>
              </div>
            </div>

            <form onSubmit={handleUnlock} className="mt-4 grid gap-3 sm:flex sm:items-end">
              <div className="grid flex-1 gap-1.5">
                <Label htmlFor="portal-passcode" className="text-xs font-extrabold uppercase tracking-[0.04em] text-[#152232]">
                  Passcode
                </Label>
                <Input
                  id="portal-passcode"
                  type="password"
                  value={passcodeInput}
                  onChange={(event) => setPasscodeInput(event.target.value)}
                  autoComplete="off"
                  required
                  placeholder="Enter passcode"
                  className="border-[#152232] bg-[#FFFDF9] text-[#152232] placeholder:text-[#455264]"
                />
              </div>
              <Button
                type="submit"
                className="border-[#152232] shadow-[4px_4px_0_#152232]"
                style={{ backgroundColor: "var(--portal-accent)", color: "var(--portal-accent-ink)" }}
              >
                Continue
              </Button>
            </form>

            {passcodeError ? (
              <p
                role="alert"
                className="mt-3 rounded-[6px] border-2 border-[#152232] bg-[#FEF08A] px-3 py-2 text-sm font-extrabold text-[#152232]"
              >
                {passcodeError}
              </p>
            ) : null}
          </section>
        ) : (
          <>
            {/* Empty State when no docs are published yet */}
            {publishedDocumentCount === 0 ? (
              <section className="grid gap-4 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] p-5 shadow-[4px_4px_0_#152232]">
                <div className="flex items-start gap-3">
                  <div className="w-14 shrink-0">
                    <Bud mood="sleep" className="w-full [--bud-ink:#152232]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-[#152232]">
                      No documents published yet
                    </h2>
                    <p className="mt-1 text-sm font-medium text-[#455264]">
                      Your community manager hasn&apos;t shared any governing documents to this portal yet. You can still send a question directly to them below.
                    </p>
                  </div>
                </div>
                <EscalationForm
                  slug={slug}
                  passcode={passcode}
                  initialQuestion=""
                  draft={escalationDrafts.empty}
                  onDraftChange={(next) => updateEscalationDraft("empty", next)}
                  onInvalidPasscode={handleInvalidPasscode}
                  onSubmitted={() => {
                    clearEscalationDraft("empty");
                    setMood("found");
                  }}
                />
              </section>
            ) : (
              <>
                {/* Conversation / Answers */}
                {turns.length > 0 ? (
                  <section aria-live="polite" className="flex flex-col gap-4">
                    {turns.map((turn) => {
                      const isEscalationOpen = activeEscalationId === turn.id;
                      return (
                        <article
                          key={turn.id}
                          className="overflow-hidden rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] shadow-[4px_4px_0_#152232]"
                        >
                          <div className="border-b-[3px] border-[#152232] bg-[#F2EFE8] px-4 py-3">
                            <p className="text-[11px] font-black uppercase tracking-[0.06em] text-[#455264]">
                              Your question
                            </p>
                            <p className="mt-0.5 text-[15px] font-extrabold text-[#152232]">
                              {turn.question}
                            </p>
                          </div>

                          <div className="grid gap-3.5 px-4 py-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-[6px] border-2 border-[#152232] px-2.5 py-0.5 text-xs font-black text-[#152232]",
                                  turn.found ? "bg-[#86B16C]" : "bg-[#FEF08A]"
                                )}
                              >
                                {turn.found ? "From published docs" : "Not found in published docs"}
                              </span>
                            </div>

                            <div className="space-y-2 text-[15px] leading-relaxed font-medium text-[#152232]">
                              {turn.answer
                                .split(/\n{2,}/)
                                .map((paragraph) => paragraph.trim())
                                .filter(Boolean)
                                .map((paragraph, index) => (
                                  <p key={`${turn.id}-p-${index}`} className="whitespace-pre-line">
                                    {paragraph}
                                  </p>
                                ))}
                            </div>

                            {turn.citations.length > 0 ? (
                              <div className="grid gap-1.5 border-t-2 border-dashed border-[#152232]/25 pt-3">
                                <p className="text-[11px] font-black uppercase tracking-[0.06em] text-[#455264]">
                                  Sources cited
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {turn.citations.map((citation, index) => {
                                    const pages = formatPortalPageLabel(
                                      citation.pageStart,
                                      citation.pageEnd
                                    );
                                    const docTypeLabel = citation.docType
                                      ? DOCUMENT_TYPE_META[citation.docType].shortLabel
                                      : null;
                                    return (
                                      <span
                                        key={`${turn.id}-cite-${index}`}
                                        className="inline-flex max-w-full items-center gap-1.5 rounded-lg border-2 border-[#152232] bg-[#4198CE] px-2.5 py-1.5 text-xs font-extrabold text-[#152232] shadow-[2px_2px_0_#152232]"
                                      >
                                        <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                                        {docTypeLabel ? (
                                          <span className="shrink-0 rounded-[4px] border border-[#152232] bg-[#FEF08A] px-1 py-0.5 text-[10px] font-black uppercase leading-none">
                                            {docTypeLabel}
                                          </span>
                                        ) : null}
                                        <span className="truncate">{citation.documentName}</span>
                                        {pages ? (
                                          <span className="shrink-0 rounded-[4px] border border-[#152232] bg-[#FFFDF9] px-1.5 py-0.5 text-[11px] font-black tabular-nums leading-none">
                                            {pages}
                                          </span>
                                        ) : null}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : null}

                            <div className="border-t-2 border-[#152232]/15 pt-3">
                              {isEscalationOpen ? (
                                <EscalationForm
                                  slug={slug}
                                  passcode={passcode}
                                  initialQuestion={turn.question}
                                  draft={escalationDrafts[turn.id]}
                                  onDraftChange={(next) => updateEscalationDraft(turn.id, next)}
                                  onInvalidPasscode={handleInvalidPasscode}
                                  onSubmitted={() => {
                                    clearEscalationDraft(turn.id);
                                    setTurns((previous) =>
                                      previous.map((item) =>
                                        item.id === turn.id ? { ...item, escalated: true } : item
                                      )
                                    );
                                  }}
                                  onCancel={() => {
                                    clearEscalationDraft(turn.id);
                                    setActiveEscalationId(null);
                                  }}
                                />
                              ) : turn.escalated ? (
                                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#152232]">
                                  <CheckCircle2 className="size-4 text-[#152232]" aria-hidden="true" />
                                  Sent to your community manager.
                                </p>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveEscalationId(turn.id)}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border-2 border-[#152232] bg-[#F2EFE8] px-3 py-1.5 text-xs font-extrabold text-[#152232] shadow-[2px_2px_0_#152232] bb-press-sm"
                                >
                                  <MessageSquare className="size-3.5" aria-hidden="true" />
                                  Still unsure? Send this question to your manager
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </section>
                ) : (
                  /* Suggested Quick Questions */
                  <section className="rounded-lg border-[3px] border-[#152232] bg-[#F2EFE8] p-4 shadow-[4px_4px_0_#152232]">
                    <p className="mb-2.5 text-xs font-black uppercase tracking-[0.06em] text-[#455264]">
                      Quick questions
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {PORTAL_SUGGESTED_QUESTIONS.map((promptText) => (
                        <button
                          key={promptText}
                          type="button"
                          disabled={asking}
                          onClick={() => void submitQuestion(promptText)}
                          className="cursor-pointer rounded-lg border-2 border-[#152232] bg-[#FFFDF9] px-3 py-2.5 text-left text-sm font-extrabold text-[#152232] shadow-[3px_3px_0_#152232] hover:bg-[#FEF08A] bb-press-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {promptText}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Question Composer */}
                <section className="rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] p-3.5 shadow-[4px_4px_0_#152232] sm:p-4">
                  <form onSubmit={handleFormSubmit} className="grid gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="portal-question"
                        className="text-xs font-black uppercase tracking-[0.05em] text-[#152232]"
                      >
                        Ask a question
                      </Label>
                      {turns.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setTurns([]);
                            setActiveEscalationId(null);
                            setAskError(null);
                            setMood("idle");
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-0.5 text-xs font-extrabold text-[#455264] hover:text-[#152232]"
                        >
                          <RotateCcw className="size-3" aria-hidden="true" />
                          Clear
                        </button>
                      ) : null}
                    </div>

                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                      <Textarea
                        id="portal-question"
                        value={question}
                        onChange={(event) => setQuestion(event.target.value)}
                        onKeyDown={handleTextareaKeyDown}
                        rows={2}
                        maxLength={1000}
                        disabled={asking}
                        placeholder="e.g., How long can a guest park in visitor spaces?"
                        className="min-h-14 flex-1 border-[#152232] bg-[#FAF8F4] text-[15px] text-[#152232] placeholder:text-[#455264]"
                      />
                      <Button
                        type="submit"
                        disabled={asking || question.trim().length < 2}
                        className="h-12 shrink-0 border-[#152232] px-5 shadow-[4px_4px_0_#152232]"
                        style={{
                          backgroundColor: "var(--portal-accent)",
                          color: "var(--portal-accent-ink)"
                        }}
                      >
                        {asking ? (
                          <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        ) : (
                          <Send aria-hidden="true" />
                        )}
                        {asking ? "Checking…" : "Ask"}
                      </Button>
                    </div>

                    {askError ? (
                      <div
                        role="alert"
                        className="flex flex-col gap-2 rounded-[6px] border-2 border-[#152232] bg-[#FEF08A] px-3 py-2 text-xs font-extrabold text-[#152232]"
                      >
                        <p>{askError}</p>
                        {!standaloneEscalationOpen ? (
                          <button
                            type="button"
                            onClick={() => setStandaloneEscalationOpen(true)}
                            className="w-fit cursor-pointer underline decoration-2 underline-offset-2"
                          >
                            Send this question to your manager instead
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </form>

                  {standaloneEscalationOpen ? (
                    <div className="mt-3">
                      <EscalationForm
                        slug={slug}
                        passcode={passcode}
                        initialQuestion={question}
                        draft={escalationDrafts.standalone}
                        onDraftChange={(next) => updateEscalationDraft("standalone", next)}
                        onInvalidPasscode={handleInvalidPasscode}
                        onSubmitted={() => {
                          clearEscalationDraft("standalone");
                          setMood("found");
                        }}
                        onCancel={() => {
                          clearEscalationDraft("standalone");
                          setStandaloneEscalationOpen(false);
                        }}
                      />
                    </div>
                  ) : null}
                </section>
              </>
            )}
          </>
        )}

        {/* Footer & Branding Badge */}
        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-[#455264]">
          <span className="sm:hidden">{docCountLabel}</span>
          <span className="hidden sm:inline">Answers come only from published community documents.</span>
          {showBranding ? (
            <a
              href="https://hoabud.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-[#152232] bg-[#FFFDF9] px-2.5 py-1 text-xs font-black text-[#152232] shadow-[2px_2px_0_#152232] hover:bg-[#FEF08A] bb-press-sm"
            >
              <span>Powered by</span>
              <span className="text-[#1B6B93]">HOA</span>
              <span className="-ml-1 text-[#4E7A38]">Bud</span>
            </a>
          ) : null}
        </footer>
        <div ref={bottomRef} />
      </main>
    </div>
  );
}
