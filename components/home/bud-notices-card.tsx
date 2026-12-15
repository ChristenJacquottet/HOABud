"use client";

import Link from "next/link";
import { ArrowRight, FileWarning, Layers, ScanSearch, Sparkles } from "lucide-react";
import { Bud } from "@/components/bud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  buildCommunityNotices,
  type CommunityNotice,
  type NoticeDocumentInput,
  type NoticeKind
} from "@/lib/documents/notices";
import { cn } from "@/lib/utils";

export type BudNoticesCardProps = {
  docs: readonly NoticeDocumentInput[];
  communityName?: string;
  canManage?: boolean;
  className?: string;
};

function noticeIcon(kind: NoticeKind) {
  switch (kind) {
    case "failed_or_unreadable":
      return FileWarning;
    case "unlabeled_hierarchy":
      return Layers;
    case "heavy_ocr":
      return ScanSearch;
    case "single_document":
      return Sparkles;
  }
}

function resolveActionLabel(notice: CommunityNotice, canManage: boolean) {
  if (canManage) return notice.actionLabel;
  return "View in Documents";
}

export function BudNoticesCard({
  docs,
  communityName,
  canManage = true,
  className
}: BudNoticesCardProps) {
  const notices = buildCommunityNotices(docs);
  if (notices.length === 0) return null;

  const hasAttention = notices.some((notice) => notice.severity === "attention");

  return (
    <Card
      aria-label="Bud noticed something"
      className={cn("gap-0 overflow-hidden p-0", className)}
    >
      {/* Yellow Bold Buddy header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-border bg-[var(--bb-yellow)] px-4 py-3 text-[#152232] sm:px-5">
        <div className="flex items-center gap-3">
          <div className="w-10 shrink-0 sm:w-11">
            <Bud mood={hasAttention ? "oops" : "thinking"} className="w-full" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base leading-tight font-black tracking-[-0.02em] sm:text-lg">
                Bud noticed something
              </h3>
              <Badge
                variant={hasAttention ? "destructive" : "outline"}
                className={cn(
                  "px-2 py-0 text-[11px] tracking-[0.04em] uppercase",
                  !hasAttention && "bg-[#fffdf9] text-[#152232]"
                )}
              >
                {notices.length} {notices.length === 1 ? "note" : "notes"}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs font-bold text-[#152232]/80 sm:text-[13px]">
              {communityName
                ? `From ${communityName}'s uploaded governing documents`
                : "From your community's uploaded governing documents"}
            </p>
          </div>
        </div>
      </div>

      {/* Real-data notices list */}
      <ul className="divide-y-[3px] divide-border bg-card">
        {notices.map((notice) => {
          const Icon = noticeIcon(notice.kind);
          const isAttention = notice.severity === "attention";
          return (
            <li
              key={notice.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 grid size-8 shrink-0 place-items-center rounded-[6px] border-2 border-border",
                    isAttention
                      ? "bg-destructive text-destructive-foreground"
                      : "bg-[var(--bb-blue)] text-[#152232]"
                  )}
                  aria-hidden="true"
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] leading-snug font-extrabold text-card-foreground">
                    {notice.title}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    {notice.body}
                  </p>
                </div>
              </div>

              <Button asChild variant={isAttention ? "default" : "outline"} size="sm" className="shrink-0 self-start sm:self-center">
                <Link href={notice.actionHref}>
                  {resolveActionLabel(notice, canManage)}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
