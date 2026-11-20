import "server-only";
import type { UIMessage } from "ai";
import type { User } from "@supabase/supabase-js";
import { isManagerRole, type OrgRole } from "@/lib/auth/access";
import { getEntitlements, type Entitlements } from "@/lib/billing/entitlements";
import { rowsToUIMessages } from "@/lib/chat/messages";
import { hasSupabaseConfig } from "@/lib/env";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

type Organization = { id: string; name: string; slug: string };

export type Membership = { role: OrgRole; organization: Organization };

export type Property = { id: string; org_id: string; name: string; location: string | null; status: string };

export type IngestionJob = {
  status: string;
  attempts: number;
  maxAttempts: number;
  errorMessage: string | null;
  runAfter: string;
};

export type DocumentRow = {
  id: string;
  name: string;
  status: string;
  chunkCount: number;
  errorMessage: string | null;
  createdAt: string;
  sizeBytes: number;
  metadata: Record<string, unknown>;
  latestJob: IngestionJob | null;
};

export type Conversation = { id: string; title: string; updatedAt: string };

export type TeamMember = {
  userId: string;
  email: string;
  displayName: string | null;
  role: OrgRole;
  createdAt: string;
};

export type PendingInvitation = { id: string; email: string; role: "admin" | "member"; expiresAt: string };

export type ReceivedInvitation = {
  id: string;
  role: "admin" | "member";
  expiresAt: string;
  organizationName: string | null;
};

export type Billing = {
  status: string | null;
  stripeCustomerId: string | null;
  currentPeriodEnd: string | null;
};

export type DashboardData = {
  user: User | null;
  memberships: Membership[];
  properties: Property[];
  selectedProperty: Property | null;
  documents: DocumentRow[];
  conversations: Conversation[];
  selectedConversationId: string | null;
  chatMessages: UIMessage[];
  activeOrg: Organization | null;
  activeRole: OrgRole | null;
  teamMembers: TeamMember[];
  pendingInvitations: PendingInvitation[];
  receivedInvitations: ReceivedInvitation[];
  billing: Billing | null;
  entitlements: Entitlements | null;
};

const EMPTY: DashboardData = {
  user: null,
  memberships: [],
  properties: [],
  selectedProperty: null,
  documents: [],
  conversations: [],
  selectedConversationId: null,
  chatMessages: [],
  activeOrg: null,
  activeRole: null,
  teamMembers: [],
  pendingInvitations: [],
  receivedInvitations: [],
  billing: null,
  entitlements: null
};

/** PostgREST returns embedded to-one relations as an object or a one-item array. */
function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

