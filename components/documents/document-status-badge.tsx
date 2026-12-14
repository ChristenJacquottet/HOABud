"use client";

import { CheckCircle2, CircleAlert, Clock, Loader2, RotateCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { DocumentState } from "./types";

export function DocumentStatusBadge({ state }: { state: DocumentState }) {
  switch (state.kind) {
    case "ready":
      return (
        <Badge variant="outline" className="gap-1 text-foreground">
          <CheckCircle2 className="text-primary" aria-hidden="true" />
          {state.label}
        </Badge>
      );
    case "indexing":
      return (
        <Badge variant="secondary" className="gap-1">
          <Loader2 className="animate-spin" aria-hidden="true" />
          {state.label}
        </Badge>
      );
    case "queued":
      return (
        <Badge variant="secondary" className="gap-1">
          <Clock aria-hidden="true" />
          {state.label}
        </Badge>
      );
    case "retrying":
      return (
        <Badge variant="secondary" className="gap-1">
          <RotateCw aria-hidden="true" />
          {state.label}
        </Badge>
      );
    case "failed":
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label={`Failed: ${state.error}`}
            >
              <Badge variant="outline" className="gap-1 border-destructive/30 bg-destructive/10 text-destructive">
                <CircleAlert aria-hidden="true" />
                {state.label}
              </Badge>
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">{state.error}</TooltipContent>
        </Tooltip>
      );
  }
}
