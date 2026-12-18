"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { acceptInvitation } from "@/app/invite/actions";
import {
  createCommunity,
  createDemoCommunity,
  createDemoWorkspace,
  createWorkspace
} from "@/app/welcome/actions";
import { FormAlert } from "@/components/auth/form-alert";
import { SubmitButton } from "@/components/auth/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trackEvent } from "@/lib/analytics/posthog";

export type PendingInvitation = {
  id: string;
  workspaceName: string;
  role: "admin" | "member";
  inviterEmail: string | null;
};

export function AcceptInvitationButton({
  invitationId,
  className,
  size = "sm",
  label = "Accept"
}: {
  invitationId: string;
  className?: string;
  size?: "sm" | "lg" | "default";
  label?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size={size}
      className={className}
      disabled={pending}
      aria-busy={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await acceptInvitation(invitationId);
          // On success the action redirects to /chat; only failures return.
          if (result && !result.ok) toast.error(result.error);
        })
      }
    >
      {pending ? (
        <>
          <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Joining…
        </>
      ) : (
        label
      )}
    </Button>
  );
}

export function InvitationList({ invitations }: { invitations: PendingInvitation[] }) {
  return (
    <Card className="shadow-[6px_6px_0_var(--bb-shadow-color)]">
      <CardHeader>
        <CardTitle className="text-2xl">You&apos;ve been invited</CardTitle>
        <CardDescription>Join your team&apos;s workspace to see its communities and documents.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border bg-background px-3.5 py-3"
            >
              <div className="min-w-0 flex-1">
                <b className="block truncate text-base font-extrabold">{invitation.workspaceName}</b>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <Badge className="capitalize">
                    <span className="size-1.5 rounded-full bg-[#152232]" aria-hidden="true" />
                    {invitation.role}
                  </Badge>
                  {invitation.inviterEmail ? (
                    <span className="truncate">Invited by {invitation.inviterEmail}</span>
                  ) : null}
                </div>
              </div>
              <AcceptInvitationButton invitationId={invitation.id} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function WorkspaceForm({ hasInvitations }: { hasInvitations: boolean }) {
  const [state, action, pending] = useActionState(createWorkspace, null);
  const error = state && !state.ok ? state.error : null;

  return (
    <Card className="shadow-[6px_6px_0_var(--bb-shadow-color)]">
      <CardHeader>
        <CardTitle className="text-2xl">
          {hasInvitations ? "Or create your own workspace" : "Create your workspace"}
        </CardTitle>
        <CardDescription>
          A workspace is your management company. You can invite your team to it later.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          {error ? <FormAlert>{error}</FormAlert> : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="workspace-name">Management company name</Label>
            <Input
              id="workspace-name"
              name="name"
              placeholder="Evergreen Community Management"
              autoComplete="organization"
              minLength={2}
              maxLength={120}
              required
              autoFocus={!hasInvitations}
            />
          </div>
          <div className="pt-1">
            <SubmitButton
              className="w-full sm:w-auto"
              pending={pending}
              pendingLabel="Creating workspace…"
            >
              Continue
            </SubmitButton>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function SampleWorkspaceCard() {
  const [state, action, pending] = useActionState(createDemoWorkspace, null);
  const error = state && !state.ok ? state.error : null;

  return (
    <Card className="bg-[var(--bb-blue)] text-[#152232] shadow-[6px_6px_0_var(--bb-shadow-color)]">
      <CardHeader>
        <CardTitle className="text-2xl text-[#152232]">Just want to look around first?</CardTitle>
        <CardDescription className="text-[#152232]/90">
          Explore Magnolia Creek HOA—your own private sandbox pre-loaded with CC&amp;Rs, Bylaws, and a 2024 Amendment
          ready for cited Q&amp;A and instant PDF highlights. Add your real community anytime.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-3">
          {error ? <FormAlert>{error}</FormAlert> : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              size="lg"
              disabled={pending}
              aria-busy={pending}
              onClick={() => trackEvent("sample_community_started", {})}
              className="w-full sm:w-auto"
            >
              {pending ? (
                <>
                  <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  Setting up Magnolia Creek HOA…
                </>
              ) : (
                <>
                  <Sparkles aria-hidden="true" />
                  Try a sample community
                </>
              )}
            </Button>
            {pending ? (
              <span role="status" aria-live="polite" className="text-sm font-bold text-[#152232]">
                Generating sample PDFs and indexing…
              </span>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function CommunityForm({ orgId, workspaceName }: { orgId: string; workspaceName: string }) {
  const [state, action, pending] = useActionState(createCommunity, null);
  const [demoState, demoAction, demoPending] = useActionState(createDemoCommunity, null);
  const error = (state && !state.ok ? state.error : null) ?? (demoState && !demoState.ok ? demoState.error : null);
  const busy = pending || demoPending;

  return (
    <Card className="shadow-[6px_6px_0_var(--bb-shadow-color)]">
      <CardHeader>
        <CardTitle className="text-2xl">Add your first community</CardTitle>
        <CardDescription>
          Communities in <span className="font-extrabold text-foreground">{workspaceName}</span> each keep their own
          documents and chats.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="orgId" value={orgId} />
          {error ? <FormAlert>{error}</FormAlert> : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="community-name">Community name</Label>
            <Input
              id="community-name"
              name="name"
              placeholder="Magnolia Creek HOA"
              minLength={2}
              maxLength={120}
              required
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="community-location">
              Location <span className="font-medium text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="community-location"
              name="location"
              placeholder="Austin, TX"
              autoComplete="address-level2"
              maxLength={160}
            />
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <SubmitButton
              className="flex-1 sm:flex-none"
              pending={pending}
              disabled={busy}
              pendingLabel="Adding community…"
            >
              Continue to documents
            </SubmitButton>
            <Button asChild variant="outline" className="flex-1 sm:flex-none">
              <Link href="/dashboard">Skip for now</Link>
            </Button>
          </div>
        </form>

        <form
          action={demoAction}
          className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--bb-line)] pt-3"
        >
          <input type="hidden" name="orgId" value={orgId} />
          <span className="text-sm text-muted-foreground">Want to see Bud with governing docs already indexed?</span>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            disabled={busy}
            aria-busy={demoPending}
            onClick={() => trackEvent("sample_community_started", {})}
            className="underline decoration-2 underline-offset-4"
          >
            {demoPending ? (
              <>
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Setting up Magnolia Creek HOA…
              </>
            ) : (
              <>
                <Sparkles aria-hidden="true" />
                Or load a sample community
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