export async function loadDashboardData(
  selectedPropertyId?: string,
  selectedConversationId?: string
): Promise<DashboardData> {
  if (!hasSupabaseConfig()) return EMPTY;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return EMPTY;

  const admin = createSupabaseAdminClient();

  const [{ data: membershipRows }, { data: invitationRows }] = await Promise.all([
    supabase
      .from("memberships")
      .select("role, organizations(id, name, slug)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    user.email
      ? admin
          .from("membership_invitations")
          .select("id, role, expires_at, organizations(name)")
          .eq("email", user.email.toLowerCase())
          .is("accepted_at", null)
          .is("revoked_at", null)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] })
  ]);

  const memberships: Membership[] = (membershipRows ?? []).flatMap((row) => {
    const organization = one(row.organizations);
    return organization ? [{ role: row.role as OrgRole, organization }] : [];
  });

  const receivedInvitations: ReceivedInvitation[] = (invitationRows ?? []).map((row) => ({
    id: row.id,
    role: row.role as "admin" | "member",
    expiresAt: row.expires_at,
    organizationName: one(row.organizations)?.name ?? null
  }));

  const orgIds = memberships.map((membership) => membership.organization.id);
  if (!orgIds.length) return { ...EMPTY, user, receivedInvitations };

  const { data: propertyRows } = await supabase
    .from("properties")
    .select("id, org_id, name, location, status")
    .in("org_id", orgIds)
    .order("created_at", { ascending: true });

  const properties = propertyRows ?? [];
  const selectedProperty =
    properties.find((property) => property.id === selectedPropertyId) ?? properties[0] ?? null;

  const activeOrgId = selectedProperty?.org_id ?? orgIds[0];
  const activeMembership = memberships.find((membership) => membership.organization.id === activeOrgId)!;
  const canManage = isManagerRole(activeMembership.role);

  const [documentsResult, jobsResult, conversationsResult, team, invitationsResult, billingResult, entitlements] =
    await Promise.all([
      selectedProperty
        ? supabase
            .from("documents")
            .select("id, name, status, chunk_count, error_message, created_at, size_bytes, metadata")
            .eq("property_id", selectedProperty.id)
            .neq("status", "uploading")
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      selectedProperty
        ? supabase
            .from("document_ingestion_jobs")
            .select("document_id, status, attempts, max_attempts, error_message, run_after, created_at")
            .eq("property_id", selectedProperty.id)
            .order("created_at", { ascending: false })
            .limit(200)
        : Promise.resolve({ data: [] }),
      selectedProperty
        ? supabase
            .from("conversations")
            .select("id, title, updated_at")
            .eq("property_id", selectedProperty.id)
            .eq("user_id", user.id)
            .order("updated_at", { ascending: false })
            .limit(20)
        : Promise.resolve({ data: [] }),
      loadTeam(admin, activeOrgId),
      canManage
        ? admin
            .from("membership_invitations")
            .select("id, email, role, expires_at")
            .eq("org_id", activeOrgId)
            .is("accepted_at", null)
            .is("revoked_at", null)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      canManage
        ? admin
            .from("billing_customers")
            .select("status, stripe_customer_id, current_period_end")
            .eq("org_id", activeOrgId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      getEntitlements(admin, activeOrgId)
    ]);

  const latestJobByDocument = new Map<string, IngestionJob>();
  for (const job of jobsResult.data ?? []) {
    if (latestJobByDocument.has(job.document_id)) continue;
    latestJobByDocument.set(job.document_id, {
      status: job.status,
      attempts: job.attempts,
      maxAttempts: job.max_attempts,
      errorMessage: job.error_message,
      runAfter: job.run_after
    });
  }

  const documents: DocumentRow[] = (documentsResult.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    status: row.status,
    chunkCount: row.chunk_count,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    sizeBytes: row.size_bytes,
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    latestJob: latestJobByDocument.get(row.id) ?? null
  }));

  const conversations: Conversation[] = (conversationsResult.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    updatedAt: row.updated_at
  }));

  const selectedConversation = conversations.find((c) => c.id === selectedConversationId) ?? null;
  const { data: messageRows } = selectedConversation
    ? await supabase
        .from("messages")
        .select("id, role, content, parts")
        .eq("conversation_id", selectedConversation.id)
        .order("created_at", { ascending: true })
    : { data: [] };

  const billingRow = billingResult.data;

  return {
    user,
    memberships,
    properties,
    selectedProperty,
    documents,
    conversations,
    selectedConversationId: selectedConversation?.id ?? null,
    chatMessages: rowsToUIMessages(messageRows ?? []),
    activeOrg: activeMembership.organization,
    activeRole: activeMembership.role,
    teamMembers: team,
    pendingInvitations: (invitationsResult.data ?? []).map((row) => ({
      id: row.id,
      email: row.email,
      role: row.role as "admin" | "member",
      expiresAt: row.expires_at
    })),
    receivedInvitations,
    billing: billingRow
      ? {
          status: billingRow.status,
          stripeCustomerId: billingRow.stripe_customer_id,
          currentPeriodEnd: billingRow.current_period_end
        }
      : null,
    entitlements
  };
}

async function loadTeam(admin: ReturnType<typeof createSupabaseAdminClient>, orgId: string): Promise<TeamMember[]> {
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
    createdAt: row.created_at
  }));
}
