"use client";

import { useRef, useState } from "react";
import { CheckCircle2, CircleAlert, Loader2, Upload } from "lucide-react";
import { Bud, type BudMood } from "@/components/bud";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { formatBytes } from "./types";
import { useDocumentUpload, type UploadItem } from "./upload-provider";

/** Header button that opens the file picker. */
export function UploadButton() {
  const { openPicker, disabled, busy } = useDocumentUpload();
  return (
    <Button size="sm" onClick={openPicker} disabled={disabled}>
      {busy ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Upload aria-hidden="true" />}
      {busy ? "Uploading…" : "Upload PDFs"}
    </Button>
  );
}

/** Bold Buddy drag-and-drop target with live Bud mood reactions. */
export function Dropzone({ large = false }: { large?: boolean }) {
  const { addFiles, openPicker, disabled, items } = useDocumentUpload();
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const hasActiveUpload = items.some((item) => item.phase === "uploading" || item.phase === "indexing");
  const recentlyDone = !hasActiveUpload && items.some((item) => item.phase === "ready");
  const mood: BudMood = dragging ? "found" : hasActiveUpload ? "thinking" : recentlyDone ? "found" : large ? "wave" : "idle";

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Upload PDFs"
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && openPicker()}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && !disabled) {
          event.preventDefault();
          openPicker();
        }
      }}
      onDragEnter={(event) => {
        event.preventDefault();
        if (disabled) return;
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        if (!disabled) addFiles(event.dataTransfer.files);
      }}
      className={cn(
        "cursor-pointer rounded-lg border-[3px] border-dashed border-border bg-card text-card-foreground transition-colors hover:border-solid hover:bg-[var(--bb-yellow)] hover:text-[#152232] hover:shadow-[5px_5px_0_var(--bb-shadow-color)]",
        large
          ? "flex flex-col items-center justify-center gap-2.5 px-6 py-12 text-center"
          : "grid grid-cols-[54px_minmax(0,1fr)] items-center gap-4 px-5 py-4 sm:grid-cols-[62px_minmax(0,1fr)_auto]",
        dragging && "border-solid bg-[var(--bb-yellow)] text-[#152232] shadow-[5px_5px_0_var(--bb-shadow-color)]",
        disabled && "pointer-events-none opacity-45"
      )}
    >
      <div className={cn(large ? "mb-2 w-28 sm:w-32" : "w-full")}>
        <Bud mood={mood} sticker={large} className="w-full" />
      </div>
      <div className="min-w-0">
        <b className={cn("block font-black tracking-[-0.02em]", large ? "text-[clamp(1.6rem,3.2vw,2.35rem)] leading-[1.02]" : "text-[19px]")}>
          {large ? "Upload your governing documents" : dragging ? "Drop to upload" : "Drag PDFs here to upload"}
        </b>
        <span className={cn("mt-1 block text-[15px] opacity-85", large && "max-w-[52ch]")}>
          {large
            ? "CC&Rs, bylaws, rules and amendments. PDFs up to 20 MB each; scanned pages are read with OCR."
            : "Several at once is fine. PDFs up to 20 MB each, scanned is fine."}
        </span>
      </div>
      <Button
        type="button"
        variant={large ? "default" : "outline"}
        size={large ? "lg" : "sm"}
        onClick={(event) => {
          event.stopPropagation();
          openPicker();
        }}
        disabled={disabled}
        className={cn(large ? "mt-2" : "col-span-2 sm:col-span-1")}
      >
        {large ? <Upload aria-hidden="true" /> : null}
        {large ? "Choose PDFs" : "Browse files"}
      </Button>
      {large ? <small className="text-sm opacity-80">or drag and drop them here</small> : null}
    </div>
  );
}

const PHASE_PROGRESS: Record<UploadItem["phase"], number> = {
  uploading: 35,
  indexing: 75,
  ready: 100,
  error: 100
};

function PhaseLabel({ item }: { item: UploadItem }) {
  switch (item.phase) {
    case "uploading":
      return (
        <span className="inline-flex items-center gap-1.5 font-extrabold">
          <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Uploading
        </span>
      );
    case "indexing":
      return (
        <span className="inline-flex items-center gap-1.5 font-extrabold">
          <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Indexing
        </span>
      );
    case "ready":
      return (
        <span className="inline-flex items-center gap-1.5 font-extrabold">
          <CheckCircle2 className="size-3.5" aria-hidden="true" /> Ready
        </span>
      );
    case "error":
      return (
        <span className="inline-flex items-center gap-1.5 font-extrabold">
          <CircleAlert className="size-3.5" aria-hidden="true" /> Failed
        </span>
      );
  }
}

/** Per-file progress for uploads started on this page. */
export function UploadQueue() {
  const { items, clearFinished } = useDocumentUpload();
  if (!items.length) return null;
  const active = items.some((item) => item.phase === "uploading" || item.phase === "indexing");

  return (
    <Card className="gap-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-black tracking-[-0.02em]">
          Uploads &middot; {items.length}
        </h3>
        {!active ? (
          <Button variant="outline" size="sm" onClick={clearFinished}>
            Clear
          </Button>
        ) : null}
      </div>
      <ul className="flex flex-col divide-y divide-[var(--bb-line)]" aria-live="polite">
        {items.map((item) => (
          <li
            key={item.key}
            className="grid grid-cols-1 items-center gap-2 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(140px,0.55fr)] sm:gap-4"
          >
            <div className="min-w-0">
              <b className="block truncate text-[15px] font-extrabold">{item.name}</b>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <PhaseLabel item={item} />
                <span>&middot;</span>
                <span className="truncate">{item.phase === "error" && item.error ? item.error : formatBytes(item.size)}</span>
              </div>
            </div>
            <Progress
              value={PHASE_PROGRESS[item.phase]}
              className={cn(
                item.phase === "error" && "[&_[data-slot=progress-indicator]]:bg-destructive"
              )}
              aria-label={`${item.name} progress`}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}
