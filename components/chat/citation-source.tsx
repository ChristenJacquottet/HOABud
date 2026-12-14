"use client";

import { FileText } from "lucide-react";
import { useOpenDocument } from "@/components/chat/document-panel";

type CitationSourceProps = {
  sourceType?: string;
  url?: string;
  title?: string;
};

/**
 * A cited excerpt. Inside the chat it opens the PDF at the cited page in the
 * side panel; elsewhere it is a plain link. Only same-origin paths are linked.
 */
export function CitationSource({ url, title }: CitationSourceProps) {
  const openDocument = useOpenDocument();
  const label = typeof title === "string" && title ? title : "Source document";
  const isInternal = typeof url === "string" && url.startsWith("/") && !url.startsWith("//");

  const className =
    "mr-1.5 mt-2 inline-flex max-w-full items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-1 text-xs text-muted-foreground transition-colors";
  const content = (
    <>
      <FileText className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </>
  );

  if (!isInternal) return <span className={className}>{content}</span>;

  return (
    <a
      className={`${className} hover:bg-muted hover:text-foreground`}
      href={url}
      target="_blank"
      rel="noopener"
      onClick={(event) => {
        if (!openDocument || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openDocument({ href: url, title: label.replace(/^\[S\d+\]\s*/, "") });
      }}
    >
      {content}
    </a>
  );
}
