/** Serializable document shape passed from the Documents page to client components. */
export type LibraryDocument = {
  id: string;
  name: string;
  status: string;
  sizeBytes: number;
  uploadedLabel: string;
  chunkCount: number;
  totalPages: number | null;
  ocrPages: number;
  unreadablePages: number;
  error: string | null;
  job: { status: string; attempts: number; maxAttempts: number } | null;
};

export type DocumentState =
  | { kind: "ready"; label: string }
  | { kind: "indexing"; label: string }
  | { kind: "queued"; label: string }
  | { kind: "retrying"; label: string }
  | { kind: "failed"; label: string; error: string };

/** Statuses that mean the ingestion worker still has work to do. */
export function isProcessingStatus(status: string) {
  return status === "uploaded" || status === "processing";
}

export function documentState(document: LibraryDocument): DocumentState {
  const job = document.job;
  if (document.status === "ready") return { kind: "ready", label: "Ready" };
  if (document.status === "error") {
    return { kind: "failed", label: "Failed", error: document.error ?? "Indexing failed. Try again." };
  }
  if (job?.status === "running") return { kind: "indexing", label: "Indexing" };
  if (job?.status === "pending" && job.attempts > 0) {
    return { kind: "retrying", label: `Retrying ${job.attempts + 1} of ${job.maxAttempts}` };
  }
  if (job?.status === "pending" || document.status === "uploaded") return { kind: "queued", label: "Queued" };
  return { kind: "indexing", label: "Indexing" };
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
