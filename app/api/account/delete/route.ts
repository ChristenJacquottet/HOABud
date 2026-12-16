import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COMMUNITY_COOKIE, WORKSPACE_COOKIE } from "@/lib/app/context";
import { getAuthedContext } from "@/lib/auth/access";
import { isProvisionedBillingStatus } from "@/lib/billing/plans";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";
import { hasSupabaseAdminConfig } from "@/lib/env";
import { accountDeleteSchema, planAccountDeletion, type OrgMembershipSummary } from "@/lib/legal/data-deletion";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type RawMembership = {
  org_id: string;
  role: "owner" | "admin" | "member";
  organizations: { id: string; name: string } | { id: string; name: string }[] | null;
};

function orgNameFrom(orgs: RawMembership["organizations"]) {
  const org = Array.isArray(orgs) ? orgs[0] : orgs;
  return org?.name ?? "your workspace";
}

/**
 * Self-service account deletion for signed-in users (including Facebook, Apple,
 * Microsoft, Google, and email/password accounts). Permanently removes the
 * user's auth record, OAuth links, profile, personal conversations, and any
 * workspace where they are the sole member (along with its stored PDFs).
 */
export async function POST(request: Request) {
  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json({ error: "Account deletion is not configured in this environment." }, { status: 503 });
  }

  const parsed = accountDeleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Type "DELETE" to confirm account deletion.' },
      { status: 400 }
    );
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const userId = context.user.id;

  const { data: rawMemberships, error: membershipsError } = await admin
    .from("memberships")
    .select("org_id, role, organizations(id, name)")
    .eq("user_id", userId);

  if (membershipsError) {
    console.error("[account/delete] failed to load memberships", membershipsError);
    return NextResponse.json({ error: "Could not verify workspace memberships. Please try again." }, { status: 500 });
  }

  const memberships = (rawMemberships ?? []) as unknown as RawMembership[];
  const orgIds = memberships.map((m) => m.org_id);

  const [{ data: allOrgMembers, error: orgMembersError }, { data: billingRows, error: billingError }] =
    orgIds.length > 0
      ? await Promise.all([
          admin.from("memberships").select("org_id, role").in("org_id", orgIds),
          admin.from("billing_customers").select("org_id, status").in("org_id", orgIds)
        ])
      : [{ data: [], error: null }, { data: [], error: null }];

  if (orgMembersError || billingError) {
    console.error("[account/delete] failed to load org details", orgMembersError ?? billingError);
    return NextResponse.json({ error: "Could not verify workspace status. Please try again." }, { status: 500 });
  }

  const billingByOrg = new Map((billingRows ?? []).map((row) => [row.org_id, row.status]));
  const summaries: OrgMembershipSummary[] = memberships.map((membership) => {
    const members = (allOrgMembers ?? []).filter((row) => row.org_id === membership.org_id);
    const ownerCount = members.filter((row) => row.role === "owner").length;
    return {
      orgId: membership.org_id,
      orgName: orgNameFrom(membership.organizations),
      role: membership.role,
      totalMembers: members.length,
      ownerCount,
      hasActiveSubscription: isProvisionedBillingStatus(billingByOrg.get(membership.org_id))
    };
  });

  const plan = planAccountDeletion(summaries);
  if (!plan.allowed) {
    return NextResponse.json({ error: plan.reason, blockingOrgs: plan.blockingOrgs }, { status: 409 });
  }

  // 1. Delete private storage PDFs and workspace records for any solo workspaces.
  for (const orgId of plan.soloOrgIdsToDelete) {
    const { data: docs, error: docsError } = await admin
      .from("documents")
      .select("storage_path")
      .eq("org_id", orgId);

    if (docsError) {
      console.error("[account/delete] failed to list org documents", docsError);
      return NextResponse.json({ error: "Could not remove workspace documents. Please try again." }, { status: 500 });
    }

    const paths = (docs ?? []).map((doc) => doc.storage_path).filter(Boolean);
    for (let i = 0; i < paths.length; i += 100) {
      const batch = paths.slice(i, i + 100);
      const { error: removeError } = await admin.storage.from(DOCUMENTS_BUCKET).remove(batch);
      if (removeError) {
        console.error("[account/delete] storage cleanup warning", removeError);
      }
    }

    const { error: orgDeleteError } = await admin.from("organizations").delete().eq("id", orgId);
    if (orgDeleteError) {
      console.error("[account/delete] failed to delete solo org", orgDeleteError);
      return NextResponse.json({ error: "Could not delete your solo workspace. Please try again." }, { status: 500 });
    }
  }

  // 2. Delete the user's personal conversations in any remaining shared workspaces.
  const { error: convError } = await admin.from("conversations").delete().eq("user_id", userId);
  if (convError) {
    console.error("[account/delete] failed to delete user conversations", convError);
    return NextResponse.json({ error: "Could not delete your conversations. Please try again." }, { status: 500 });
  }

  // 3. Delete the auth user (cascades profile, memberships, OAuth identities, and board items).
  const { error: deleteUserError } = await admin.auth.admin.deleteUser(userId);
  if (deleteUserError) {
    console.error("[account/delete] failed to delete auth user", deleteUserError);
    return NextResponse.json({ error: "Could not complete account deletion. Please try again." }, { status: 500 });
  }

  await context.supabase.auth.signOut().catch(() => null);
  const store = await cookies();
  store.delete(WORKSPACE_COOKIE);
  store.delete(COMMUNITY_COOKIE);

  return NextResponse.json({
    deleted: true,
    deletedOrganizations: plan.soloOrgIdsToDelete.length
  });
}
