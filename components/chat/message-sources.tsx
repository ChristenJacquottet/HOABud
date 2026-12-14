"use client";

import { useAuiState } from "@assistant-ui/react";
import { CitationSource } from "@/components/chat/citation-source";
import { citedLabels, sourceLabel } from "@/lib/chat/citations";

type SourcePart = { type: "source"; url?: string; title?: string; sourceType?: string };

/**
 * "Sources" row under an answer (pattern from React Bits Pro App UI ai-chat-1).
 * Source parts stream in before the text, so they're collected here instead
 * of rendering inline above the answer.
 */
export function MessageSources() {
  const parts = useAuiState((s) => s.message.parts);
  const all = parts as readonly { type: string; text?: string }[];
  const text = all.map((part) => (part.type === "text" ? part.text ?? "" : "")).join("\n");
  // Only list excerpts the answer actually cites ("nothing found" answers cite none),
  // once per page.
  const cited = citedLabels(text);
  const seen = new Set<string>();
  const sources = all.filter((part): part is SourcePart => {
    if (part.type !== "source") return false;
    const source = part as SourcePart;
    const label = sourceLabel(source.title);
    if (!label || !cited.has(label) || seen.has(source.url ?? label)) return false;
    seen.add(source.url ?? label);
    return true;
  });
  if (!sources.length) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-0">
      <span className="mr-1 mt-2 text-xs text-muted-foreground">Sources</span>
      {sources.map((source, index) => (
        <CitationSource key={`${source.url}-${index}`} url={source.url} title={source.title} sourceType={source.sourceType} />
      ))}
    </div>
  );
}
