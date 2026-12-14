"use client";

import { useRef, useState } from "react";
import { CheckCircle2, CircleAlert, FileText, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { formatBytes } from "./types";
import { useDocumentUpload, type UploadItem } from "./upload-provider";

/** Header button that opens the file picker. */
export function UploadButton() {
  const { openPicker, disabled, busy } = useDocumentUpload();
  return (
    <Button size="sm" onClick={openPicker} disabled={disabled}>
      {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
      {busy ? "Uploading…" : "Upload PDFs"}
    </Button>
  );
}

/** Drag-and-drop target. `large` is the empty-state call to action. */
export function Dropzone({ large = false }: { large?: boolean }) {
  const { addFiles, openPicker, disabled } = useDocumentUpload();
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  return (
    <div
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
        "flex rounded-xl border border-dashed bg-card transition-colors",
        large
          ? "flex-col items-center justify-center gap-3 px-6 py-14 text-center"
          : "flex-col items-start gap-3 px-4 py-4 sm:flex-row sm:items-center",
        dragging && "border-primary bg-primary/5",
        disabled && "opacity-60"
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-muted",
          large ? "size-12" : "size-9",
          dragging && "bg-primary/10"
        )}
      >
        <Upload
          className={cn(large ? "size-5" : "size-4", dragging ? "text-primary" : "text-muted-foreground")}
          aria-hidden="true"
        />
      </div>
      <div className={cn("min-w-0", !large && "flex-1")}>
        <p className="text-sm font-medium">
          {large ? "Upload your governing documents" : dragging ? "Drop to upload" : "Drag PDFs here to upload"}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {large
            ? "CC&Rs, bylaws, rules and amendments. PDFs up to 20 MB each; scanned pages are read with OCR."
            : "Several at once is fine. PDFs up to 20 MB each, scanned is fine."}
        </p>
      </div>
      <Button
        variant={large ? "default" : "outline"}
        size={large ? "default" : "sm"}
        onClick={openPicker}
        disabled={disabled}
        className={large ? "mt-1" : undefined}
      >
        {large ? <Upload aria-hidden="true" /> : null}
        {large ? "Choose PDFs" : "Browse files"}
      </Button>
      {large ? <p className="text-xs text-muted-foreground">or drag and drop them here</p> : null}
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
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Loader2 className="size-3 animate-spin" aria-hidden="true" /> Uploading
        </span>
      );
    case "indexing":
      return (
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Loader2 className="size-3 animate-spin" aria-hidden="true" /> Indexing
        </span>
      );
    case "ready":
      return (
        <span className="inline-flex items-center gap-1 text-primary">
          <CheckCircle2 className="size-3" aria-hidden="true" /> Ready
        </span>
      );
    case "error":
      return (
        <span className="inline-flex items-center gap-1 text-destructive">
          <CircleAlert className="size-3" aria-hidden="true" /> Failed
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
    <div className="rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <p className="text-sm font-medium">
          Uploads <span className="font-normal text-muted-foreground">· {items.length}</span>
        </p>
        {!active ? (
          <Button variant="ghost" size="xs" onClick={clearFinished}>
            Clear
          </Button>
        ) : null}
      </div>
      <ul className="divide-y" aria-live="polite">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-3 px-4 py-3">
            <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate font-medium">{item.name}</span>
                <span className="shrink-0 text-xs">
                  <PhaseLabel item={item} />
                </span>
              </div>
              <Progress
                value={PHASE_PROGRESS[item.phase]}
                className={cn(
                  "mt-2",
                  item.phase === "error" && "[&_[data-slot=progress-indicator]]:bg-destructive",
                  (item.phase === "uploading" || item.phase === "indexing") && "animate-pulse"
                )}
                aria-label={`${item.name} progress`}
              />
              <p className="mt-1.5 truncate text-xs text-muted-foreground">
                {item.phase === "error" && item.error ? item.error : formatBytes(item.size)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
