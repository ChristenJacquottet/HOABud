import "server-only";
import type { OrgRole } from "@/lib/auth/access";
import { getEntitlements } from "@/lib/billing/entitlements";
import { isBillingInterval, PAID_PLAN_IDS, type BillingInterval, type PaidPlanId } from "@/lib/billing/plans";
import { env, hasStripeConfig, stripePriceCatalog } from "@/lib/env";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  SettingsBilling,
  SettingsCommunity,
  SettingsInvitation,
  SettingsMember
} from "@/components/settings/types";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function formatDate(value: string | null | undefined) {
  return value ? dateFormat.format(new Date(value)) : null;
}

/**
 * Loads the settings area for a workspace. Only call this after confirming the
 * viewer is an owner or admin: team, invitation and billing reads use the
 * service-role client.
 */
export async function loadSettingsData(orgId: string) {
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const [propertiesResult, team, invitationsResult, billingResult, entitlements] = await Promise.all([
    // Communities are readable by members under RLS: use the user-scoped client.
    supabase
      .from("properties")
      .select("id, name, location, contact_email, status, created_at")
      .eq("org_id", orgId)
      .order("created_at", { ascending: true }),
    loadTeam(admin, orgId),
    admin
      .from("membership_invitations")
      .select("id, email, role, expires_at, created_at")
      .eq("org_id", orgId)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
    admin
      .from("billing_customers")
      .select("status, stripe_customer_id, current_period_end, billing_interval")
      .eq("org_id", orgId)
      .maybeSingle(),
    getEntitlements(admin, orgId)
  ]);

  const properties = propertiesResult.data ?? [];
  const documentCounts = await Promise.all(
    properties.map(async (property) => {
      const { count } = await supabase
        .from("documents")
        .select("id", { count: "exact", head: true })
        .eq("property_id", property.id)
        .neq("status", "uploading");
      return count ?? 0;
    })
  );

  const communities: SettingsCommunity[] = properties.map((property, index) => ({
    id: property.id,
    name: property.name,
    location: property.location,
    contactEmail: property.contact_email,
    archived: property.status === "archived",
    documentCount: documentCounts[index],
    createdAt: formatDate(property.created_at) ?? ""
  }));

  const now = Date.now();
  const invitations: SettingsInvitation[] = (invitationsResult.data ?? []).map((row) => ({
    id: row.id,
    email: row.email,
    role: row.role as "admin" | "member",
    expiresAt: formatDate(row.expires_at) ?? "",
    expired: new Date(row.expires_at).getTime() < now,
    inviteUrl: `${env.NEXT_PUBLIC_APP_URL}/invite/${row.id}`
  }));

  const billingRow = billingResult.data;
  const { access } = entitlements;
  const catalog = stripePriceCatalog();
  const checkoutAvailable = Object.fromEntries(
    PAID_PLAN_IDS.map((plan) => [plan, { month: Boolean(catalog[plan]?.month), year: Boolean(catalog[plan]?.year) }])
  ) as Record<PaidPlanId, Record<BillingInterval, boolean>>;

  const billing: SettingsBilling = {
    state: access.kind,
    planId: access.kind === "subscribed" ? access.plan : null,
    planName: entitlements.planName,
    interval: isBillingInterval(billingRow?.billing_interval) ? billingRow.billing_interval : null,
    status: entitlements.billingStatus,
    trialDaysLeft: access.kind === "trial" ? access.daysLeft : null,
    trialEndsAt: access.kind === "subscribed" ? null : formatDate(access.trialEndsAt.toISOString()),
    hasStripeCustomer: Boolean(billingRow?.stripe_customer_id),
    currentPeriodEnd: formatDate(billingRow?.current_period_end),
    stripeConfigured: hasStripeConfig(),
    checkoutAvailable,
    usage: entitlements.usage,
    limits: entitlements.limits
  };

  return { communities, members: team, invitations, billing };
}

async function loadTeam(admin: ReturnType<typeof createSupabaseAdminClient>, orgId: string): Promise<SettingsMember[]> {
  const { data: rows } = await admin
    .from("memberships")
    .select("user_id, role, created_at")
    .eq("org_id", orgId)
    .order("created_at", { ascending: true });

  const memberIds = (rows ?? []).map((row) => row.user_id);
  const { data: profiles } = memberIds.length
    ? await admin.from("profiles").select("id, email, display_name").in("id", memberIds)
    : { data: [] };
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  return (rows ?? []).map((row) => ({
    userId: row.user_id,
    email: profileById.get(row.user_id)?.email ?? "Profile pending",
    displayName: profileById.get(row.user_id)?.display_name ?? null,
    role: row.role as OrgRole,
    joinedAt: formatDate(row.created_at) ?? ""
  }));
}
