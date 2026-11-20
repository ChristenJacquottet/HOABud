import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Building2, FileText, MessageSquareText, Plus } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { BillingPanel } from "@/components/billing-panel";
import { PendingQuestionCapture } from "@/components/chat/pending-question";
import { PropertyChat } from "@/components/chat/property-chat";
import { DocumentsPanel } from "@/components/dashboard/documents-panel";
import { TeamPanel } from "@/components/dashboard/team-panel";
import { Logo } from "@/components/logo";
import { isManagerRole } from "@/lib/auth/access";
import { loadDashboardData } from "@/lib/dashboard/data";
import { hasStripeConfig, hasSupabaseConfig } from "@/lib/env";
import { acceptInvitation, createOrganization, createProperty } from "./actions";

type DashboardPageProps = {
  searchParams: Promise<{
    property?: string;
    conversation?: string;
    message?: string;
    q?: string;
  }>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const data = await loadDashboardData(params.property, params.conversation);
  const {
    user,
    memberships,
    properties,
    selectedProperty,
    documents,
    conversations,
    selectedConversationId,
    chatMessages,
    activeOrg,
    activeRole,
    entitlements
  } = data;
  const canManage = isManagerRole(activeRole);
  const readyDocuments = documents.filter((document) => document.status === "ready").length;
  // New chats get their id up front so the URL can point at them after the first answer.
  const conversationId = selectedConversationId ?? randomUUID();

  return (
    <main className="dashboard-shell">
      <div className="container">
        <nav className="top-nav" aria-label="Dashboard navigation">
          <Logo href="/dashboard" />
          <div className="nav-links">
            <span className="muted">{user?.email}</span>
            <form action={signOut}>
              <button className="button ghost" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </nav>

        {!hasSupabaseConfig() ? (
          <div className="notice warning">
            Supabase is not configured. Copy `.env.example` to `.env.local`, add project keys, and run the
            migrations before using the dashboard.
          </div>
        ) : null}

        {params.message ? <div className="notice">{params.message}</div> : null}
        <PendingQuestionCapture question={params.q} />

        <div className="dashboard-grid">
          <aside className="dashboard-sidebar">
            <div className="panel-header">
              <div>
                <strong>{activeOrg?.name ?? "No workspace yet"}</strong>
                <div className="muted">{activeRole ? `${activeRole} access` : "Workspace"}</div>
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
              <div className="metric-grid">
                <div className="metric">
                  <Building2 size={20} aria-hidden="true" />
                  <span className="muted">Properties</span>
                  <strong>{properties.length}</strong>
                </div>
                <div className="metric">
                  <FileText size={20} aria-hidden="true" />
                  <span className="muted">Indexed documents</span>
                  <strong>
                    {readyDocuments}
                    {documents.length !== readyDocuments ? ` / ${documents.length}` : ""}
                  </strong>
                </div>
                <div className="metric">
                  <MessageSquareText size={20} aria-hidden="true" />
                  <span className="muted">Questions this month</span>
                  <strong>
                    {entitlements
                      ? `${entitlements.usage.questionsThisMonth} / ${entitlements.limits.monthlyQuestions}`
                      : "-"}
                  </strong>
                </div>
              </div>
            </div>

            {data.receivedInvitations.length ? (
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Workspace invitations</h2>
                    <p className="muted">Accept an invitation to join an HOA Bud workspace.</p>
                  </div>
                </div>
                <div className="invite-list">
                  {data.receivedInvitations.map((invitation) => (
                    <form className="invite-row" action={acceptInvitation} key={invitation.id}>
                      <input name="invitationId" type="hidden" value={invitation.id} />
                      <div>
                        <strong>{invitation.organizationName ?? "HOA workspace"}</strong>
                        <div className="muted">
                          {invitation.role} access, expires {new Date(invitation.expiresAt).toLocaleDateString()}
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

            {user && !memberships.length ? (
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Create your organization</h2>
                    <p className="muted">This creates your management company&apos;s workspace and makes you the owner.</p>
                  </div>
                </div>
                <form className="form-stack" action={createOrganization}>
                  <div className="field">
                    <label htmlFor="org-name">Organization name</label>
                    <input id="org-name" name="name" placeholder="Magnolia Creek HOA Management" required />
                  </div>
                  <button className="button" type="submit">
                    <Plus size={18} aria-hidden="true" />
                    Create organization
                  </button>
                </form>
              </div>
            ) : null}

            {selectedProperty ? (
              <>
                <div className="panel">
                  <div className="panel-header">
                    <div>
                      <h2>Ask the assistant</h2>
                      <p className="muted">Grounded in {selectedProperty.name}&apos;s indexed documents, with page citations.</p>
                    </div>
                    <Link className="button secondary" href={`/dashboard?property=${selectedProperty.id}`}>
                      New chat
                    </Link>
                  </div>
                  {conversations.length ? (
                    <div className="conversation-list" aria-label="Conversation history">
                      {conversations.map((conversation) => (
                        <Link
                          className={`conversation-link ${conversation.id === selectedConversationId ? "active" : ""}`}
                          href={`/dashboard?property=${selectedProperty.id}&conversation=${conversation.id}`}
                          key={conversation.id}
                        >
                          <span>{conversation.title}</span>
                          <time dateTime={conversation.updatedAt}>
                            {new Date(conversation.updatedAt).toLocaleDateString()}
                          </time>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  <PropertyChat
                    key={conversationId}
                    conversationId={conversationId}
                    initialMessages={chatMessages}
                    propertyId={selectedProperty.id}
                    propertyName={selectedProperty.name}
                  />
                </div>

                <DocumentsPanel canManage={canManage} documents={documents} property={selectedProperty} />
              </>
            ) : null}

            {activeOrg && canManage ? (
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Add property</h2>
                    <p className="muted">Each property (HOA or community) has its own documents and conversations.</p>
                  </div>
                </div>
                <form className="form-stack" action={createProperty}>
                  <input name="orgId" type="hidden" value={activeOrg.id} />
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

            {activeOrg && user ? (
              <TeamPanel
                activeRole={activeRole}
                currentUserId={user.id}
                members={data.teamMembers}
                orgId={activeOrg.id}
                orgName={activeOrg.name}
                pendingInvitations={data.pendingInvitations}
              />
            ) : null}

            {activeOrg && canManage ? (
              <div className="panel">
                <BillingPanel
                  currentPeriodEnd={data.billing?.currentPeriodEnd ?? null}
                  hasStripeCustomer={Boolean(data.billing?.stripeCustomerId)}
                  isConfigured={hasStripeConfig()}
                  orgId={activeOrg.id}
                  orgName={activeOrg.name}
                  status={data.billing?.status ?? null}
                  usage={
                    entitlements
                      ? {
                          plan: entitlements.plan,
                          documents: entitlements.usage.documents,
                          maxDocuments: entitlements.limits.maxDocuments,
                          questionsThisMonth: entitlements.usage.questionsThisMonth,
                          monthlyQuestions: entitlements.limits.monthlyQuestions
                        }
                      : null
                  }
                />
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  );
}
