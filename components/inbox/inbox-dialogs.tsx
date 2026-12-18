"use client";

import { useState } from "react";
import { Check, Copy, Loader2, Mail, MessageSquare, ShieldCheck, Webhook } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ResidentInquiry } from "@/lib/inbox/types";
import { cn } from "@/lib/utils";

type ManualChannel = "email" | "sms" | "manual";

export function LogInquiryDialog({
  open,
  onOpenChange,
  propertyId,
  communityName,
  readOnly,
  onCreated
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  communityName: string;
  readOnly: boolean;
  onCreated: (result: {
    inquiry: ResidentInquiry;
    draftGenerated: boolean;
    draftError: string | null;
  }) => void;
}) {
  const [channel, setChannel] = useState<ManualChannel>("email");
  const [senderName, setSenderName] = useState("");
  const [senderContact, setSenderContact] = useState("");
  const [subject, setSubject] = useState("");
  const [question, setQuestion] = useState("");
  const [generateDraft, setGenerateDraft] = useState(!readOnly);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setChannel("email");
    setSenderName("");
    setSenderContact("");
    setSubject("");
    setQuestion("");
    setGenerateDraft(!readOnly);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cleanQuestion = question.trim();
    if (!cleanQuestion || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/inbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          channel,
          senderName: senderName.trim() || null,
          senderContact: senderContact.trim() || null,
          subject: channel === "sms" ? null : subject.trim() || null,
          question: cleanQuestion,
          generateDraft: generateDraft && !readOnly
        })
      });

      const payload = (await response.json().catch(() => null)) as
        | {
            inquiry?: ResidentInquiry;
            draftGenerated?: boolean;
            draftError?: string | null;
            error?: string;
          }
        | null;

      if (!response.ok || !payload?.inquiry) {
        setError(payload?.error ?? "Could not log this homeowner question.");
        return;
      }

      onCreated({
        inquiry: payload.inquiry,
        draftGenerated: Boolean(payload.draftGenerated),
        draftError: payload.draftError ?? null
      });
      resetForm();
      onOpenChange(false);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!submitting) {
          if (!nextOpen) setError(null);
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log homeowner question</DialogTitle>
          <DialogDescription>
            Add an incoming email, text, or phone call for {communityName}. Nothing is sent until you review and approve it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="inbox-log-channel">Channel</Label>
            <Select
              value={channel}
              onValueChange={(value) => setChannel(value as ManualChannel)}
              disabled={submitting}
            >
              <SelectTrigger id="inbox-log-channel" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS / Text</SelectItem>
                <SelectItem value="manual">Manual / Phone / Walk-in</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="inbox-log-name">
                Homeowner name <span className="font-medium text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="inbox-log-name"
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
                placeholder="Jordan Patel"
                maxLength={160}
                disabled={submitting}
                className="h-11 text-sm"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="inbox-log-contact">
                {channel === "sms" ? "Phone" : "Email / contact"}{" "}
                <span className="font-medium text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="inbox-log-contact"
                type={channel === "email" ? "email" : "text"}
                value={senderContact}
                onChange={(event) => setSenderContact(event.target.value)}
                placeholder={channel === "sms" ? "+1 (555) 234-5678" : "jordan@example.com"}
                maxLength={254}
                disabled={submitting}
                className="h-11 text-sm"
              />
            </div>
          </div>

          {channel !== "sms" ? (
            <div className="grid gap-1.5">
              <Label htmlFor="inbox-log-subject">
                Subject <span className="font-medium text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="inbox-log-subject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Question about driveway trailer parking"
                maxLength={240}
                disabled={submitting}
                className="h-11 text-sm"
              />
            </div>
          ) : null}

          <div className="grid gap-1.5">
            <Label htmlFor="inbox-log-question">Homeowner question</Label>
            <Textarea
              id="inbox-log-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Paste or summarize the resident's question..."
              rows={4}
              maxLength={4000}
              required
              disabled={submitting}
              className="min-h-28 text-sm leading-relaxed"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)]/55 px-3.5 py-2.5 text-sm font-bold text-[#152232]">
            <input
              type="checkbox"
              checked={generateDraft && !readOnly}
              disabled={submitting || readOnly}
              onChange={(event) => setGenerateDraft(event.target.checked)}
              className="mt-0.5 size-4 accent-[#152232]"
            />
            <span>
              <strong className="font-extrabold">Draft cited reply with Bud right away</strong>
              <span className="block text-xs font-medium text-[#152232]/85">
                {readOnly
                  ? "Upgrade in Settings → Billing to generate new AI drafts."
                  : "Bud prepares a draft for your review — nothing is auto-sent."}
              </span>
            </span>
          </label>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border-[3px] border-border bg-destructive px-3.5 py-2.5 text-sm font-bold text-destructive-foreground bb-shadow-sm"
            >
              {error}
            </div>
          ) : null}

          <DialogFooter className="border-t-[3px] border-border pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !question.trim()}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  {generateDraft && !readOnly ? "Saving & drafting…" : "Saving…"}
                </>
              ) : (
                "Add to inbox"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CopyField({
  label,
  value,
  hint,
  disabled = false
}: {
  label: string;
  value: string;
  hint?: string;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (disabled) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`Copied ${label.toLowerCase()}`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy automatically. Select the text to copy it.");
    }
  }

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold tracking-[0.06em] uppercase text-foreground">
          {label}
        </span>
        {hint ? <span className="text-xs font-medium text-muted-foreground">{hint}</span> : null}
      </div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border-[3px] border-border bg-muted px-3 py-2 font-mono text-xs font-bold text-foreground whitespace-nowrap">
          {value}
        </code>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={disabled}
          aria-label={`Copy ${label}`}
          onClick={() => void handleCopy()}
          className={cn(copied && "bg-[var(--bb-green)] text-[#152232]")}
        >
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}

