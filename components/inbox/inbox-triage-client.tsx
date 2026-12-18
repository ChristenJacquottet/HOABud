"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Globe,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  PenLine,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  Webhook,
  X
} from "lucide-react";
import { toast } from "sonner";
import { Bud, type BudMood } from "@/components/bud";
import { ConnectChannelsDialog, LogInquiryDialog } from "@/components/inbox/inbox-dialogs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CHANNEL_META,
  STATUS_META,
  extractEmailAddress,
  formatCitationChipLabel,
  formatInboxTime,
  type InboxFilter,
  type InboxListResponse,
  type InboxStatusCounts,
  type InquiryChannel,
  type InquiryStatus,
  type ResidentInquiry
} from "@/lib/inbox/types";
import { cn } from "@/lib/utils";

type DraftBuffer = {
  subject: string;
  body: string;
};

type InboxTriageClientProps = {
  propertyId: string;
  communityName: string;
  initialInquiries: ResidentInquiry[];
  initialCounts: InboxStatusCounts;
  initialInboundEmailToken: string | null;
  emailConfigured: boolean;
  readOnly: boolean;
  appUrl: string;
};

function ChannelBadge({ channel }: { channel: InquiryChannel }) {
  const Icon =
    channel === "portal"
      ? Globe
      : channel === "email"
        ? Mail
        : channel === "sms"
          ? MessageSquare
          : PenLine;
  const tone =
    channel === "portal"
      ? "bg-[var(--bb-blue)] text-[#152232]"
      : channel === "email"
        ? "bg-[var(--bb-yellow)] text-[#152232]"
        : channel === "sms"
          ? "bg-[var(--bb-green)] text-[#152232]"
          : "bg-card text-foreground";

  return (
    <Badge variant="outline" className={cn("gap-1 px-2 py-0.5 text-[11px]", tone)}>
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {CHANNEL_META[channel].label}
    </Badge>
  );
}

function StatusBadge({ status }: { status: InquiryStatus }) {
  const variant =
    status === "sent"
      ? "default"
      : status === "draft_ready"
        ? "info"
        : status === "approved"
          ? "default"
          : status === "dismissed"
            ? "destructive"
            : "secondary";

  return (
    <Badge variant={variant} className="px-2 py-0.5 text-[11px]">
      {STATUS_META[status].label}
    </Badge>
  );
}

function matchesFilter(inquiry: ResidentInquiry, filter: InboxFilter): boolean {
  if (filter === "all") return true;
  if (filter === "needs_review") return inquiry.status === "new" || inquiry.status === "draft_ready";
  return inquiry.status === filter;
}

function isBoardOnlyCitation(citation: ResidentInquiry["aiCitations"][number]): boolean {
  return "publishedForResidents" in citation && citation.publishedForResidents === false;
}

function recomputeCounts(
  current: InboxStatusCounts,
  previousStatus: InquiryStatus | null,
  nextStatus: InquiryStatus | null
): InboxStatusCounts {
  const next = { ...current };
  const adjust = (status: InquiryStatus, delta: number) => {
    if (status === "new") next.new = Math.max(0, next.new + delta);
    if (status === "draft_ready") next.draftReady = Math.max(0, next.draftReady + delta);
    if (status === "approved") next.approved = Math.max(0, next.approved + delta);
    if (status === "sent") next.sent = Math.max(0, next.sent + delta);
    if (status === "dismissed") next.dismissed = Math.max(0, next.dismissed + delta);
  };
  if (previousStatus) adjust(previousStatus, -1);
  if (nextStatus) adjust(nextStatus, 1);
  next.needsReview = next.new + next.draftReady;
  next.all = next.new + next.draftReady + next.approved + next.sent + next.dismissed;
  return next;
}

