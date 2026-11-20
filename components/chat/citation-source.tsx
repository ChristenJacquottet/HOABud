"use client";

import { FileText } from "lucide-react";

type CitationSourceProps = {
  sourceType?: string;
  url?: string;
  title?: string;
};

/**
 * Renders a cited document excerpt as a link that opens the PDF at the cited
 * page. Only same-origin paths are linked; anything else renders as text.
 */
export function CitationSource({ url, title }: CitationSourceProps) {
  const label = typeof title === "string" && title ? title : "Source document";
  const isInternal = typeof url === "string" && url.startsWith("/") && !url.startsWith("//");

  const content = (
    <>
      <FileText className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </>
  );

  const className =
    "mr-1.5 mt-2 inline-flex max-w-full items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-1 text-xs text-muted-foreground";

  return isInternal ? (
    <a className={`${className} hover:bg-muted hover:text-foreground`} href={url} target="_blank" rel="noopener">
      {content}
    </a>
  ) : (
    <span className={className}>{content}</span>
  );
}
