"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bud } from "@/components/bud";
import { DocumentStatusBadge } from "@/components/documents/document-status-badge";
import { documentState, formatBytes, type LibraryDocument } from "@/components/documents/types";
import { BoardNotesSection } from "@/components/home/board-notes-section";
import { BudNoticesCard } from "@/components/home/bud-notices-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { DocumentType } from "@/lib/documents/doc-types";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "Can residents park trailers or boats in driveways?",
  "Do fences or exterior changes need approval?",
  "How many pets are allowed per home?"
];

export type HomeChatItem = {
  id: string;
  title: string;
  updatedLabel: string;
};

export type HomeDocumentItem = LibraryDocument & {
  docType: DocumentType | null;
  effectiveDate: string | null;
};

type CommunityHomeProps = {
  propertyId: string;
  firstName: string | null;
  communityName: string;
  readOnly: boolean;
  canManage: boolean;
  stats: {
    totalDocuments: number;
    readyDocuments: number;
    totalPages: number;
    questionCount: number;
    seatsUsed: number;
    seatsLimit: number;
  };
  allDocuments: HomeDocumentItem[];
  recentDocuments: HomeDocumentItem[];
  recentChats: HomeChatItem[];
};

export function CommunityHome({
  propertyId,
  firstName,
  communityName,
  readOnly,
  canManage,
  stats,
  allDocuments,
  recentDocuments,
  recentChats
}: CommunityHomeProps) {
  const router = useRouter();
  const [question, setQuestion] = useState("");

  function submitQuestion(text: string) {
    const clean = text.trim();
    if (!clean || readOnly) return;
    router.push(`/chat?q=${encodeURIComponent(clean)}`);
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[1060px] flex-col gap-5 px-3.5 py-4 pb-12 sm:gap-6 sm:px-7 sm:py-7">
        {/* Hello + Ask card */}
        <Card className="p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:grid sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-5">
            <div className="w-16 sm:w-24">
              <Bud mood={readOnly ? "sleep" : "idle"} className="w-full" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[clamp(1.35rem,2.4vw,1.9rem)] leading-[1.12] font-black tracking-[-0.025em]">
                {firstName ? `Hi ${firstName}. ` : ""}
                What do you need from {communityName}&apos;s rules?
              </h2>
              <form
                className="mt-3.5 flex flex-col gap-2.5 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitQuestion(question);
                }}
              >
                <label htmlFor="home-ask-input" className="sr-only">
                  Ask Bud a question
                </label>
                <Input
                  id="home-ask-input"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder={readOnly ? "Choose a plan in Settings → Billing to ask new questions" : "Ask in your own words"}
                  disabled={readOnly}
                  className="h-13"
                />
                <Button type="submit" size="lg" disabled={readOnly || !question.trim()} className="shrink-0">
                  Ask Bud
                </Button>
              </form>
              {!readOnly && stats.readyDocuments > 0 ? (
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitQuestion(prompt)}
                      className="min-h-10 cursor-pointer rounded-[6px] border-[3px] border-border bg-card px-3.5 py-1.5 text-left text-sm font-extrabold text-card-foreground bb-shadow-sm bb-press-sm hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </Card>

        {/* Three Bold Buddy stat cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="rounded-lg border-[3px] border-border bg-[var(--bb-blue)] px-5 py-4 text-[#152232] bb-shadow sm:-rotate-[0.6deg] motion-reduce:rotate-0">
            <p className="text-xs font-extrabold tracking-[0.06em] uppercase">Documents</p>
            <b className="mt-1 block text-4xl leading-none font-black tracking-[-0.04em] tabular-nums sm:text-[44px]">
              {stats.totalDocuments}
            </b>
            <span className="mt-1.5 block text-sm font-bold">
              {stats.readyDocuments} ready{stats.totalPages > 0 ? `, ${stats.totalPages} pages read` : ""}
            </span>
          </div>

          <div className="rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-5 py-4 text-[#152232] bb-shadow">
            <p className="text-xs font-extrabold tracking-[0.06em] uppercase">Questions</p>
            <b className="mt-1 block text-4xl leading-none font-black tracking-[-0.04em] tabular-nums sm:text-[44px]">
              {stats.questionCount}
            </b>
            <span className="mt-1.5 block text-sm font-bold">asked about this community</span>
          </div>

          <div className="rounded-lg border-[3px] border-border bg-[var(--bb-green)] px-5 py-4 text-[#152232] bb-shadow sm:rotate-[0.6deg] motion-reduce:rotate-0">
            <p className="text-xs font-extrabold tracking-[0.06em] uppercase">Team</p>
            <b className="mt-1 block text-4xl leading-none font-black tracking-[-0.04em] tabular-nums sm:text-[44px]">
              {stats.seatsUsed}
            </b>
            <span className="mt-1.5 block text-sm font-bold">
              of {stats.seatsLimit} seats in the workspace
            </span>
          </div>
        </div>

        {/* Real-data operational notices from Bud */}
        <BudNoticesCard docs={allDocuments} communityName={communityName} canManage={canManage} />

        {/* Recent documents & Recent chats */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <Card className="gap-0 p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-lg font-black tracking-[-0.02em]">Documents</h3>
              <Button asChild variant="outline" size="sm">
                <Link href="/documents">See all</Link>
              </Button>
            </div>
            <ul className="divide-y divide-[var(--bb-line)]">
              {recentDocuments.length ? (
                recentDocuments.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={doc.status === "ready" ? `/documents?preview=${doc.id}` : "/documents"}
                        className={cn(
                          "block truncate text-[15px] font-extrabold underline-offset-3 hover:underline",
                          doc.status !== "ready" && "pointer-events-none"
                        )}
                      >
                        {doc.name}
                      </Link>
                      <small className="block text-[13.5px] text-muted-foreground">
                        {formatBytes(doc.sizeBytes)}
                        {doc.totalPages ? `, ${doc.totalPages} ${doc.totalPages === 1 ? "page" : "pages"}` : ""}
                      </small>
                    </div>
                    <DocumentStatusBadge state={documentState(doc)} />
                  </li>
                ))
              ) : (
                <li className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <div>
                    <b className="block text-[15px] font-extrabold">No documents yet</b>
                    <small className="block text-[13.5px] text-muted-foreground">
                      Upload the CC&amp;Rs, bylaws and rules to get started.
                    </small>
                  </div>
                  {canManage ? (
                    <Button asChild size="sm">
                      <Link href="/documents">Upload</Link>
                    </Button>
                  ) : null}
                </li>
              )}
            </ul>
          </Card>

          <Card className="gap-0 p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-lg font-black tracking-[-0.02em]">Recent chats</h3>
              <Button asChild variant="outline" size="sm">
                <Link href="/chat">New chat</Link>
              </Button>
            </div>
            <ul className="divide-y divide-[var(--bb-line)]">
              {recentChats.length ? (
                recentChats.map((chat) => (
                  <li key={chat.id} className="py-3 first:pt-1 last:pb-1">
                    <Link
                      href={`/chat/${chat.id}`}
                      className="group flex items-center justify-between gap-3"
                    >
                      <span className="min-w-0 flex-1">
                        <b className="block truncate text-[15px] font-extrabold underline-offset-3 group-hover:underline">
                          {chat.title}
                        </b>
                        <small className="block text-[13.5px] text-muted-foreground">{chat.updatedLabel}</small>
                      </span>
                    </Link>
                  </li>
                ))
              ) : (
                <li className="py-2">
                  <b className="block text-[15px] font-extrabold">Nothing asked yet</b>
                  <small className="block text-[13.5px] text-muted-foreground">
                    The first question usually comes from a neighbour.
                  </small>
                </li>
              )}
            </ul>
          </Card>
        </div>

        {/* Saved for the board & Still to check */}
        <BoardNotesSection propertyId={propertyId} propertyName={communityName} />
      </div>
    </div>
  );
}