export function InboxTriageClient({
  propertyId,
  communityName,
  initialInquiries,
  initialCounts,
  initialInboundEmailToken,
  emailConfigured,
  readOnly,
  appUrl
}: InboxTriageClientProps) {
  const [inquiries, setInquiries] = useState<ResidentInquiry[]>(initialInquiries);
  const [counts, setCounts] = useState<InboxStatusCounts>(initialCounts);
  const [inboundEmailToken, setInboundEmailToken] = useState<string | null>(initialInboundEmailToken);
  const [isEmailConfigured, setIsEmailConfigured] = useState(emailConfigured);
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(initialInquiries[0]?.id ?? null);

  const [draftBuffers, setDraftBuffers] = useState<Record<string, DraftBuffer>>({});
  const [loadingList, setLoadingList] = useState(false);
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [logOpen, setLogOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const inquiriesRef = useRef<ResidentInquiry[]>(initialInquiries);
  const refreshSeqRef = useRef(0);
  const refreshAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    inquiriesRef.current = inquiries;
  }, [inquiries]);

  useEffect(() => {
    return () => {
      refreshAbortRef.current?.abort();
    };
  }, []);

  const visibleInquiries = useMemo(
    () => inquiries.filter((item) => matchesFilter(item, filter)),
    [inquiries, filter]
  );

  const selected = useMemo(() => {
    const match = visibleInquiries.find((item) => item.id === selectedId);
    return match ?? visibleInquiries[0] ?? null;
  }, [visibleInquiries, selectedId]);

  const currentDraft: DraftBuffer = useMemo(() => {
    if (!selected) return { subject: "", body: "" };
    return (
      draftBuffers[selected.id] ?? {
        subject: selected.aiDraftSubject ?? "",
        body: selected.aiDraftBody ?? ""
      }
    );
  }, [selected, draftBuffers]);

  const isDirty = useMemo(() => {
    if (!selected) return false;
    const buffer = draftBuffers[selected.id];
    if (!buffer) return false;
    return (
      buffer.subject !== (selected.aiDraftSubject ?? "") ||
      buffer.body !== (selected.aiDraftBody ?? "")
    );
  }, [selected, draftBuffers]);

  const refreshInbox = useCallback(
    async (nextFilter: InboxFilter = filter) => {
      refreshAbortRef.current?.abort();
      const controller = new AbortController();
      refreshAbortRef.current = controller;
      const seq = ++refreshSeqRef.current;

      setLoadingList(true);
      setActionError(null);
      try {
        const params = new URLSearchParams({ propertyId });
        if (nextFilter !== "all") params.set("status", nextFilter);
        const response = await fetch(`/api/inbox?${params.toString()}`, {
          signal: controller.signal
        });
        const payload = (await response.json().catch(() => null)) as
          | (InboxListResponse & { error?: undefined })
          | { error?: string }
          | null;

        if (seq !== refreshSeqRef.current) return;

        if (!response.ok || !payload || !("inquiries" in payload)) {
          toast.error(payload && "error" in payload ? payload.error : "Could not refresh inbox.");
          return;
        }

        inquiriesRef.current = payload.inquiries;
        setInquiries(payload.inquiries);
        setCounts(payload.counts);
        setInboundEmailToken(payload.inboundEmailToken);
        setIsEmailConfigured(payload.emailConfigured);
        setSelectedId((prev) =>
          prev && payload.inquiries.some((item) => item.id === prev)
            ? prev
            : (payload.inquiries[0]?.id ?? null)
        );
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (seq !== refreshSeqRef.current) return;
        toast.error("Could not refresh the inbox right now.");
      } finally {
        if (seq === refreshSeqRef.current) {
          setLoadingList(false);
        }
      }
    },
    [propertyId, filter]
  );

  function handleFilterChange(nextFilter: InboxFilter) {
    setFilter(nextFilter);
    setActionError(null);
    void refreshInbox(nextFilter);
  }

  function applyUpdatedInquiry(updated: ResidentInquiry, clearBuffer = true) {
    const currentInquiries = inquiriesRef.current;
    const existing = currentInquiries.find((item) => item.id === updated.id);
    const nextInquiries = currentInquiries.map((item) => (item.id === updated.id ? updated : item));
    inquiriesRef.current = nextInquiries;
    setInquiries(nextInquiries);
    if (existing && existing.status !== updated.status) {
      setCounts((curr) => recomputeCounts(curr, existing.status, updated.status));
    }
    if (clearBuffer) {
      setDraftBuffers((prev) => {
        const next = { ...prev };
        delete next[updated.id];
        return next;
      });
    }
  }

  function updateDraftField(inquiry: ResidentInquiry, field: "subject" | "body", value: string) {
    setActionError(null);
    setDraftBuffers((prev) => ({
      ...prev,
      [inquiry.id]: {
        subject: prev[inquiry.id]?.subject ?? inquiry.aiDraftSubject ?? "",
        body: prev[inquiry.id]?.body ?? inquiry.aiDraftBody ?? "",
        [field]: value
      }
    }));
  }

  function handleCreated({
    inquiry,
    draftGenerated,
    draftError
  }: {
    inquiry: ResidentInquiry;
    draftGenerated: boolean;
    draftError: string | null;
  }) {
    const wasFiltered = filter !== "all";
    const nextInquiries = [inquiry, ...inquiriesRef.current];
    inquiriesRef.current = nextInquiries;
    setInquiries(nextInquiries);
    setCounts((curr) => recomputeCounts(curr, null, inquiry.status));
    setFilter("all");
    setSelectedId(inquiry.id);
    setActionError(draftError);
    if (wasFiltered) {
      void refreshInbox("all");
    }

    if (draftGenerated) {
      toast.success("Question logged and cited draft ready for review");
    } else if (draftError) {
      toast.warning("Question logged — draft skipped", { description: draftError });
    } else {
      toast.success("Homeowner question added to inbox");
    }
  }

  async function handleGenerateDraft(inquiry: ResidentInquiry) {
    if (draftingId || readOnly) return;
    setDraftingId(inquiry.id);
    setActionError(null);

    try {
      const response = await fetch(`/api/inbox/${encodeURIComponent(inquiry.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate_draft" })
      });
      const payload = (await response.json().catch(() => null)) as
        | { inquiry?: ResidentInquiry; error?: string }
        | null;

      if (!response.ok || !payload?.inquiry) {
        const message = payload?.error ?? "Could not draft a reply right now.";
        setActionError(message);
        toast.error(message);
        return;
      }

      applyUpdatedInquiry(payload.inquiry, true);
      toast.success("Cited draft ready for your review");
    } catch {
      const message = "Could not reach Bud to draft this reply.";
      setActionError(message);
      toast.error(message);
    } finally {
      setDraftingId(null);
    }
  }

  async function handleSaveDraft(inquiry: ResidentInquiry) {
    if (savingId) return;
    setSavingId(inquiry.id);
    setActionError(null);

    const draft = draftBuffers[inquiry.id] ?? {
      subject: inquiry.aiDraftSubject ?? "",
      body: inquiry.aiDraftBody ?? ""
    };

    try {
      const response = await fetch(`/api/inbox/${encodeURIComponent(inquiry.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_draft",
          aiDraftSubject: draft.subject.trim() || null,
          aiDraftBody: draft.body.trim() || null
        })
      });
      const payload = (await response.json().catch(() => null)) as
        | { inquiry?: ResidentInquiry; error?: string }
        | null;

      if (!response.ok || !payload?.inquiry) {
        const message = payload?.error ?? "Could not save draft edits.";
        setActionError(message);
        toast.error(message);
        return;
      }

      applyUpdatedInquiry(payload.inquiry, true);
      toast.success("Draft saved");
    } catch {
      toast.error("Could not save draft edits.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleCopyReply(inquiry: ResidentInquiry) {
    const draft = draftBuffers[inquiry.id] ?? {
      subject: inquiry.aiDraftSubject ?? "",
      body: inquiry.aiDraftBody ?? ""
    };
    const bodyText = draft.body.trim();
    if (!bodyText) return;
    const subjectLine = inquiry.channel !== "sms" ? draft.subject.trim() : "";
    const text = subjectLine ? `Subject: ${subjectLine}\n\n${bodyText}` : bodyText;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(inquiry.id);
      toast.success("Reply copied to clipboard");
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === inquiry.id ? null : curr));
      }, 2200);
    } catch {
      toast.error("Could not copy automatically. Select the text to copy it.");
    }
  }

  async function handleApproveAndSend(inquiry: ResidentInquiry) {
    if (sendingId) return;
    const draft = draftBuffers[inquiry.id] ?? {
      subject: inquiry.aiDraftSubject ?? "",
      body: inquiry.aiDraftBody ?? ""
    };
    if (!draft.body.trim()) {
      setActionError("Write or generate a reply before approving and sending.");
      return;
    }

    setSendingId(inquiry.id);
    setActionError(null);
    setConfirmSendOpen(false);

    try {
      const response = await fetch(`/api/inbox/${encodeURIComponent(inquiry.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve_and_send",
          aiDraftSubject: draft.subject.trim() || null,
          aiDraftBody: draft.body.trim()
        })
      });
      const payload = (await response.json().catch(() => null)) as
        | { inquiry?: ResidentInquiry; emailSent?: boolean; emailReason?: string | null; error?: string }
        | null;

      if (!response.ok || !payload?.inquiry) {
        const message =
          payload?.error ??
          payload?.emailReason ??
          "Could not approve and send this reply. Your draft is still saved for editing.";
        setActionError(message);
        toast.error(message);
        return;
      }

      applyUpdatedInquiry(payload.inquiry, true);
      if (payload.emailSent) {
        toast.success("Approved and emailed to homeowner");
      } else {
        toast.success("Marked as sent", {
          description:
            payload.emailReason ?? "Copy the reply above to deliver it in your homeowner channel."
        });
      }
    } catch {
      const message = "Could not approve and send this reply.";
      setActionError(message);
      toast.error(message);
    } finally {
      setSendingId(null);
    }
  }

  async function handleDismiss(inquiry: ResidentInquiry) {
    if (dismissingId) return;
    setDismissingId(inquiry.id);
    setActionError(null);

    try {
      const response = await fetch(`/api/inbox/${encodeURIComponent(inquiry.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss" })
      });
      const payload = (await response.json().catch(() => null)) as
        | { inquiry?: ResidentInquiry; error?: string }
        | null;

      if (!response.ok || !payload?.inquiry) {
        toast.error(payload?.error ?? "Could not dismiss inquiry.");
        return;
      }

      applyUpdatedInquiry(payload.inquiry, false);
      toast.success("Inquiry dismissed");
    } catch {
      toast.error("Could not dismiss inquiry.");
    } finally {
      setDismissingId(null);
    }
  }

  async function handleDelete(inquiry: ResidentInquiry) {
    if (deletingId) return;
    setDeletingId(inquiry.id);
    setConfirmDeleteOpen(false);
    setActionError(null);

    try {
      const response = await fetch(`/api/inbox/${encodeURIComponent(inquiry.id)}`, {
        method: "DELETE"
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        toast.error(payload?.error ?? "Could not delete inquiry.");
        return;
      }

      const existing = inquiriesRef.current.find((item) => item.id === inquiry.id);
      const nextInquiries = inquiriesRef.current.filter((item) => item.id !== inquiry.id);
      inquiriesRef.current = nextInquiries;
      setInquiries(nextInquiries);
      setSelectedId((curr) => (curr === inquiry.id ? (nextInquiries[0]?.id ?? null) : curr));
      if (existing) {
        setCounts((curr) => recomputeCounts(curr, existing.status, null));
      }
      setDraftBuffers((prev) => {
        const next = { ...prev };
        delete next[inquiry.id];
        return next;
      });
      toast.success("Inquiry deleted");
    } catch {
      toast.error("Could not delete inquiry.");
    } finally {
      setDeletingId(null);
    }
  }

  const filterPills: { key: InboxFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "needs_review", label: "Needs review", count: counts.needsReview },
    { key: "draft_ready", label: "Draft ready", count: counts.draftReady },
    { key: "sent", label: "Sent", count: counts.sent },
    ...(counts.dismissed > 0 || filter === "dismissed"
      ? [{ key: "dismissed" as const, label: "Dismissed", count: counts.dismissed }]
      : [])
  ];

  const isDraftingSelected = Boolean(selected && draftingId === selected.id);
  const isBusySelected = Boolean(
    selected &&
      (draftingId === selected.id ||
        savingId === selected.id ||
        sendingId === selected.id ||
        dismissingId === selected.id ||
        deletingId === selected.id)
  );
  const validRecipientEmail = selected ? extractEmailAddress(selected.senderContact) : null;
  const willAutoEmailOnApprove = Boolean(
    selected && selected.channel === "email" && validRecipientEmail && isEmailConfigured
  );
  const hasBoardOnlyCitation = Boolean(
    selected && selected.aiCitations.some((citation) => isBoardOnlyCitation(citation))
  );
  const budMood: BudMood = isDraftingSelected
    ? "thinking"
    : actionError
      ? "oops"
      : selected?.aiDraftBody
        ? "found"
        : "idle";

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[1260px] flex-col gap-4 px-3.5 py-4 pb-10 sm:gap-5 sm:px-6 sm:py-6">
        {/* Top triage toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter inquiries">
            {filterPills.map((pill) => {
              const active = filter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFilterChange(pill.key)}
                  className={cn(
                    "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border-[3px] border-border px-3.5 py-1.5 text-sm font-extrabold bb-press-sm",
                    active
                      ? "bg-[var(--bb-yellow)] text-[#152232] shadow-[0_0_0_var(--bb-shadow-color)] translate-x-[2px] translate-y-[2px]"
                      : "bg-card text-card-foreground bb-shadow-sm hover:bg-[var(--bb-yellow)]/50"
                  )}
                >
                  <span>{pill.label}</span>
                  <span
                    className={cn(
                      "rounded-[5px] border-2 border-border px-1.5 py-0.25 text-xs tabular-nums",
                      active ? "bg-card text-foreground" : "bg-muted text-foreground"
                    )}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Refresh inbox"
              disabled={loadingList}
              onClick={() => void refreshInbox(filter)}
            >
              <RefreshCw
                className={cn("size-4", loadingList && "animate-spin motion-reduce:animate-none")}
                aria-hidden="true"
              />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setConnectOpen(true)}>
              <Webhook className="size-4" aria-hidden="true" />
              Connect Email / SMS
            </Button>
            <Button type="button" size="sm" onClick={() => setLogOpen(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Log homeowner question
            </Button>
          </div>
        </div>

        {/* 2-Column Bold Buddy Triage Desk */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(310px,380px)_minmax(0,1fr)] lg:gap-5">
          {/* Left column: Inquiry queue */}
          <Card className="gap-0 p-0">
            <div className="flex items-center justify-between border-b-[3px] border-border bg-muted px-4 py-3">
              <span className="text-xs font-extrabold tracking-[0.06em] uppercase text-foreground">
                Queue · {visibleInquiries.length}
              </span>
              <span className="text-xs font-bold text-muted-foreground">Newest first</span>
            </div>

            {loadingList ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm font-bold text-muted-foreground">
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Loading questions…
              </div>
            ) : visibleInquiries.length > 0 ? (
              <ul className="max-h-[620px] divide-y-[2px] divide-[var(--bb-line)] overflow-y-auto">
                {visibleInquiries.map((inquiry) => {
                  const isSelected = selected?.id === inquiry.id;
                  const title =
                    inquiry.subject?.trim() ||
                    inquiry.question.slice(0, 72) + (inquiry.question.length > 72 ? "…" : "");
                  const senderLabel =
                    inquiry.senderName?.trim() ||
                    inquiry.senderContact?.trim() ||
                    "Homeowner";

                  return (
                    <li key={inquiry.id}>
                      <button
                        type="button"
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => {
                          setSelectedId(inquiry.id);
                          setActionError(null);
                        }}
                        className={cn(
                          "flex w-full cursor-pointer flex-col gap-2 px-4 py-3.5 text-left transition-colors",
                          isSelected
                            ? "bg-[var(--bb-yellow)] text-[#152232]"
                            : "bg-card hover:bg-muted/70"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <ChannelBadge channel={inquiry.channel} />
                            <StatusBadge status={inquiry.status} />
                          </div>
                          <span
                            className={cn(
                              "text-xs font-bold tabular-nums",
                              isSelected ? "text-[#152232]/80" : "text-muted-foreground"
                            )}
                          >
                            {formatInboxTime(inquiry.createdAt)}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-[14.5px] font-black leading-snug">{title}</p>
                          <p
                            className={cn(
                              "mt-0.5 line-clamp-2 text-[13px] font-medium",
                              isSelected ? "text-[#152232]/80" : "text-muted-foreground"
                            )}
                          >
                            {inquiry.question}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className="truncate">{senderLabel}</span>
                          {inquiry.aiCitations.length > 0 ? (
                            <span
                              className={cn(
                                "shrink-0 tabular-nums",
                                isSelected
                                  ? "text-[#152232]"
                                  : "text-[#1b6b93] dark:text-[var(--bb-blue)]"
                              )}
                            >
                              {inquiry.aiCitations.length}{" "}
                              {inquiry.aiCitations.length === 1 ? "source" : "sources"}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                <div className="w-16">
                  <Bud mood="idle" className="w-full" />
                </div>
                <div className="grid gap-1">
                  <h2 className="text-base font-black">
                    {filter === "all" ? "Inbox is clear" : "Nothing in this view"}
                  </h2>
                  <p className="max-w-[28ch] text-sm text-muted-foreground">
                    {filter === "all"
                      ? `Log a homeowner question or connect ${communityName}'s email and SMS webhooks to start triaging.`
                      : "Try another filter pill or refresh to check for new homeowner questions."}
                  </p>
                </div>
                {filter === "all" ? (
                  <Button type="button" size="sm" onClick={() => setLogOpen(true)}>
                    <Plus className="size-4" aria-hidden="true" />
                    Log homeowner question
                  </Button>
                ) : (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleFilterChange("all")}>
                    Show all
                  </Button>
                )}
              </div>
            )}
          </Card>

          {/* Right column: Selected inquiry & HITL reply editor */}
          <div className="flex flex-col gap-4">
            {selected ? (
              <Card className="gap-4 p-4 sm:p-6">
                {/* Question header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b-[3px] border-border pb-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ChannelBadge channel={selected.channel} />
                      <StatusBadge status={selected.status} />
                      <span className="text-xs font-bold text-muted-foreground tabular-nums">
                        Received {formatInboxTime(selected.createdAt)}
                      </span>
                      {selected.sentAt ? (
                        <span className="rounded-[5px] border-2 border-border bg-[var(--bb-green)] px-2 py-0.5 text-xs font-bold text-[#152232] tabular-nums">
                          Sent {formatInboxTime(selected.sentAt)}
                        </span>
                      ) : null}
                    </div>

                    <h2 className="text-xl font-black tracking-[-0.025em] leading-snug">
                      {selected.subject?.trim() || `Homeowner ${CHANNEL_META[selected.channel].label.toLowerCase()} inquiry`}
                    </h2>

                    <p className="text-sm font-bold text-muted-foreground">
                      From:{" "}
                      <span className="text-foreground">
                        {selected.senderName?.trim() || "Homeowner"}
                      </span>
                      {selected.senderContact ? (
                        <>
                          {" "}
                          · <span className="font-mono text-xs">{selected.senderContact}</span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={isBusySelected}
                    aria-label="Delete inquiry"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>

                {/* Original homeowner question */}
                <div className="rounded-lg border-[3px] border-border bg-muted p-4">
                  <p className="mb-1.5 text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                    Homeowner question
                  </p>
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed font-medium text-foreground">
                    {selected.question}
                  </p>
                </div>

                {/* Mandatory Bold Buddy yellow HITL reminder */}
                <div
                  role="note"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-4 py-3 text-[#152232]"
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                    <div className="text-sm leading-snug">
                      <strong className="font-black">Bud drafts; you approve and send.</strong>{" "}
                      <span className="font-bold">
                        Verify cited pages before replying — Bud is not legal advice.
                      </span>
                    </div>
                  </div>
                  <div className="w-10 shrink-0">
                    <Bud mood={budMood} className="w-full" />
                  </div>
                </div>

                {/* One-click draft button + status */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isBusySelected || readOnly || selected.status === "sent"}
                    onClick={() => void handleGenerateDraft(selected)}
                  >
                    {isDraftingSelected ? (
                      <>
                        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        Reading governing docs…
                      </>
                    ) : (
                      <>
                        <RefreshCw className="size-4" aria-hidden="true" />
                        {selected.aiDraftBody ? "Redraft cited reply with Bud" : "Draft cited reply with Bud"}
                      </>
                    )}
                  </Button>

                  {isDirty ? (
                    <Badge variant="secondary">Unsaved edits</Badge>
                  ) : null}
                </div>

                {actionError ? (
                  <div
                    role="alert"
                    className="rounded-lg border-[3px] border-border bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground bb-shadow-sm"
                  >
                    {actionError}
                  </div>
                ) : null}

                {/* Exact cited document & page chips */}
                {selected.aiCitations.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                      Cited documents &amp; pages
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {selected.aiCitations.map((citation, index) => {
                        const label = formatCitationChipLabel(citation);
                        const boardOnly = isBoardOnlyCitation(citation);
                        return (
                          <span
                            key={`${citation.label}-${citation.documentId ?? index}-${index}`}
                            className="inline-flex max-w-full flex-wrap items-center gap-1.5"
                          >
                            {citation.href ? (
                              <a
                                href={citation.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex max-w-full items-center gap-1.5 rounded-[6px] border-2 border-border bg-[var(--bb-blue)] px-2.5 py-1 text-xs font-extrabold text-[#152232] hover:bg-[var(--bb-yellow)]"
                              >
                                <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{label}</span>
                              </a>
                            ) : (
                              <Badge variant="info" className="max-w-full">
                                <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{label}</span>
                              </Badge>
                            )}
                            {boardOnly ? (
                              <Badge
                                variant="outline"
                                className="gap-1 border-2 border-[#152232] bg-[var(--bb-yellow)] px-2 py-0.5 text-[11px] font-black text-[#152232]"
                              >
                                <ShieldAlert className="size-3 shrink-0" aria-hidden="true" />
                                Board-only doc
                              </Badge>
                            ) : null}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {/* Editable Subject & Reply Body */}
                <div className="grid gap-3.5">
                  {selected.channel !== "sms" ? (
                    <div className="grid gap-1.5">
                      <Label htmlFor="inbox-draft-subject" className="text-sm">
                        Subject
                      </Label>
                      <Input
                        id="inbox-draft-subject"
                        value={currentDraft.subject}
                        onChange={(event) => updateDraftField(selected, "subject", event.target.value)}
                        placeholder={`Re: ${selected.subject?.trim() || `${communityName} inquiry`}`}
                        disabled={isDraftingSelected || selected.status === "sent"}
                        className="h-11 text-[15px] font-bold"
                      />
                    </div>
                  ) : null}

                  <div className="grid gap-1.5">
                    <Label htmlFor="inbox-draft-body" className="text-sm">
                      Reply body
                    </Label>
                    <Textarea
                      id="inbox-draft-body"
                      value={currentDraft.body}
                      onChange={(event) => updateDraftField(selected, "body", event.target.value)}
                      placeholder="Click “Draft cited reply with Bud” above or write your own reply…"
                      rows={8}
                      disabled={isDraftingSelected || selected.status === "sent"}
                      className="min-h-44 resize-y text-[15px] leading-relaxed"
                    />
                  </div>
                </div>

                {/* Human approval action bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-border pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusySelected || !isDirty || selected.status === "sent"}
                      onClick={() => void handleSaveDraft(selected)}
                    >
                      {savingId === selected.id ? (
                        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                      ) : (
                        <Save className="size-4" aria-hidden="true" />
                      )}
                      Save draft
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!currentDraft.body.trim()}
                      onClick={() => void handleCopyReply(selected)}
                      className={cn(copiedId === selected.id && "bg-[var(--bb-green)] text-[#152232]")}
                    >
                      {copiedId === selected.id ? (
                        <>
                          <Check className="size-4" aria-hidden="true" />
                          Copied reply
                        </>
                      ) : (
                        <>
                          <Copy className="size-4" aria-hidden="true" />
                          Copy reply
                        </>
                      )}
                    </Button>

                    {selected.status !== "dismissed" && selected.status !== "sent" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusySelected}
                        onClick={() => void handleDismiss(selected)}
                      >
                        <X className="size-4" aria-hidden="true" />
                        Dismiss
                      </Button>
                    ) : null}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    disabled={isBusySelected || !currentDraft.body.trim() || selected.status === "sent"}
                    onClick={() => setConfirmSendOpen(true)}
                    className="bg-[var(--bb-green)] text-[#152232] hover:bg-[var(--bb-green)]"
                  >
                    {sendingId === selected.id ? (
                      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    ) : (
                      <Send className="size-4" aria-hidden="true" />
                    )}
                    {selected.status === "sent" ? "Approved & Sent" : "Approve & Send"}
                  </Button>
                </div>
              </Card>
            ) : (
              <Card className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
                <div className="inline-flex size-12 items-center justify-center rounded-lg border-[3px] border-border bg-[var(--bb-blue)] text-[#152232] bb-shadow-sm">
                  <Inbox className="size-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-black tracking-[-0.02em]">Select a homeowner question</h2>
                <p className="max-w-[42ch] text-[15px] text-muted-foreground">
                  Review incoming email, SMS, portal, and logged questions side by side with exact citations from {communityName}&apos;s governing documents.
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <LogInquiryDialog
        open={logOpen}
        onOpenChange={setLogOpen}
        propertyId={propertyId}
        communityName={communityName}
        readOnly={readOnly}
        onCreated={handleCreated}
      />

      <ConnectChannelsDialog
        open={connectOpen}
        onOpenChange={setConnectOpen}
        communityName={communityName}
        inboundEmailToken={inboundEmailToken}
        appUrl={appUrl}
        emailConfigured={isEmailConfigured}
      />

      {/* Explicit HITL Approve & Send confirmation */}
      <AlertDialog open={confirmSendOpen} onOpenChange={setConfirmSendOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve &amp; send this reply?</AlertDialogTitle>
            <AlertDialogDescription>
              {willAutoEmailOnApprove ? (
                <>
                  Your approved reply will be emailed to{" "}
                  <strong className="text-foreground">{validRecipientEmail}</strong> via Resend and marked as Sent.
                </>
              ) : selected?.channel === "email" && validRecipientEmail && !isEmailConfigured ? (
                <>
                  Outbound email (Resend) is not configured yet, so this will mark the inquiry as{" "}
                  <strong className="text-foreground">Sent</strong>. Use &ldquo;Copy reply&rdquo; to send it from your email client.
                </>
              ) : (
                <>
                  This will mark the inquiry as <strong className="text-foreground">Sent</strong> and record your review. Use &ldquo;Copy reply&rdquo; to deliver it in your homeowner channel.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {hasBoardOnlyCitation ? (
            <div
              role="note"
              className="flex items-start gap-2.5 rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] px-3.5 py-3 text-sm font-bold text-[#152232]"
            >
              <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-black">Caution: Board-only document cited.</strong>{" "}
                This draft references a document not published for residents. Double-check that no
                confidential, executive-session, or private details are included before sending.
              </span>
            </div>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="default"
              className="bg-[var(--bb-green)] text-[#152232]"
              onClick={() => {
                if (selected) void handleApproveAndSend(selected);
              }}
            >
              Confirm approve &amp; send
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirmation (Bold Buddy ink surface — no red) */}
      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this inquiry?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the homeowner question and its draft reply from {communityName}&apos;s inbox.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (selected) void handleDelete(selected);
              }}
            >
              Delete inquiry
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
