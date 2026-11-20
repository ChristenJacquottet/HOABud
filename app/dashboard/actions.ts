"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { getAuthedContext, getOrgRole, type AuthedContext, type OrgRole } from "@/lib/auth/access";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";
import { enqueueIngestionJob, processIngestionJob } from "@/lib/ingestion/jobs";
import { ensureUserProfile } from "@/lib/profiles";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 48);
}

/** Redirects back to the dashboard with a flash message, keeping the selected property. */
function backToDashboard(message: string, propertyId?: string | null): never {
  const params = new URLSearchParams({ message });
  if (propertyId) params.set("property", propertyId);
  redirect(`/dashboard?${params.toString()}`);
}

async function requireContext(): Promise<AuthedContext> {
  const context = await getAuthedContext();
  if (!context) redirect("/login");
  await ensureUserProfile(context.user);
  return context;
}

async function requireOrgRole(orgId: string, allowed: OrgRole[], propertyId?: string) {
  const context = await requireContext();
  const role = await getOrgRole(context, orgId);
  if (!role || !allowed.includes(role)) {
    backToDashboard("You do not have permission to do that in this workspace.", propertyId);
  }
  return { ...context, role };
}

export async function createOrganization(formData: FormData) {
  const { user } = await requireContext();
  const name = field(formData, "name");
  if (name.length < 2) backToDashboard("Organization name must be at least 2 characters.");

  const admin = createSupabaseAdminClient();
  const { data: organization, error } = await admin
    .from("organizations")
    .insert({ name, slug: `${slugify(name) || "workspace"}-${randomUUID().slice(0, 8)}`, created_by: user.id })
    .select("id")
    .single();

  if (error || !organization) backToDashboard("Could not create the organization.");

  const { error: memberError } = await admin
    .from("memberships")
    .insert({ org_id: organization.id, user_id: user.id, role: "owner" });

  if (memberError) {
    await admin.from("organizations").delete().eq("id", organization.id);
    backToDashboard("Could not create the organization.");
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function createProperty(formData: FormData) {
  const orgId = field(formData, "orgId");
  const name = field(formData, "name");
  const location = field(formData, "location");
  const contactEmail = field(formData, "contactEmail");

  if (!orgId || name.length < 2) backToDashboard("Property name must be at least 2 characters.");

  const { user } = await requireOrgRole(orgId, ["owner", "admin"]);
  const admin = createSupabaseAdminClient();
  const { data: property, error } = await admin
    .from("properties")
    .insert({
      org_id: orgId,
      name,
      location: location || null,
      contact_email: contactEmail || null,
      created_by: user.id
    })
    .select("id")
    .single();

  if (error || !property) backToDashboard("Could not create the property.");

  revalidatePath("/dashboard");
  redirect(`/dashboard?property=${property.id}`);
}

export async function inviteMember(formData: FormData) {
  const orgId = field(formData, "orgId");
  const email = field(formData, "email").toLowerCase();
  const role = field(formData, "role");

  if (!orgId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    backToDashboard("A valid email address is required.");
  }
  if (role !== "admin" && role !== "member") backToDashboard("Invite role must be admin or member.");

  const { user } = await requireOrgRole(orgId, ["owner", "admin"]);
  const admin = createSupabaseAdminClient();

  const { data: existingProfile } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existingProfile) {
    const { data: existingMember } = await admin
      .from("memberships")
      .select("role")
      .eq("org_id", orgId)
      .eq("user_id", existingProfile.id)
      .maybeSingle();
    if (existingMember) backToDashboard(`${email} is already a member of this workspace.`);
  }

  const invitation = {
    org_id: orgId,
    email,
    role,
    invited_by: user.id,
    expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
  };

  const { error } = await admin.from("membership_invitations").insert(invitation);
  if (error?.code === "23505") {
    // A pending invite already exists: refresh its role and expiry.
    const { error: updateError } = await admin
      .from("membership_invitations")
      .update(invitation)
      .eq("org_id", orgId)
      .eq("email", email)
      .is("accepted_at", null)
      .is("revoked_at", null);
    if (updateError) backToDashboard("Could not update the invitation.");
  } else if (error) {
    backToDashboard("Could not create the invitation.");
  }

  revalidatePath("/dashboard");
  backToDashboard(`Invitation ready for ${email}. They will see it after signing in with that address.`);
}

export async function revokeInvitation(formData: FormData) {
  const invitationId = field(formData, "invitationId");
  const orgId = field(formData, "orgId");
  if (!invitationId || !orgId) backToDashboard("Invitation is required.");

  await requireOrgRole(orgId, ["owner", "admin"]);
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("membership_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", invitationId)
    .eq("org_id", orgId)
    .is("accepted_at", null);

  if (error) backToDashboard("Could not revoke the invitation.");
  revalidatePath("/dashboard");
  backToDashboard("Invitation revoked.");
}

export async function acceptInvitation(formData: FormData) {
  const invitationId = field(formData, "invitationId");
  if (!invitationId) backToDashboard("Invitation is required.");

  const { user } = await requireContext();
  // Invitations are matched by email, so the address must be verified.
  if (!user.email_confirmed_at) backToDashboard("Confirm your email address before accepting invitations.");
  const email = (user.email ?? "").toLowerCase();
  const admin = createSupabaseAdminClient();
  const { data: invitation } = await admin
    .from("membership_invitations")
    .select("id, org_id, email, role, accepted_at, revoked_at, expires_at")
    .eq("id", invitationId)
    .maybeSingle();

  if (!invitation || invitation.email !== email) backToDashboard("Invitation not found.");
  if (invitation.accepted_at || invitation.revoked_at) backToDashboard("This invitation is no longer active.");
  if (new Date(invitation.expires_at).getTime() < Date.now()) backToDashboard("This invitation has expired.");

  const { error: memberError } = await admin
    .from("memberships")
    .upsert(
      { org_id: invitation.org_id, user_id: user.id, role: invitation.role },
      { onConflict: "org_id,user_id", ignoreDuplicates: true }
    );
  if (memberError) backToDashboard("Could not join the workspace.");

  await admin
    .from("membership_invitations")
    .update({ accepted_by: user.id, accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function updateMemberRole(formData: FormData) {
  const orgId = field(formData, "orgId");
  const userId = field(formData, "userId");
  const role = field(formData, "role");

  if (!orgId || !userId) backToDashboard("Workspace and member are required.");
  if (role !== "admin" && role !== "member") backToDashboard("Role must be admin or member.");

  const { user } = await requireOrgRole(orgId, ["owner"]);
  if (user.id === userId) backToDashboard("Owners cannot change their own role.");

  const admin = createSupabaseAdminClient();
  const { data: target } = await admin
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!target) backToDashboard("Member not found.");
  if (target.role === "owner") backToDashboard("Owner roles cannot be changed here.");

  const { error } = await admin.from("memberships").update({ role }).eq("org_id", orgId).eq("user_id", userId);
  if (error) backToDashboard("Could not update the role.");

  revalidatePath("/dashboard");
  backToDashboard("Member role updated.");
}

export async function removeMember(formData: FormData) {
  const orgId = field(formData, "orgId");
  const userId = field(formData, "userId");
  if (!orgId || !userId) backToDashboard("Workspace and member are required.");

  const { user, role: actorRole } = await requireOrgRole(orgId, ["owner", "admin"]);
  if (user.id === userId) backToDashboard("You cannot remove yourself.");

  const admin = createSupabaseAdminClient();
  const { data: target } = await admin
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!target) backToDashboard("Member not found.");
  if (target.role === "owner") backToDashboard("Owners cannot be removed.");
  if (target.role === "admin" && actorRole !== "owner") backToDashboard("Only owners can remove admins.");

  const { error } = await admin.from("memberships").delete().eq("org_id", orgId).eq("user_id", userId);
  if (error) backToDashboard("Could not remove the member.");

  revalidatePath("/dashboard");
  backToDashboard("Member removed.");
}

async function loadManagedDocument(documentId: string) {
  const context = await requireContext();
  const { data: document } = await context.supabase
    .from("documents")
    .select("id, org_id, property_id, storage_path, status")
    .eq("id", documentId)
    .maybeSingle();

  if (!document) backToDashboard("Document not found.");
  await requireOrgRole(document.org_id, ["owner", "admin"], document.property_id);
  return document;
}

export async function retryDocumentIngestion(formData: FormData) {
  const documentId = field(formData, "documentId");
  if (!documentId) backToDashboard("Document is required.");

  const document = await loadManagedDocument(documentId);
  if (document.status === "uploading") backToDashboard("This upload has not finished.", document.property_id);
  const admin = createSupabaseAdminClient();

  const { data: activeJob } = await admin
    .from("document_ingestion_jobs")
    .select("id")
    .eq("document_id", document.id)
    .in("status", ["pending", "running"])
    .maybeSingle();

  if (activeJob) backToDashboard("This document is already queued for indexing.", document.property_id);

  await admin.from("documents").update({ status: "processing", error_message: null }).eq("id", document.id);

  const { data: job, error } = await enqueueIngestionJob(admin, {
    orgId: document.org_id,
    propertyId: document.property_id,
    documentId: document.id
  });

  if (error?.code === "23505") {
    backToDashboard("This document is already queued for indexing.", document.property_id);
  }
  if (error || !job) {
    await admin
      .from("documents")
      .update({ status: "error", error_message: "Could not queue indexing." })
      .eq("id", document.id);
    backToDashboard("Could not queue indexing.", document.property_id);
  }

  after(() => processIngestionJob(job.id));

  revalidatePath("/dashboard");
  backToDashboard("Document queued for indexing.", document.property_id);
}

export async function deleteDocument(formData: FormData) {
  const documentId = field(formData, "documentId");
  if (!documentId) backToDashboard("Document is required.");

  const document = await loadManagedDocument(documentId);
  const admin = createSupabaseAdminClient();

  // Chunks and ingestion jobs cascade with the document row. Delete the row
  // first so a failure never leaves a document pointing at a missing file.
  const { error } = await admin.from("documents").delete().eq("id", document.id);
  if (error) backToDashboard("Could not delete the document.", document.property_id);
  await admin.storage.from(DOCUMENTS_BUCKET).remove([document.storage_path]);

  revalidatePath("/dashboard");
  backToDashboard("Document deleted.", document.property_id);
}
