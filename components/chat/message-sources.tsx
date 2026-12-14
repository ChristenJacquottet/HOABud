"use client";

import { useAuiState } from "@assistant-ui/react";
import { CitationSource } from "@/components/chat/citation-source";

type SourcePart = { type: "source"; url?: string; title?: string; sourceType?: string };

/**
 * "Sources" row under an answer (pattern from React Bits Pro App UI ai-chat-1).
 * Source parts stream in before the text, so they're collected here instead
 * of rendering inline above the answer.
 */
export function MessageSources() {
  const parts = useAuiState((s) => s.message.parts);
  const sources = (parts as readonly { type: string }[]).filter(
    (part): part is SourcePart => part.type === "source"
  );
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
