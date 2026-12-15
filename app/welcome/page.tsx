import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { OnboardingShell } from "@/components/auth/onboarding-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { Bud } from "@/components/bud";
import {
  CommunityForm,
  InvitationList,
  SampleWorkspaceCard,
  WorkspaceForm,
  type PendingInvitation
} from "@/components/auth/welcome-forms";
import { getAuthedContext, isManagerRole, type OrgRole } from "@/lib/auth/access";
import { getUserAvatarUrl, getUserDisplayName } from "@/lib/auth/user-display";
import { WORKSPACE_COOKIE } from "@/lib/app/context";
import { ensureUserProfile } from "@/lib/profiles";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Welcome · HOA Bud" };

type WelcomePageProps = {
  searchParams: Promise<{ step?: string }>;
};

/** PostgREST returns embedded to-one relations as an object or a one-item array. */
function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

/** Pending, unexpired invitations addressed to the user's (confirmed) email. */
async function loadInvitations(email: string): Promise<PendingInvitation[]> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("membership_invitations")
    .select("id, role, invited_by, organizations(name)")
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const inviterIds = [...new Set(rows.map((row) => row.invited_by).filter((id): id is string => Boolean(id)))];
  const { data: inviters } = inviterIds.length
    ? await admin.from("profiles").select("id, email").in("id", inviterIds)
    : { data: [] };
  const inviterEmail = new Map((inviters ?? []).map((profile) => [profile.id, profile.email]));

  return rows.map((row) => ({
    id: row.id,
    workspaceName: one(row.organizations)?.name ?? "A workspace",
    role: row.role === "admin" ? "admin" : "member",
    inviterEmail: row.invited_by ? (inviterEmail.get(row.invited_by) ?? null) : null
  }));
}

export default async function WelcomePage({ searchParams }: WelcomePageProps) {
  const context = await getAuthedContext();
  if (!context) redirect("/login?next=/welcome");
  const { supabase, user } = context;
  await ensureUserProfile(user);
  const params = await searchParams;

  const displayName = getUserDisplayName(user);
  const avatarUrl = getUserAvatarUrl(user);

  const { data: membershipRows } = await supabase
    .from("memberships")
    .select("org_id, role, organizations(name)")
    .eq("user_id", user.id);
  const memberships = membershipRows ?? [];

  if (memberships.length) {
    // Step 2 runs right after the workspace is created: the user now has a
    // workspace but it has no community yet. Anyone else goes to the app.
    if (params.step === "community") {
      const activeId = (await cookies()).get(WORKSPACE_COOKIE)?.value;
      const managed = memberships.find(
        (row) => row.org_id === activeId && isManagerRole(row.role as OrgRole)
      );
      if (managed) {
        const { count } = await supabase
          .from("properties")
          .select("id", { count: "exact", head: true })
          .eq("org_id", managed.org_id)
          .eq("status", "active");
        if (!count) {
          const workspaceName = one(managed.organizations)?.name ?? "your workspace";
          return (
            <OnboardingShell
              email={user.email ?? ""}
              displayName={displayName}
              avatarUrl={avatarUrl}
              step={1}
            >
              <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[104px_minmax(0,1fr)] sm:gap-5">
                <Bud mood="idle" className="w-full" />
                <div>
                  <h1 className="text-balance text-[clamp(1.85rem,4.6vw,2.75rem)] leading-none font-black tracking-[-0.035em]">
                    Now, your first community.
                  </h1>
                  <p className="mt-2.5 text-[17px] text-muted-foreground">
                    Communities in <b className="font-extrabold text-foreground">{workspaceName}</b> each keep their own
                    documents and chats.
                  </p>
                </div>
              </div>
              <CommunityForm orgId={managed.org_id} workspaceName={workspaceName} />
            </OnboardingShell>
          );
        }
      }
    }
    redirect("/chat");
  }

  const confirmed = Boolean(user.email_confirmed_at);
  const invitations = confirmed && user.email ? await loadInvitations(user.email.toLowerCase()) : [];
  const firstName = displayName ? displayName.split(/\s+/)[0] : "";

  return (
    <OnboardingShell
      email={user.email ?? ""}
      displayName={displayName}
      avatarUrl={avatarUrl}
      step={0}
    >
      <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[104px_minmax(0,1fr)] sm:gap-5">
        <Bud mood="wave" className="w-full" />
        <div>
          <h1 className="text-balance text-[clamp(1.85rem,4.6vw,2.75rem)] leading-none font-black tracking-[-0.035em]">
            {firstName ? `Welcome to HOA Bud, ${firstName}.` : "Welcome to HOA Bud."}
          </h1>
          <p className="mt-2.5 text-[17px] text-muted-foreground">
            {invitations.length
              ? "Join a workspace you were invited to, explore a sample community, or set up your own."
              : "Explore a ready-to-use sample community in one click, or set up your own workspace."}
          </p>
        </div>
      </div>
      {!confirmed ? (
        <FormAlert variant="info">
          Confirm your email address to see invitations from your team. Check your inbox for the link.
        </FormAlert>
      ) : null}
      {invitations.length ? <InvitationList invitations={invitations} /> : null}
      <SampleWorkspaceCard />
      <WorkspaceForm hasInvitations={invitations.length > 0} />
    </OnboardingShell>
  );
}
