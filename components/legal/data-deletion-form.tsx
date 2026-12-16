"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DATA_DELETION_SCOPES,
  DATA_DELETION_SCOPE_LABELS,
  type DataDeletionScope
} from "@/lib/legal/data-deletion";

type SubmissionReceipt = {
  referenceCode: string;
  status: string;
  submittedAt: string;
};

export function DataDeletionForm() {
  const [email, setEmail] = useState("");
  const [scope, setScope] = useState<DataDeletionScope>("facebook_login");
  const [workspaceName, setWorkspaceName] = useState("");
  const [details, setDetails] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/data-deletion-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          scope,
          workspaceName,
          details,
          website
        })
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<SubmissionReceipt> & {
        error?: string;
      };

      if (!response.ok || !payload.referenceCode) {
        setError(payload.error ?? "We could not record your request right now. Please try again.");
        setSubmitting(false);
        return;
      }

      setReceipt({
        referenceCode: payload.referenceCode,
        status: payload.status ?? "received",
        submittedAt: payload.submittedAt ?? new Date().toISOString()
      });
    } catch {
      setError("Network error while sending your request. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    return (
      <div
        role="status"
        className="mt-5 rounded-lg border-[3px] border-border bg-[var(--bb-green)] p-5 text-[#152232] bb-shadow-sm"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
          <div className="min-w-0 space-y-2">
            <p className="!mt-0 text-lg font-black">Deletion request recorded</p>
            <p className="!mt-1 text-[15px] font-medium">
              Your request has been logged for manual review and ownership verification under reference{" "}
              <strong className="rounded border-2 border-[#152232] bg-[#FAF8F4] px-2 py-0.5 font-mono text-sm">
                {receipt.referenceCode}
              </strong>
              .
            </p>
            <p className="!mt-1 text-sm font-medium opacity-90">
              Save this reference code. Unauthenticated form requests are not processed automatically — we verify
              account ownership before removing data. If you still have access to your account, you can delete your
              account immediately in <strong>Settings &rarr; General &rarr; Delete account</strong>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 space-y-4 rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow-sm sm:p-6"
    >
      {/* Hidden honeypot field for automated spam filtering */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="deletion-website">Website</label>
        <input
          id="deletion-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="deletion-email">Account email address</Label>
        <Input
          id="deletion-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <p className="!mt-0.5 text-xs font-medium text-muted-foreground">
          Use the email tied to your HOA Bud or Facebook Login account so we can locate your records.
        </p>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="deletion-scope">What would you like deleted?</Label>
        <select
          id="deletion-scope"
          name="scope"
          value={scope}
          onChange={(event) => setScope(event.target.value as DataDeletionScope)}
          className="h-11 w-full rounded-lg border-[3px] border-border bg-background px-3 text-[15px] font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {DATA_DELETION_SCOPES.map((option) => (
            <option key={option} value={option}>
              {DATA_DELETION_SCOPE_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="deletion-workspace">Workspace or community name (optional)</Label>
        <Input
          id="deletion-workspace"
          name="workspaceName"
          type="text"
          maxLength={160}
          placeholder="e.g. Arbor Creek HOA"
          value={workspaceName}
          onChange={(event) => setWorkspaceName(event.target.value)}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="deletion-details">Additional details (optional)</Label>
        <textarea
          id="deletion-details"
          name="details"
          rows={3}
          maxLength={2000}
          placeholder="Include any helpful context (for example, if you used Facebook Login or need a shared workspace reviewed)."
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          className="w-full rounded-lg border-[3px] border-border bg-background px-3 py-2.5 text-[15px] font-medium text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border-[3px] border-border bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="!mt-0 text-xs font-medium text-muted-foreground">
          Submitting this form logs a verified reference number for manual review; deletion is not automatic.
        </p>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Recording request…
            </>
          ) : (
            "Submit deletion request"
          )}
        </Button>
      </div>
    </form>
  );
}
