import Link from "next/link";
import { Building2, FileText, MessageSquareText, Plus, UserPlus, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { signOut } from "@/app/login/actions";
import { DocumentUpload } from "@/components/document-upload";
import { ChatPanel } from "@/components/chat-panel";
import { BillingPanel } from "@/components/billing-panel";
import { env, hasSupabaseConfig } from "@/lib/env";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  getCurrentUser
} from "@/lib/supabase/server";
import {
  acceptInvitation,
  createOrganization,
  createProperty,
  inviteMember,
  retryDocumentIngestion,
  updateMemberRole
} from "./actions";

type DashboardPageProps = {
  searchParams: Promise<{
    property?: string;
    conversation?: string;
    message?: string;
  }>;
};

type MembershipRecord = {
  role: "owner" | "admin" | "member";
  organizations: {
    id: string;
    name: string;
    slug: string;
  } | null;
};

type RawMembershipRecord = {
  role: "owner" | "admin" | "member";
  organizations:
    | {
        id: string;
        name: string;
        slug: string;
      }
    | {
        id: string;
        name: string;
        slug: string;
      }[]
    | null;
};

type PropertyRecord = {
  id: string;
  org_id: string;
  name: string;
  location: string | null;
  status: string;
};

type DocumentRecord = {
  id: string;
  name: string;
  status: string;
  chunk_count: number | null;
  error_message: string | null;
  created_at: string;
  latestJob: IngestionJobRecord | null;
};

type IngestionJobRecord = {
  id: string;
  documentId: string;
  status: string;
  attempts: number;
  errorMessage: string | null;
  updatedAt: string;
};

type ConversationRecord = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

type ChatMessageRecord = {
  role: "user" | "assistant";
  content: string;
  citations?: {
    documentId: string;
    documentName: string;
    pageStart: number | null;
    pageEnd: number | null;
    chunkIndex: number;
  }[];
};

type TeamMemberRecord = {
  userId: string;
  email: string;
  displayName: string | null;
  role: "owner" | "admin" | "member";
  createdAt: string;
};

type PendingInvitationRecord = {
  id: string;
  email: string;
  role: "admin" | "member";
  expiresAt: string;
  createdAt: string;
};

type ReceivedInvitationRecord = {
  id: string;
  role: "admin" | "member";
  expiresAt: string;
  organization: {
    id: string;
    name: string;
    slug: string;
  } | null;
};

type RawInvitationRecord = {
  id: string;
  role: "admin" | "member";
  expires_at: string;
  organizations:
    | {
        id: string;
        name: string;
        slug: string;
      }
    | {
        id: string;
        name: string;
        slug: string;
      }[]
    | null;
};

type BillingRecord = {
  status: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: string | null;
};

