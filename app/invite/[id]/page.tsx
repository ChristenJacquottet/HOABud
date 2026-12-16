import type { Metadata } from "next";
import Link from "next/link";
import { signOutToInvitation } from "@/app/invite/actions";
import { AuthBrand } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { AcceptInvitationButton } from "@/components/auth/welcome-forms";
import { Bud } from "@/components/bud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="flex min-h-svh flex-col bg-secondary text-foreground">
      <header className="flex min-h-[64px] shrink-0 items-center border-b-[4px] border-border bg-background px-4 sm:min-h-[72px] sm:px-6">
        <AuthBrand height={40} />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:py-16">
        <div className="w-full max-w-[560px]">{children}</div>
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
        <Card className="p-0 shadow-[6px_6px_0_var(--bb-shadow-color)]">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-9 text-center sm:px-8">
            <div className="w-32">
              <Bud mood="notfound" sticker className="w-full" />
            </div>
            <h1 className="text-balance text-[clamp(1.85rem,4.6vw,2.6rem)] leading-none font-black tracking-[-0.035em]">
              This invitation isn&apos;t available
            </h1>
            <p className="max-w-[44ch] text-[16px] text-muted-foreground">
              It may have expired, been revoked, or already been accepted. Ask the person who invited you to send a new
              one.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Button asChild variant="outline">
                <Link href={context ? "/dashboard" : "/login"}>{context ? "Go to HOA Bud" : "Sign in"}</Link>
              </Button>
            </div>
          </CardContent>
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
      <div className="flex w-full flex-col items-center gap-3">
        <div className="flex w-full flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="flex-1 sm:flex-none">
            <Link href={`/signup?next=${encodeURIComponent(invitePath)}`}>Create an account</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="flex-1 sm:flex-none">
            <Link href={`/login?next=${encodeURIComponent(invitePath)}`}>I already have an account</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">Use the email address this invitation was sent to.</p>
      </div>
    );
  } else if (!emailMatches) {
    body = (
      <div className="flex w-full flex-col gap-3 text-left">
        <FormAlert variant="info">
          You&apos;re signed in as <span className="font-extrabold">{context.user.email}</span>, but this invitation was
          sent to a different address. Sign in with the invited email to accept it.
        </FormAlert>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <form action={signOutToInvitation.bind(null, invitation.id)}>
            <Button type="submit" size="lg">
              Sign out and switch account
            </Button>
          </form>
          <Button asChild variant="outline" size="lg">
            <Link href="/dashboard">Continue as {context.user.email}</Link>
          </Button>
        </div>
      </div>
    );
  } else if (alreadyMember) {
    body = (
      <div className="flex w-full flex-col items-center gap-3">
        <FormAlert variant="success" className="w-full text-left">
          You&apos;re already a member of this workspace.
        </FormAlert>
        <Button asChild size="lg">
          <Link href="/dashboard">Open HOA Bud</Link>
        </Button>
      </div>
    );
  } else if (!context.user.email_confirmed_at) {
    body = (
      <FormAlert variant="info" className="w-full text-left">
        Confirm your email address first. Open the confirmation link we sent you, then come back to this page.
      </FormAlert>
    );
  } else {
    body = (
      <div className="flex flex-wrap justify-center gap-3">
        <AcceptInvitationButton invitationId={invitation.id} size="lg" label="Accept invitation" />
        <Button asChild variant="outline" size="lg">
          <Link href="/dashboard">Not now</Link>
        </Button>
      </div>
    );
  }

  return (
    <InviteFrame>
      <Card className="p-0 shadow-[6px_6px_0_var(--bb-shadow-color)]">
        <CardContent className="flex flex-col items-center gap-3.5 px-6 py-9 text-center sm:px-8">
          <div className="mb-1 w-32">
            <Bud mood="wave" sticker className="w-full" />
          </div>
          <p className="text-[13px] font-extrabold tracking-[0.06em] uppercase">You&apos;re invited to join</p>
          <h1 className="text-balance text-[clamp(1.85rem,4.6vw,2.6rem)] leading-none font-black tracking-[-0.035em]">
            {invitation.workspaceName}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
            <Badge className="capitalize">
              <span className="size-1.5 rounded-full bg-[#152232]" aria-hidden="true" />
              {invitation.role}
            </Badge>
            <span>Sent to {maskEmail(invitation.email)}</span>
          </div>
          <p className="max-w-[44ch] text-[16px]">{ROLE_COPY[invitation.role]}</p>
          <div className="mt-2 w-full">{body}</div>
        </CardContent>
      </Card>
    </InviteFrame>
  );
}