export function ConnectChannelsDialog({
  open,
  onOpenChange,
  communityName,
  inboundEmailToken,
  appUrl,
  emailConfigured
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  communityName: string;
  inboundEmailToken: string | null;
  appUrl: string;
  emailConfigured: boolean;
}) {
  const origin = appUrl.replace(/\/+$/, "");
  const tokenReady = Boolean(inboundEmailToken);
  const token = inboundEmailToken ?? "<token-pending>";
  const forwardingAddress = `inbox+${token}@inbound.hoabud.com`;
  const emailWebhookUrl = `${origin}/api/webhooks/inbound-email`;
  const smsWebhookUrl = `${origin}/api/webhooks/inbound-sms?token=${token}`;

  const sampleCurl = `curl -X POST "${emailWebhookUrl}" \\
  -H "Authorization: Bearer $HOABUD_INBOUND_WEBHOOK_SECRET" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "${forwardingAddress}",
    "from": "Jordan Patel <jordan@example.com>",
    "subject": "Fence height question",
    "text": "Can we install a 6-foot cedar fence in the backyard?"
  }'`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Webhook className="size-5 shrink-0" aria-hidden="true" />
            Connect Email &amp; SMS
          </DialogTitle>
          <DialogDescription>
            Route incoming homeowner emails and texts straight into {communityName}&apos;s triage desk.
          </DialogDescription>
        </DialogHeader>

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-3.5 py-2.5 text-sm font-extrabold text-[#152232]"
        >
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Human-in-the-loop only: webhooks log questions and prepare cited drafts. Bud never auto-sends a reply.
          </span>
        </div>

        <div className="grid gap-4">
          <CopyField
            label="Community inbound token"
            value={token}
            hint={tokenReady ? "Unique to this community" : "Token pending"}
            disabled={!tokenReady}
          />

          <div className="grid gap-3 rounded-lg border-[3px] border-border bg-card p-4 bb-shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-md border-2 border-border bg-[var(--bb-blue)] text-[#152232]">
                  <Mail className="size-4" aria-hidden="true" />
                </span>
                <h3 className="text-base font-black">Inbound Email</h3>
              </div>
              <Badge variant={emailConfigured ? "default" : "secondary"}>
                {emailConfigured ? "Outbound Resend ready" : "Copy-only until Resend is set"}
              </Badge>
            </div>
            <CopyField
              label="Plus-addressed recipient"
              value={forwardingAddress}
              hint="Or pass token in JSON"
              disabled={!tokenReady}
            />
            <CopyField label="Email webhook endpoint" value={emailWebhookUrl} />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Send <code className="font-mono font-bold text-foreground">Authorization: Bearer &lt;HOABUD_INBOUND_WEBHOOK_SECRET&gt;</code> on every webhook call. Endpoints fail closed (<strong className="text-foreground">503</strong> if unset, <strong className="text-foreground">401</strong> if invalid).
            </p>
          </div>

          <div className="grid gap-3 rounded-lg border-[3px] border-border bg-card p-4 bb-shadow-sm">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-md border-2 border-border bg-[var(--bb-green)] text-[#152232]">
                <MessageSquare className="size-4" aria-hidden="true" />
              </span>
              <h3 className="text-base font-black">Inbound SMS</h3>
            </div>
            <CopyField
              label="SMS webhook endpoint"
              value={smsWebhookUrl}
              hint="JSON or Twilio form-encoded"
              disabled={!tokenReady}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Accepts JSON (<code className="font-mono font-bold text-foreground">from</code>, <code className="font-mono font-bold text-foreground">body</code>, <code className="font-mono font-bold text-foreground">token</code>) and Twilio form webhooks (<code className="font-mono font-bold text-foreground">From</code>, <code className="font-mono font-bold text-foreground">Body</code>) with the same Bearer secret header.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Twilio form webhooks must be forwarded through a relay or edge function that attaches the <code className="font-mono font-bold text-foreground">Authorization: Bearer</code> header.
            </p>
          </div>

          <div className="grid gap-1.5">
            <span className="text-xs font-extrabold tracking-[0.06em] uppercase text-foreground">
              Test webhook example
            </span>
            <pre className="overflow-x-auto rounded-lg border-[3px] border-border bg-[#152232] p-3.5 font-mono text-xs leading-relaxed text-[#faf8f4]">
              {sampleCurl}
            </pre>
          </div>
        </div>

        <DialogFooter className="border-t-[3px] border-border pt-4">
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
