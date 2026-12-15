"use client";

import type { ReactNode } from "react";
import { useAuiState } from "@assistant-ui/react";
import { useOpenDocument } from "@/components/chat/document-panel";
import { sourceLabel } from "@/lib/chat/citations";
import { extractAnswerQuotes } from "@/lib/documents/highlight";

type SourcePart = { type: "source"; url?: string; title?: string };

/** Inline Bold Buddy numbered citation circle ("[S2]" -> "2"); opens & highlights the cited page. */
export function CitationMarker({ label, children }: { label: string; children?: ReactNode }) {
  const parts = useAuiState((s) => s.message.parts);
  const openDocument = useOpenDocument();
  const all = parts as readonly { type: string; text?: string }[];
  const source = all.find(
    (part): part is SourcePart => part.type === "source" && sourceLabel((part as SourcePart).title) === label
  );
  const url = source?.url;
  const isInternal = typeof url === "string" && url.startsWith("/") && !url.startsWith("//");
  const number = label.replace(/^S/, "");
  const className =
    "mx-0.5 inline-grid size-6 -translate-y-0.5 place-items-center rounded-full border-2 border-border bg-[var(--bb-blue)] align-middle text-[13px] font-black leading-none text-[#152232] no-underline tabular-nums";

  if (!isInternal) return <span className={className}>{children ?? number}</span>;

  const title = source?.title?.replace(/^\[S\d+\]\s*/, "") ?? "Source document";
  const answerText = all.map((p) => (p.type === "text" ? p.text ?? "" : "")).join("\n");
  const quote = extractAnswerQuotes(answerText)[0] ?? null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener"
      title={title}
      aria-label={`Source ${number}: ${title}`}
      className={`${className} cursor-pointer hover:bg-[var(--bb-yellow)]`}
      onClick={(event) => {
        if (!openDocument || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openDocument({
          href: url,
          title,
          quote,
          trigger: event.currentTarget
        });
      }}
    >
      {number}
    </a>
  );
}
