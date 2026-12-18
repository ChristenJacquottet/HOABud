"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { trackEvent } from "@/lib/analytics/posthog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const MAX_BYTES = 20 * 1024 * 1024;
const CONCURRENCY = 3;

export type UploadPhase = "uploading" | "indexing" | "ready" | "error";

export type UploadItem = {
  key: string;
  name: string;
  size: number;
  phase: UploadPhase;
  error?: string;
  documentId?: string;
};

type UploadContextValue = {
  items: UploadItem[];
  disabled: boolean;
  busy: boolean;
  openPicker: () => void;
  addFiles: (files: FileList | File[]) => void;
  clearFinished: () => void;
};

const UploadContext = createContext<UploadContextValue | null>(null);

export function useDocumentUpload() {
  const value = useContext(UploadContext);
  if (!value) throw new Error("useDocumentUpload must be used inside <DocumentUploadProvider>.");
  return value;
}

async function readError(response: Response, fallback: string) {
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  return payload?.error ?? fallback;
}

function isPdf(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

/**
 * Three-step upload, same protocol as before: ask the API for a signed upload
 * URL, send the PDF straight to Supabase Storage, then tell the API the upload
 * finished so it can queue indexing. Returns the new document id.
 */
async function uploadPdf(propertyId: string, file: File) {
  const createResponse = await fetch("/api/documents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ propertyId, fileName: file.name, sizeBytes: file.size, mimeType: file.type })
  });
  if (!createResponse.ok) throw new Error(await readError(createResponse, "Could not start the upload."));

  const { documentId, bucket, path, token } = (await createResponse.json()) as {
    documentId: string;
    bucket: string;
    path: string;
    token: string;
  };

  const supabase = createSupabaseBrowserClient();
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(path, token, file, { contentType: "application/pdf" });
  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  const completeResponse = await fetch(`/api/documents/${documentId}/complete`, { method: "POST" });
  if (!completeResponse.ok) throw new Error(await readError(completeResponse, "Could not start indexing."));

  return documentId;
}

export function DocumentUploadProvider({
  propertyId,
  disabled,
  serverStatuses,
  children
}: {
  propertyId: string;
  /** True when the workspace is at its plan's document limit. */
  disabled: boolean;
  /** Current status of each document in the library, keyed by id. */
  serverStatuses: Record<string, string>;
  children: ReactNode;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const counter = useRef(0);
  const [rawItems, setRawItems] = useState<UploadItem[]>([]);

  const update = useCallback((key: string, patch: Partial<UploadItem>) => {
    setRawItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }, []);

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (!files.length) return;
      if (disabled) {
        toast.error("Your workspace is at its document limit.");
        return;
      }

      const queued: { item: UploadItem; file: File }[] = [];
      const rejected: UploadItem[] = [];
      for (const file of files) {
        const key = `upload-${++counter.current}`;
        const base = { key, name: file.name, size: file.size };
        if (!isPdf(file)) {
          rejected.push({ ...base, phase: "error", error: "Only PDF files are supported." });
        } else if (file.size > MAX_BYTES) {
          rejected.push({ ...base, phase: "error", error: "PDF must be 20 MB or smaller." });
        } else {
          queued.push({ item: { ...base, phase: "uploading" }, file });
        }
      }

      setRawItems((current) => [...queued.map((entry) => entry.item), ...rejected, ...current]);
      if (rejected.length) {
        toast.error(
          rejected.length === 1
            ? `${rejected[0].name}: ${rejected[0].error}`
            : `${rejected.length} files skipped. Only PDFs up to 20 MB are supported.`
        );
      }
      if (!queued.length) return;

      trackEvent("document_upload_started", { file_count: queued.length });

      void (async () => {
        const errors = new Map<string, string[]>();
        let succeeded = 0;
        let next = 0;

        async function worker() {
          while (next < queued.length) {
            const { item, file } = queued[next++];
            try {
              const documentId = await uploadPdf(propertyId, file);
              succeeded += 1;
              update(item.key, { phase: "indexing", documentId });
              router.refresh();
            } catch (error) {
              const message = error instanceof Error ? error.message : "Upload failed.";
              update(item.key, { phase: "error", error: message });
              errors.set(message, [...(errors.get(message) ?? []), file.name]);
            }
          }
        }

        await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queued.length) }, worker));

        if (succeeded) {
          toast.success(
            succeeded === 1 ? "PDF uploaded. Indexing has started." : `${succeeded} PDFs uploaded. Indexing has started.`
          );
        }
        for (const [message, names] of errors) {
          toast.error(names.length === 1 ? `${names[0]}: ${message}` : `${names.length} uploads failed: ${message}`);
        }
        router.refresh();
      })();
    },
    [disabled, propertyId, router, update]
  );

  // Once the server reports a document's final status, reflect it in the queue.
  const items = useMemo(
    () =>
      rawItems.map((item): UploadItem => {
        if (item.phase !== "indexing" || !item.documentId) return item;
        const status = serverStatuses[item.documentId];
        if (status === "ready") return { ...item, phase: "ready" };
        if (status === "error") return { ...item, phase: "error", error: "Indexing failed. See the library below." };
        return item;
      }),
    [rawItems, serverStatuses]
  );

  const value = useMemo<UploadContextValue>(
    () => ({
      items,
      disabled,
      busy: items.some((item) => item.phase === "uploading"),
      openPicker: () => inputRef.current?.click(),
      addFiles,
      clearFinished: () =>
        setRawItems((current) =>
          current.filter((item) => {
            const shown = items.find((candidate) => candidate.key === item.key);
            return shown?.phase === "uploading" || shown?.phase === "indexing";
          })
        )
    }),
    [items, disabled, addFiles]
  );

  return (
    <UploadContext.Provider value={value}>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          const files = event.currentTarget.files;
          if (files) addFiles(files);
          event.currentTarget.value = "";
        }}
      />
      {children}
    </UploadContext.Provider>
  );
}
