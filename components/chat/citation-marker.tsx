"use client";

import type { ReactNode } from "react";
import { useAuiState } from "@assistant-ui/react";
import { useOpenDocument } from "@/components/chat/document-panel";
import { sourceLabel } from "@/lib/chat/citations";

type SourcePart = { type: "source"; url?: string; title?: string };

/** Inline "[S2]" marker in an answer; opens the cited page beside the chat. */
export function CitationMarker({ label, children }: { label: string; children?: ReactNode }) {
  const parts = useAuiState((s) => s.message.parts);
  const openDocument = useOpenDocument();
  const source = (parts as readonly { type: string }[]).find(
    (part): part is SourcePart => part.type === "source" && sourceLabel((part as SourcePart).title) === label
  );
  const url = source?.url;
  const isInternal = typeof url === "string" && url.startsWith("/") && !url.startsWith("//");
  const number = label.replace(/^S/, "");
  const className =
    "mx-0.5 inline-flex h-4.5 min-w-4.5 -translate-y-px items-center justify-center rounded-full bg-primary/10 px-1 align-middle text-[0.68rem] font-semibold leading-none text-primary no-underline tabular-nums";

  if (!isInternal) return <span className={className}>{children ?? number}</span>;

  const title = source?.title?.replace(/^\[S\d+\]\s*/, "") ?? "Source document";
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener"
      title={title}
      aria-label={`Source ${number}: ${title}`}
      className={`${className} transition-colors hover:bg-primary hover:text-primary-foreground`}
      onClick={(event) => {
        if (!openDocument || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openDocument({ href: url, title });
      }}
    >
      {number}
    </a>
  );
}
