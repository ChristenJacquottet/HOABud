"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type DocumentUploadProps = {
  propertyId: string;
};

const MAX_BYTES = 20 * 1024 * 1024;

async function readError(response: Response, fallback: string) {
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  return payload?.error ?? fallback;
}

/**
 * Three-step upload: ask the API for a signed upload URL, send the PDF straight
 * to Supabase Storage, then tell the API the upload finished so it can index.
 */
export function DocumentUpload({ propertyId }: DocumentUploadProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: "info" | "danger"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  async function upload(file: File) {
    if (file.size > MAX_BYTES) throw new Error("PDF must be 20 MB or smaller.");

    setMessage({ tone: "info", text: `Uploading ${file.name}...` });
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

    const { message: done } = (await completeResponse.json()) as { message?: string };
    return done ?? `${file.name} is being indexed.`;
  }

  return (
    <form
      className="form-stack"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const file = inputRef.current?.files?.[0];
        if (!file) return;

        startTransition(async () => {
          try {
            const text = await upload(file);
            form.reset();
            setMessage({ tone: "info", text });
          } catch (error) {
            setMessage({ tone: "danger", text: error instanceof Error ? error.message : "Upload failed." });
          } finally {
            router.refresh();
          }
        });
      }}
    >
      <div className="field">
        <label htmlFor="document-file">PDF document (up to 20 MB, scanned is fine)</label>
        <input ref={inputRef} id="document-file" name="file" type="file" accept="application/pdf,.pdf" required />
      </div>
      <button className="button" disabled={isPending} type="submit">
        <Upload size={18} aria-hidden="true" />
        {isPending ? "Uploading..." : "Upload and index"}
      </button>
      {message ? <div className={`notice ${message.tone === "danger" ? "danger" : ""}`}>{message.text}</div> : null}
    </form>
  );
}
