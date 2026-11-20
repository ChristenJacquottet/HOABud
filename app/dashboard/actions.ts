"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  getCurrentUser
} from "@/lib/supabase/server";
import { createIngestionJob } from "@/lib/ingestion/jobs";
import { ensureUserProfile } from "@/lib/profiles";

type OrgRole = "owner" | "admin" | "member";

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

function messageRedirect(message: string): never {
  redirect(`/dashboard?message=${encodeURIComponent(message)}`);
}

function normalizeEmail(value: string) {
  return value.toLowerCase();
}

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  await ensureUserProfile(user);
  return user;
}

async function requireOrgRole(orgId: string, allowedRoles: OrgRole[]) {
  const user = await requireUser();
  const supabase = await createSupabaseServerClient();
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", user.id)
    .single();

  if (!membership || !allowedRoles.includes(membership.role as OrgRole)) {
    messageRedirect("You do not have permission to manage that workspace");
  }

  return { user, role: membership.role as OrgRole };
}

export async function createOrganization(formData: FormData) {
  const user = await requireUser();

  const name = field(formData, "name");
  if (!name) {
    messageRedirect("Organization name is required");
  }

  const admin = createSupabaseAdminClient();
  const slug = `${slugify(name)}-${crypto.randomUUID().slice(0, 8)}`;

  const { data: organization, error } = await admin
    .from("organizations")
    .insert({
      name,
      slug,
      created_by: user.id
    })
    .select("id")
    .single();

  if (error || !organization) {
    messageRedirect(error?.message ?? "Could not create organization");
  }

  const { error: memberError } = await admin.from("memberships").insert({
    org_id: organization.id,
    user_id: user.id,
    role: "owner"
  });

  if (memberError) {
    messageRedirect(memberError.message);
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function createProperty(formData: FormData) {
  const orgId = field(formData, "orgId");
  const name = field(formData, "name");
  const location = field(formData, "location");
  const contactEmail = field(formData, "contactEmail");

  if (!orgId || !name) {
    messageRedirect("Organization and property name are required");
  }

  const { user } = await requireOrgRole(orgId, ["owner", "admin"]);
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("properties").insert({
    org_id: orgId,
    name,
    location: location || null,
    contact_email: contactEmail || null,
    created_by: user.id
  });

  if (error) {
    messageRedirect(error.message);
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function inviteMember(formData: FormData) {
  const orgId = field(formData, "orgId");
  const email = normalizeEmail(field(formData, "email"));
  const role = field(formData, "role");

  if (!orgId || !email || !email.includes("@")) {
    messageRedirect("A valid email address is required");
  }

  if (role !== "admin" && role !== "member") {
    messageRedirect("Invite role must be admin or member");
  }

  const { user } = await requireOrgRole(orgId, ["owner", "admin"]);
  const admin = createSupabaseAdminClient();
  const invitation = {
    org_id: orgId,
    email,
    role,
    invited_by: user.id,
    accepted_by: null,
    accepted_at: null,
    revoked_at: null,
    expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
  };

  const { error } = await admin.from("membership_invitations").insert(invitation);

  if (error?.code === "23505") {
    const { error: updateError } = await admin
      .from("membership_invitations")
      .update(invitation)
      .eq("org_id", orgId)
      .eq("email", email)
      .is("accepted_at", null)
      .is("revoked_at", null);

    if (updateError) {
      messageRedirect(updateError.message);
    }
  } else if (error) {
    messageRedirect(error.message);
  }

  revalidatePath("/dashboard");
  messageRedirect(`Invitation ready for ${email}`);
}

export async function acceptInvitation(formData: FormData) {
  const invitationId = field(formData, "invitationId");
  if (!invitationId) {
    messageRedirect("Invitation is required");
  }

  const user = await requireUser();
  const email = normalizeEmail(user.email ?? "");
  const admin = createSupabaseAdminClient();
  const { data: invitation, error } = await admin
    .from("membership_invitations")
    .select("id, org_id, email, role, accepted_at, revoked_at, expires_at")
    .eq("id", invitationId)
    .single();

  if (error || !invitation) {
    messageRedirect(error?.message ?? "Invitation not found");
  }

  if (invitation.email !== email) {
    messageRedirect("This invitation is for a different email address");
  }

  if (invitation.accepted_at || invitation.revoked_at) {
    messageRedirect("This invitation is no longer active");
  }

  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    messageRedirect("This invitation has expired");
  }

  const { data: existingMembership } = await admin
    .from("memberships")
    .select("role")
    .eq("org_id", invitation.org_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existingMembership) {
    const { error: memberError } = await admin.from("memberships").insert({
      org_id: invitation.org_id,
      user_id: user.id,
      role: invitation.role
    });

    if (memberError) {
      messageRedirect(memberError.message);
    }
  }

  const { error: updateError } = await admin
    .from("membership_invitations")
    .update({
      accepted_by: user.id,
      accepted_at: new Date().toISOString()
    })
    .eq("id", invitation.id);

  if (updateError) {
    messageRedirect(updateError.message);
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function updateMemberRole(formData: FormData) {
  const orgId = field(formData, "orgId");
  const userId = field(formData, "userId");
  const role = field(formData, "role");

  if (!orgId || !userId) {
    messageRedirect("Workspace and member are required");
  }

  if (role !== "admin" && role !== "member") {
    messageRedirect("Role must be admin or member");
  }

  const { user } = await requireOrgRole(orgId, ["owner"]);
  if (user.id === userId) {
    messageRedirect("Owners cannot change their own role");
  }

  const admin = createSupabaseAdminClient();
  const { data: targetMembership, error: targetError } = await admin
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .single();

  if (targetError || !targetMembership) {
    messageRedirect(targetError?.message ?? "Member not found");
  }

  if (targetMembership.role === "owner") {
    messageRedirect("Owner roles cannot be changed here");
  }

  const { error } = await admin
    .from("memberships")
    .update({ role })
    .eq("org_id", orgId)
    .eq("user_id", userId);

  if (error) {
    messageRedirect(error.message);
  }

  revalidatePath("/dashboard");
  messageRedirect("Member role updated");
}

export async function retryDocumentIngestion(formData: FormData) {
  const documentId = field(formData, "documentId");
  if (!documentId) {
    messageRedirect("Document is required");
  }

  await requireUser();
  const supabase = await createSupabaseServerClient();
  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("id, org_id, property_id, status")
    .eq("id", documentId)
    .single();

  if (documentError || !document) {
    messageRedirect(documentError?.message ?? "Document not found");
  }

  await requireOrgRole(document.org_id, ["owner", "admin"]);
  const admin = createSupabaseAdminClient();
  const { data: activeJob } = await admin
    .from("document_ingestion_jobs")
    .select("id")
    .eq("document_id", document.id)
    .in("status", ["pending", "running"])
    .maybeSingle();

  if (activeJob) {
    redirect(
      `/dashboard?property=${document.property_id}&message=${encodeURIComponent("Document is already queued for indexing")}`
    );
  }

  const { error: updateError } = await admin
    .from("documents")
    .update({
      status: "processing",
      error_message: null
    })
    .eq("id", document.id);

  if (updateError) {
    redirect(
      `/dashboard?property=${document.property_id}&message=${encodeURIComponent(updateError.message)}`
    );
  }

  const { error: jobError } = await createIngestionJob({
    admin,
    orgId: document.org_id,
    propertyId: document.property_id,
    documentId: document.id
  });

  if (jobError) {
    await admin
      .from("documents")
      .update({
        status: "error",
        error_message: jobError.message
      })
      .eq("id", document.id);
    redirect(
      `/dashboard?property=${document.property_id}&message=${encodeURIComponent(jobError.message)}`
    );
  }

  revalidatePath("/dashboard");
  redirect(
    `/dashboard?property=${document.property_id}&message=${encodeURIComponent("Document queued for indexing")}`
  );
}
