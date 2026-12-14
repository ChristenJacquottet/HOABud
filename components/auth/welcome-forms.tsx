"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import { Building2, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { acceptInvitation } from "@/app/invite/actions";
import { createCommunity, createWorkspace } from "@/app/welcome/actions";
import { FormAlert } from "@/components/auth/form-alert";
import { SubmitButton } from "@/components/auth/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
          <Loader2 className="animate-spin" aria-hidden="true" />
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
    <Card>
      <CardHeader>
        <CardTitle>You&apos;ve been invited</CardTitle>
        <CardDescription>Join your team&apos;s workspace to see its communities and documents.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y rounded-lg border">
          {invitations.map((invitation) => (
            <li key={invitation.id} className="flex items-center gap-3 px-3 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Building2 className="size-4" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium">{invitation.workspaceName}</span>
                  <Badge variant="secondary" className="capitalize">
                    {invitation.role}
                  </Badge>
                </div>
                {invitation.inviterEmail ? (
                  <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                    <Mail className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">Invited by {invitation.inviterEmail}</span>
                  </span>
                ) : null}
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
    <Card>
      <CardHeader>
        <CardTitle>{hasInvitations ? "Or create your own workspace" : "Create your workspace"}</CardTitle>
        <CardDescription>
          A workspace is your management company. You can invite your team to it later.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          {error ? <FormAlert>{error}</FormAlert> : null}
          <div className="flex flex-col gap-2">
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
          <SubmitButton
            className="w-full"
            variant={hasInvitations ? "outline" : "default"}
            pending={pending}
            pendingLabel="Creating workspace…"
          >
            Continue
          </SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}

export function CommunityForm({ orgId, workspaceName }: { orgId: string; workspaceName: string }) {
  const [state, action, pending] = useActionState(createCommunity, null);
  const error = state && !state.ok ? state.error : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add your first community</CardTitle>
        <CardDescription>
          Communities in <span className="font-medium text-foreground">{workspaceName}</span> each keep their own
          documents and chats.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="orgId" value={orgId} />
          {error ? <FormAlert>{error}</FormAlert> : null}
          <div className="flex flex-col gap-2">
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
          <div className="flex flex-col gap-2">
            <Label htmlFor="community-location">
              Location <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="community-location"
              name="location"
              placeholder="Austin, TX"
              autoComplete="address-level2"
              maxLength={160}
            />
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <SubmitButton className="w-full" pending={pending} pendingLabel="Adding community…">
              Continue to documents
            </SubmitButton>
            <Button asChild variant="ghost" className="w-full text-muted-foreground">
              <Link href="/chat">Skip for now</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
