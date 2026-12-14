import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CircleAlert } from "lucide-react";
import { signOutToInvitation } from "@/app/invite/actions";
import { AuthBrand } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { AcceptInvitationButton } from "@/components/auth/welcome-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthedContext, getOrgRole } from "@/lib/auth/access";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Invitation · HOA Bud", robots: { index: false } };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROLE_COPY = {
  admin: "Admins manage communities, documents, invitations and billing.",
  member: "Members can read documents and ask questions."
} as const;

/** "jordan@evergreen.com" → "j•••••@e••••••••.com" (never reveal the full address). */
function maskEmail(email: string) {
  const [local, domain = ""] = email.split("@");
  const dot = domain.lastIndexOf(".");
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : "";
  const mask = (value: string) => (value ? `${value[0]}${"•".repeat(Math.min(Math.max(value.length - 1, 2), 8))}` : "");
  return `${mask(local)}@${mask(host)}${tld}`;
}

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

type PublicInvitation = {
  id: string;
  orgId: string;
  email: string;
  role: "admin" | "member";
  workspaceName: string;
};

/** Loads a pending, unexpired invitation by id. Returns only what the page may show. */
async function loadInvitation(id: string): Promise<PublicInvitation | null> {
  if (!UUID_PATTERN.test(id)) return null;
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("membership_invitations")
    .select("id, org_id, email, role, accepted_at, revoked_at, expires_at, organizations(name)")
    .eq("id", id)
    .maybeSingle();

  if (!data || data.accepted_at || data.revoked_at) return null;
  if (new Date(data.expires_at).getTime() < Date.now()) return null;

  return {
    id: data.id,
    orgId: data.org_id,
    email: data.email,
    role: data.role === "admin" ? "admin" : "member",
    workspaceName: one(data.organizations)?.name ?? "a workspace"
  };
}

function InviteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/40 text-foreground">
      <header className="flex h-14 shrink-0 items-center border-b bg-background px-4 sm:px-6">
        <AuthBrand />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-12 sm:items-center sm:py-16">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}

export default async function InvitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const invitation = await loadInvitation(id);
  const context = await getAuthedContext();

  if (!invitation) {
    return (
      <InviteFrame>
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mx-auto mb-2 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <CircleAlert className="size-5" aria-hidden="true" />
            </span>
            <CardTitle>This invitation isn&apos;t available</CardTitle>
            <CardDescription>
              It may have expired, been revoked, or already been accepted. Ask the person who invited you to send a
              new one.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center border-t py-4">
            <Button asChild variant="outline">
              <Link href={context ? "/chat" : "/login"}>{context ? "Go to HOA Bud" : "Sign in"}</Link>
            </Button>
          </CardFooter>
        </Card>
      </InviteFrame>
    );
  }

  const invitePath = `/invite/${invitation.id}`;
  const userEmail = context?.user.email?.toLowerCase() ?? null;
  const emailMatches = userEmail === invitation.email;
  const alreadyMember = context && emailMatches ? Boolean(await getOrgRole(context, invitation.orgId)) : false;

  let body: React.ReactNode;
  if (!context) {
    body = (
      <div className="flex flex-col gap-2">
        <Button asChild size="lg" className="w-full">
          <Link href={`/signup?next=${encodeURIComponent(invitePath)}`}>Create an account</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link href={`/login?next=${encodeURIComponent(invitePath)}`}>I already have an account</Link>
        </Button>
        <p className="pt-1 text-center text-xs text-muted-foreground">
          Use the email address this invitation was sent to.
        </p>
      </div>
    );
  } else if (!emailMatches) {
    body = (
      <div className="flex flex-col gap-3">
        <FormAlert variant="info">
          You&apos;re signed in as <span className="font-medium text-foreground">{context.user.email}</span>, but this
          invitation was sent to a different address. Sign in with the invited email to accept it.
        </FormAlert>
        <form action={signOutToInvitation.bind(null, invitation.id)}>
          <Button type="submit" size="lg" className="w-full">
            Sign out and switch account
          </Button>
        </form>
        <Button asChild variant="ghost" className="w-full text-muted-foreground">
          <Link href="/chat">Continue as {context.user.email}</Link>
        </Button>
      </div>
    );
  } else if (alreadyMember) {
    body = (
      <div className="flex flex-col gap-3">
        <FormAlert variant="success">You&apos;re already a member of this workspace.</FormAlert>
        <Button asChild size="lg" className="w-full">
          <Link href="/chat">Open HOA Bud</Link>
        </Button>
      </div>
    );
  } else if (!context.user.email_confirmed_at) {
    body = (
      <FormAlert variant="info">
        Confirm your email address first. Open the confirmation link we sent you, then come back to this page.
      </FormAlert>
    );
  } else {
    body = (
      <div className="flex flex-col gap-2">
        <AcceptInvitationButton invitationId={invitation.id} size="lg" className="w-full" label="Accept invitation" />
        <Button asChild variant="ghost" className="w-full text-muted-foreground">
          <Link href="/chat">Not now</Link>
        </Button>
      </div>
    );
  }

  return (
    <InviteFrame>
      <Card>
        <CardHeader className="items-center gap-2 text-center">
          <span className="mx-auto mb-1 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <CardDescription>You&apos;re invited to join</CardDescription>
          <CardTitle className="text-lg">{invitation.workspaceName}</CardTitle>
          <div className="mx-auto flex flex-wrap items-center justify-center gap-2 pt-1">
            <Badge variant="secondary" className="capitalize">
              {invitation.role}
            </Badge>
            <span className="text-xs text-muted-foreground">
              Sent to {maskEmail(invitation.email)}
            </span>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <p className="text-center text-sm text-muted-foreground">{ROLE_COPY[invitation.role]}</p>
          {body}
        </CardContent>
      </Card>
    </InviteFrame>
  );
}
