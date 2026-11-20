"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";

type DocumentUploadProps = {
  propertyId: string;
};

export function DocumentUpload({ propertyId }: DocumentUploadProps) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="form-stack"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const formData = new FormData(form);
        setMessage("Uploading and indexing document...");

        startTransition(async () => {
          const response = await fetch("/api/documents/upload", {
            method: "POST",
            body: formData
          });

          const payload = (await response.json()) as {
            message?: string;
            error?: string;
          };

          if (!response.ok) {
            setMessage(payload.error ?? "Upload failed.");
            return;
          }

          form.reset();
          setMessage(payload.message ?? "Document indexed.");
          router.refresh();
        });
      }}
    >
      <input name="propertyId" type="hidden" value={propertyId} />
      <div className="field">
        <label htmlFor="document-file">PDF document</label>
        <input id="document-file" name="file" type="file" accept="application/pdf,.pdf" required />
      </div>
      <button className="button" disabled={isPending} type="submit">
        <Upload size={18} aria-hidden="true" />
        {isPending ? "Indexing..." : "Upload and index"}
      </button>
      {message ? <div className="notice">{message}</div> : null}
    </form>
  );
}
