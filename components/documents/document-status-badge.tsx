"use client";

import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { DocumentState } from "./types";

/** Bold Buddy status badges: green Ready, yellow in-progress, solid ink Failed (no red). */
export function DocumentStatusBadge({ state }: { state: DocumentState }) {
  switch (state.kind) {
    case "ready":
      return (
        <Badge variant="default">
          <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
          {state.label}
        </Badge>
      );
    case "indexing":
    case "queued":
    case "retrying":
      return (
        <Badge variant="secondary">
          <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
          {state.label}
        </Badge>
      );
    case "failed":
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="rounded-[6px] outline-none focus-visible:outline-[3px] focus-visible:outline-ring"
              aria-label={`Failed: ${state.error}`}
            >
              <Badge variant="destructive">
                <span className="size-[7px] rounded-full bg-destructive-foreground" aria-hidden="true" />
                {state.label}
              </Badge>
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">{state.error}</TooltipContent>
        </Tooltip>
      );
  }
}