async function loadDashboardData(selectedPropertyId?: string, selectedConversationId?: string) {
  if (!hasSupabaseConfig()) {
    return {
      user: null,
      memberships: [] as MembershipRecord[],
      properties: [] as PropertyRecord[],
      documents: [] as DocumentRecord[],
      selectedProperty: null as PropertyRecord | null,
      conversations: [] as ConversationRecord[],
      selectedConversation: null as ConversationRecord | null,
      chatMessages: [] as ChatMessageRecord[],
      activeOrgId: null as string | null,
      activeOrgName: null as string | null,
      activeRole: null as "owner" | "admin" | "member" | null,
      teamMembers: [] as TeamMemberRecord[],
      pendingInvitations: [] as PendingInvitationRecord[],
      receivedInvitations: [] as ReceivedInvitationRecord[],
      billing: null as BillingRecord | null
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      memberships: [],
      properties: [],
      documents: [],
      selectedProperty: null,
      conversations: [],
      selectedConversation: null,
      chatMessages: [],
      activeOrgId: null,
      activeOrgName: null,
      activeRole: null,
      teamMembers: [],
      pendingInvitations: [],
      receivedInvitations: [],
      billing: null
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: memberships } = await supabase
    .from("memberships")
    .select("role, organizations(id, name, slug)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  const normalizedMemberships = ((memberships ?? []) as unknown as RawMembershipRecord[]).map(
    (membership) => ({
      role: membership.role,
      organizations: Array.isArray(membership.organizations)
        ? (membership.organizations[0] ?? null)
        : membership.organizations
    })
  );

  const orgIds = normalizedMemberships.flatMap((membership) =>
    membership.organizations?.id ? [membership.organizations.id] : []
  );

  const { data: properties } = orgIds.length
    ? await supabase
        .from("properties")
        .select("id, org_id, name, location, status")
        .in("org_id", orgIds)
        .order("created_at", { ascending: true })
    : { data: [] };

  const selectedProperty =
    properties?.find((property) => property.id === selectedPropertyId) ??
    properties?.[0] ??
    null;

  const { data: documentRows } = selectedProperty
    ? await supabase
        .from("documents")
        .select("id, name, status, chunk_count, error_message, created_at")
        .eq("property_id", selectedProperty.id)
        .order("created_at", { ascending: false })
    : { data: [] };

  const documentIds = (documentRows ?? []).map((document) => document.id);
  const { data: ingestionJobs } = selectedProperty && documentIds.length
    ? await supabase
        .from("document_ingestion_jobs")
        .select("id, document_id, status, attempts, error_message, updated_at")
        .eq("property_id", selectedProperty.id)
        .in("document_id", documentIds)
        .order("updated_at", { ascending: false })
    : { data: [] };
  const latestJobsByDocumentId = new Map<string, IngestionJobRecord>();

  for (const job of ingestionJobs ?? []) {
    if (!latestJobsByDocumentId.has(job.document_id)) {
      latestJobsByDocumentId.set(job.document_id, {
        id: job.id,
        documentId: job.document_id,
        status: job.status,
        attempts: job.attempts,
        errorMessage: job.error_message,
        updatedAt: job.updated_at
      });
    }
  }

  const documents = (documentRows ?? []).map((document) => ({
    id: document.id,
    name: document.name,
    status: document.status,
    chunk_count: document.chunk_count,
    error_message: document.error_message,
    created_at: document.created_at,
    latestJob: latestJobsByDocumentId.get(document.id) ?? null
  }));

  const { data: conversations } = selectedProperty
    ? await supabase
        .from("conversations")
        .select("id, title, created_at, updated_at")
        .eq("property_id", selectedProperty.id)
        .order("updated_at", { ascending: false })
        .limit(20)
    : { data: [] };

  const selectedConversation =
    conversations?.find((conversation) => conversation.id === selectedConversationId) ?? null;

  const { data: messages } = selectedConversation
    ? await supabase
        .from("messages")
        .select("role, content, citations, created_at")
        .eq("conversation_id", selectedConversation.id)
        .order("created_at", { ascending: true })
    : { data: [] };

  const activeOrgId = selectedProperty?.org_id ?? orgIds[0] ?? null;
  const activeMembership =
    normalizedMemberships.find((membership) => membership.organizations?.id === activeOrgId) ??
    null;
  const activeOrgName = activeMembership?.organizations?.name ?? null;
  const activeRole = activeMembership?.role ?? null;
  const canManageActiveOrg = activeRole === "owner" || activeRole === "admin";

  let teamMembers: TeamMemberRecord[] = [];
  let pendingInvitations: PendingInvitationRecord[] = [];
  let receivedInvitations: ReceivedInvitationRecord[] = [];
  let billing: BillingRecord | null = null;

  if (activeOrgId && activeMembership) {
    const admin = createSupabaseAdminClient();
    const { data: orgMemberships } = await admin
      .from("memberships")
      .select("user_id, role, created_at")
      .eq("org_id", activeOrgId)
      .order("created_at", { ascending: true });

    const memberIds = (orgMemberships ?? []).map((membership) => membership.user_id);
    const { data: profiles } = memberIds.length
      ? await admin
          .from("profiles")
          .select("id, email, display_name")
          .in("id", memberIds)
      : { data: [] };
    const profilesById = new Map(
      (profiles ?? []).map((profile) => [
        profile.id,
        { email: profile.email, displayName: profile.display_name as string | null }
      ])
    );

    teamMembers = (orgMemberships ?? []).map((membership) => {
      const profile = profilesById.get(membership.user_id);
      return {
        userId: membership.user_id,
        email: profile?.email ?? "Profile pending",
        displayName: profile?.displayName ?? null,
        role: membership.role as "owner" | "admin" | "member",
        createdAt: membership.created_at
      };
    });

    if (canManageActiveOrg) {
      const { data: invitations } = await admin
        .from("membership_invitations")
        .select("id, email, role, expires_at, created_at")
        .eq("org_id", activeOrgId)
        .is("accepted_at", null)
        .is("revoked_at", null)
        .order("created_at", { ascending: false });

      pendingInvitations = (invitations ?? []).map((invitation) => ({
        id: invitation.id,
        email: invitation.email,
        role: invitation.role as "admin" | "member",
        expiresAt: invitation.expires_at,
        createdAt: invitation.created_at
      }));

      const { data: billingRow } = await admin
        .from("billing_customers")
        .select("status, stripe_customer_id, stripe_subscription_id, current_period_end")
        .eq("org_id", activeOrgId)
        .maybeSingle();

      billing = billingRow
        ? {
            status: billingRow.status,
            stripeCustomerId: billingRow.stripe_customer_id,
            stripeSubscriptionId: billingRow.stripe_subscription_id,
            currentPeriodEnd: billingRow.current_period_end
          }
        : null;
    }
  }

  if (user.email) {
    const admin = createSupabaseAdminClient();
    const { data: invitations } = await admin
      .from("membership_invitations")
      .select("id, role, expires_at, organizations(id, name, slug)")
      .eq("email", user.email.toLowerCase())
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

    receivedInvitations = ((invitations ?? []) as unknown as RawInvitationRecord[]).map(
      (invitation) => ({
        id: invitation.id,
        role: invitation.role,
        expiresAt: invitation.expires_at,
        organization: Array.isArray(invitation.organizations)
          ? (invitation.organizations[0] ?? null)
          : invitation.organizations
      })
    );
  }

  return {
    user,
    memberships: normalizedMemberships as MembershipRecord[],
    properties: (properties ?? []) as PropertyRecord[],
    documents: documents as DocumentRecord[],
    selectedProperty: selectedProperty as PropertyRecord | null,
    conversations: (conversations ?? []) as ConversationRecord[],
    selectedConversation: selectedConversation as ConversationRecord | null,
    chatMessages: ((messages ?? []) as { role: string; content: string; citations: unknown }[])
      .filter((message) => message.role === "user" || message.role === "assistant")
      .map((message) => ({
        role: message.role as "user" | "assistant",
        content: message.content,
        citations: Array.isArray(message.citations)
          ? (message.citations as ChatMessageRecord["citations"])
          : undefined
      })),
    activeOrgId,
    activeOrgName,
    activeRole: activeRole as "owner" | "admin" | "member" | null,
    teamMembers,
    pendingInvitations,
    receivedInvitations,
    billing
  };
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const {
    user,
    memberships,
    properties,
    documents,
    selectedProperty,
    conversations,
    selectedConversation,
    chatMessages,
    activeOrgId,
    activeOrgName,
    activeRole,
    teamMembers,
    pendingInvitations,
    receivedInvitations,
    billing
  } = await loadDashboardData(params.property, params.conversation);
  const canManageActiveOrg = activeRole === "owner" || activeRole === "admin";

  return (
    <main className="dashboard-shell">
      <div className="container">
        <nav className="top-nav" aria-label="Dashboard navigation">
          <Logo href="/dashboard" />
          <div className="nav-links">
            <Link href="/">Marketing site</Link>
            <form action={signOut}>
              <button className="button ghost" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </nav>

        {!hasSupabaseConfig() ? (
          <div className="notice warning">
            Supabase is not configured. Copy `.env.example` to `.env.local`, add
            project keys, and run the migration before using the dashboard.
          </div>
        ) : null}

        {params.message ? <div className="notice">{params.message}</div> : null}

        <div className="dashboard-grid">
          <aside className="dashboard-sidebar">
            <div className="panel-header">
              <div>
                <strong>{user?.email ?? "Local setup"}</strong>
                <div className="muted">Workspace</div>
              </div>
            </div>

            {properties.length ? (
              properties.map((property) => (
                <Link
                  className={`sidebar-item ${property.id === selectedProperty?.id ? "active" : ""}`}
                  href={`/dashboard?property=${property.id}`}
                  key={property.id}
                >
                  {property.name}
                </Link>
              ))
            ) : (
              <div className="muted">No properties yet.</div>
            )}
          </aside>

          <section className="dashboard-content">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h1>Dashboard</h1>
                  <p className="muted">
                    Manage HOA workspaces, properties, documents, and cited AI
                    conversations.
                  </p>
                </div>
              </div>

              <div className="metric-grid">
                <div className="metric">
                  <Building2 size={20} aria-hidden="true" />
                  <span className="muted">Properties</span>
                  <strong>{properties.length}</strong>
                </div>
                <div className="metric">
                  <FileText size={20} aria-hidden="true" />
                  <span className="muted">Documents</span>
                  <strong>{documents.length}</strong>
                </div>
                <div className="metric">
                  <MessageSquareText size={20} aria-hidden="true" />
                  <span className="muted">Workspace role</span>
                  <strong>{activeRole ?? "none"}</strong>
                </div>
              </div>
            </div>

            {receivedInvitations.length ? (
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Workspace invitations</h2>
                    <p className="muted">
                      Accept an invitation to join an HOA Bud workspace.
                    </p>
                  </div>
                </div>
                <div className="invite-list">
                  {receivedInvitations.map((invitation) => (
                    <form className="invite-row" action={acceptInvitation} key={invitation.id}>
                      <input name="invitationId" type="hidden" value={invitation.id} />
                      <div>
                        <strong>{invitation.organization?.name ?? "HOA workspace"}</strong>
                        <div className="muted">
                          {invitation.role} access, expires{" "}
                          {new Date(invitation.expiresAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button className="button" type="submit">
                        Accept
                      </button>
                    </form>
                  ))}
                </div>
              </div>
            ) : null}

            {!memberships.length ? (
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Create your organization</h2>
                    <p className="muted">
                      This creates the first secure workspace and makes you the
                      owner.
                    </p>
                  </div>
                </div>
                <form className="form-stack" action={createOrganization}>
                  <div className="field">
                    <label htmlFor="org-name">Organization name</label>
                    <input
                      id="org-name"
                      name="name"
                      placeholder="Magnolia Creek HOA Management"
                      required
                    />
                  </div>
                  <button className="button" type="submit">
                    <Plus size={18} aria-hidden="true" />
                    Create organization
                  </button>
                </form>
              </div>
            ) : null}

            {activeOrgId && activeOrgName ? (
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Team access</h2>
                    <p className="muted">
                      Manage roles for {activeOrgName}. Owners can change
                      member roles; owners and admins can prepare invitations.
                    </p>
                  </div>
                  <Users size={22} aria-hidden="true" />
                </div>

                <table className="table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teamMembers.map((member) => (
                      <tr key={member.userId}>
                        <td>
                          {member.displayName ? (
                            <>
                              <strong>{member.displayName}</strong>
                              <div className="muted">{member.email}</div>
                            </>
                          ) : (
                            member.email
                          )}
                        </td>
                        <td>
                          <span className={`role-badge ${member.role}`}>{member.role}</span>
                        </td>
                        <td>{new Date(member.createdAt).toLocaleDateString()}</td>
                        <td>
                          {activeRole === "owner" && member.role !== "owner" ? (
                            <form className="inline-form" action={updateMemberRole}>
                              <input name="orgId" type="hidden" value={activeOrgId} />
                              <input name="userId" type="hidden" value={member.userId} />
                              <select name="role" defaultValue={member.role}>
                                <option value="admin">admin</option>
                                <option value="member">member</option>
                              </select>
                              <button className="button secondary" type="submit">
                                Save
                              </button>
                            </form>
                          ) : (
                            <span className="muted">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {canManageActiveOrg ? (
                  <div className="team-invite">
                    <form className="inline-form invite-form" action={inviteMember}>
                      <input name="orgId" type="hidden" value={activeOrgId} />
                      <div className="field">
                        <label htmlFor="invite-email">Invite email</label>
                        <input
                          id="invite-email"
                          name="email"
                          placeholder="manager@example.com"
                          type="email"
                          required
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="invite-role">Role</label>
                        <select id="invite-role" name="role" defaultValue="member">
                          <option value="member">member</option>
                          <option value="admin">admin</option>
                        </select>
                      </div>
                      <button className="button" type="submit">
                        <UserPlus size={18} aria-hidden="true" />
                        Invite
                      </button>
                    </form>

                    {pendingInvitations.length ? (
                      <div className="pending-invites">
                        <strong>Pending invitations</strong>
                        {pendingInvitations.map((invitation) => (
                          <div className="pending-invite" key={invitation.id}>
                            <span>{invitation.email}</span>
                            <span className="role-badge">{invitation.role}</span>
                            <span className="muted">
                              Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {activeOrgId && activeOrgName && canManageActiveOrg ? (
              <div className="panel">
                <BillingPanel
                  currentPeriodEnd={billing?.currentPeriodEnd ?? null}
                  hasStripeCustomer={Boolean(billing?.stripeCustomerId)}
                  isConfigured={Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_ID_STARTER)}
                  orgId={activeOrgId}
                  orgName={activeOrgName}
                  status={billing?.status ?? null}
                />
              </div>
            ) : null}

            {activeOrgId && canManageActiveOrg ? (
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Add property</h2>
                    <p className="muted">
                      Properties scope documents, conversations, and future
                      resident workflows.
                    </p>
                  </div>
                </div>
                <form className="form-stack" action={createProperty}>
                  <input name="orgId" type="hidden" value={activeOrgId} />
                  <div className="field">
                    <label htmlFor="property-name">Property name</label>
                    <input id="property-name" name="name" placeholder="Magnolia Creek HOA" required />
                  </div>
                  <div className="field">
                    <label htmlFor="property-location">Location</label>
                    <input id="property-location" name="location" placeholder="Austin, TX" />
                  </div>
                  <div className="field">
                    <label htmlFor="property-contact">Contact email</label>
                    <input id="property-contact" name="contactEmail" type="email" />
                  </div>
                  <button className="button" type="submit">
                    Save property
                  </button>
                </form>
              </div>
            ) : null}

            {selectedProperty ? (
              <>
                <div className="panel">
                  <div className="panel-header">
                    <div>
                      <h2>{selectedProperty.name}</h2>
                      <p className="muted">
                        Upload bylaws or policies to create a searchable,
                        citation-ready index.
                      </p>
                    </div>
                  </div>
                  <DocumentUpload propertyId={selectedProperty.id} />

                  <table className="table">
                    <thead>
                      <tr>
                        <th>Document</th>
                        <th>Status</th>
                        <th>Job</th>
                        <th>Chunks</th>
                        <th>Issue</th>
                        <th>Uploaded</th>
                        {canManageActiveOrg ? <th>Action</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {documents.map((document) => (
                        <tr key={document.id}>
                          <td>{document.name}</td>
                          <td>
                            <span className={`status-pill ${document.status}`}>
                              {document.status}
                            </span>
                          </td>
                          <td>
                            {document.latestJob ? (
                              <>
                                <span className={`status-pill ${document.latestJob.status}`}>
                                  {document.latestJob.status}
                                </span>
                                <div className="muted">
                                  Attempt {document.latestJob.attempts}
                                </div>
                              </>
                            ) : (
                              <span className="muted">-</span>
                            )}
                          </td>
                          <td>{document.chunk_count ?? 0}</td>
                          <td>
                            {document.error_message || document.latestJob?.errorMessage ? (
                              <span className="error-text">
                                {document.error_message ?? document.latestJob?.errorMessage}
                              </span>
                            ) : (
                              <span className="muted">-</span>
                            )}
                          </td>
                          <td>{new Date(document.created_at).toLocaleDateString()}</td>
                          {canManageActiveOrg ? (
                            <td>
                              {document.status === "error" ||
                              document.latestJob?.status === "failed" ? (
                                <form action={retryDocumentIngestion}>
                                  <input name="documentId" type="hidden" value={document.id} />
                                  <button className="button secondary" type="submit">
                                    Retry
                                  </button>
                                </form>
                              ) : (
                                <span className="muted">-</span>
                              )}
                            </td>
                          ) : null}
                        </tr>
                      ))}
                      {!documents.length ? (
                        <tr>
                          <td className="muted" colSpan={canManageActiveOrg ? 7 : 6}>
                            No documents indexed yet.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <div>
                      <h2>Ask the assistant</h2>
                      <p className="muted">
                        Answers are generated from indexed document chunks and
                        returned with citations.
                      </p>
                    </div>
                    <Link className="button secondary" href={`/dashboard?property=${selectedProperty.id}`}>
                      New chat
                    </Link>
                  </div>
                  {conversations.length ? (
                    <div className="conversation-list" aria-label="Conversation history">
                      {conversations.map((conversation) => (
                        <Link
                          className={`conversation-link ${
                            conversation.id === selectedConversation?.id ? "active" : ""
                          }`}
                          href={`/dashboard?property=${selectedProperty.id}&conversation=${conversation.id}`}
                          key={conversation.id}
                        >
                          <span>{conversation.title}</span>
                          <time dateTime={conversation.updated_at}>
                            {new Date(conversation.updated_at).toLocaleDateString()}
                          </time>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  <ChatPanel
                    conversationId={selectedConversation?.id}
                    initialMessages={chatMessages}
                    key={selectedConversation?.id ?? selectedProperty.id}
                    propertyId={selectedProperty.id}
                  />
                </div>
              </>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  );
}
