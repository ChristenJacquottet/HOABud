"use client";

import { FileText } from "lucide-react";
import { parseCitationHref, useActiveDocument, useOpenDocument } from "@/components/chat/document-panel";
import { cn } from "@/lib/utils";

type CitationSourceProps = {
  sourceType?: string;
  url?: string;
  title?: string;
  quote?: string | null;
};

/**
 * Bold Buddy "Show me the page" citation button. Opens the PDF at the exact
 * page and highlights the cited passage; turns yellow and pressed when active.
 */
export function CitationSource({ url, title, quote }: CitationSourceProps) {
  const openDocument = useOpenDocument();
  const activeDoc = useActiveDocument();

  const rawLabel = typeof title === "string" && title ? title : "Source document";
  const cleanTitle = rawLabel.replace(/^\[S\d+\]\s*/, "");
  const isInternal = typeof url === "string" && url.startsWith("/") && !url.startsWith("//");

  const parsed = isInternal ? parseCitationHref(url) : null;
  const isOpen =
    Boolean(activeDoc && parsed?.documentId) &&
    activeDoc?.documentId === parsed?.documentId &&
    activeDoc?.page === parsed?.page;

  const displayLabel = `Show me the page: ${cleanTitle.replace(/,\s*p\.\s*(\d+)/, ", page $1")}`;

  const className = cn(
    "inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-lg border-[3px] border-border px-3.5 py-2 text-left text-sm font-extrabold text-[#152232] bb-shadow-sm bb-press-sm",
    isOpen ? "bg-[var(--bb-yellow)]" : "bg-[var(--bb-blue)]"
  );

  const content = (
    <>
      <FileText className="size-4.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{displayLabel}</span>
    </>
  );

  if (!isInternal) return <span className={className}>{content}</span>;

  return (
    <button
      type="button"
      aria-pressed={isOpen}
      className={className}
      onClick={(event) => {
        if (!openDocument) {
          window.open(url, "_blank", "noopener,noreferrer");
          return;
        }
        openDocument({
          href: url,
          title: cleanTitle,
          quote: quote ?? null,
          trigger: event.currentTarget
        });
      }}
    >
      {content}
    </button>
  );
}
