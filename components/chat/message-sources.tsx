"use client";

import { useAuiState } from "@assistant-ui/react";
import { CitationSource } from "@/components/chat/citation-source";
import { citedLabels, sourceLabel } from "@/lib/chat/citations";
import { extractAnswerQuotes } from "@/lib/documents/highlight";

type SourcePart = { type: "source"; url?: string; title?: string; sourceType?: string };

/**
 * Bold Buddy "Show me the page" citation buttons below an answer.
 * Only lists excerpts the answer actually cites ("nothing found" answers cite none),
 * deduplicated per page.
 */
export function MessageSources() {
  const parts = useAuiState((s) => s.message.parts);
  const all = parts as readonly { type: string; text?: string }[];
  const text = all.map((part) => (part.type === "text" ? part.text ?? "" : "")).join("\n");
  const cited = citedLabels(text);
  const seen = new Set<string>();
  const sources = all.filter((part): part is SourcePart => {
    if (part.type !== "source") return false;
    const source = part as SourcePart;
    const label = sourceLabel(source.title);
    if (!label || !cited.has(label)) return false;
    // Deduplicate by document + page (ignoring ?chunk= difference if two chunks hit the same page).
    const dedupeKey = (source.url ?? label).replace(/\?chunk=\d+/, "");
    if (seen.has(dedupeKey)) return false;
    seen.add(dedupeKey);
    return true;
  });
  if (!sources.length) return null;

  const quote = extractAnswerQuotes(text)[0] ?? null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2.5">
      {sources.map((source, index) => (
        <CitationSource
          key={`${source.url}-${index}`}
          url={source.url}
          title={source.title}
          sourceType={source.sourceType}
          quote={quote}
        />
      ))}
    </div>
  );
}
