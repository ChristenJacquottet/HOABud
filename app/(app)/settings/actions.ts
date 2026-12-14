"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  getAuthedContext,
  getOrgRole,
  getPropertyAccess,
  isManagerRole,
  type AuthedContext,
  type OrgRole
} from "@/lib/auth/access";
import { COMMUNITY_COOKIE, WORKSPACE_COOKIE } from "@/lib/app/context";
import { checkAllowance } from "@/lib/billing/entitlements";
import { sendInvitationEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export type CreatePropertyResult =
  | { ok: true; message: string; propertyId: string }
  | { ok: false; error: string };

export type InviteResult =
  | { ok: true; message: string; inviteUrl: string; emailSent: boolean }
  | { ok: false; error: string };

type Authorized = AuthedContext & { role: OrgRole };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };
const FORBIDDEN = "You do not have permission to do that in this workspace.";

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function revalidateSettings() {
  // The sidebar shows workspace and community names, so refresh the whole shell.
  revalidatePath("/", "layout");
}

/** Resolves the signed-in user and checks their role in the workspace. */
async function authorize(orgId: string, allowed: OrgRole[]): Promise<Authorized | null> {
  const context = await getAuthedContext();
  if (!context) redirect("/login");
  if (!orgId) return null;
  const role = await getOrgRole(context, orgId);
  if (!role || !allowed.includes(role)) return null;
  return { ...context, role };
}

/** Resolves a community the user can see and requires a manager role in its workspace. */
async function authorizeProperty(propertyId: string) {
  const context = await getAuthedContext();
  if (!context) redirect("/login");
  if (!propertyId) return null;
  const access = await getPropertyAccess(context, propertyId);
  if (!access || !isManagerRole(access.role)) return null;
  return { ...context, ...access };
}

function validateCommunityFields(input: { name: unknown; location?: unknown; contactEmail?: unknown }) {
  const name = clean(input.name);
  const location = clean(input.location);
  const contactEmail = clean(input.contactEmail).toLowerCase();
  if (name.length < 2 || name.length > 160) {
    return { error: "Community name must be between 2 and 160 characters." } as const;
  }
  if (location.length > 200) return { error: "Location is too long." } as const;
  if (contactEmail && !EMAIL_PATTERN.test(contactEmail)) {
    return { error: "Enter a valid contact email or leave it blank." } as const;
  }
  return { name, location: location || null, contactEmail: contactEmail || null } as const;
}

// ---------------------------------------------------------------------------
// Workspace
// ---------------------------------------------------------------------------

export async function renameWorkspace(input: { orgId: string; name: string }): Promise<ActionResult> {
  const name = clean(input.name);
  if (name.length < 2 || name.length > 140) {
    return { ok: false, error: "Workspace name must be between 2 and 140 characters." };
  }

  const context = await authorize(clean(input.orgId), ["owner", "admin"]);
  if (!context) return { ok: false, error: FORBIDDEN };

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("organizations")
    .update({ name, updated_at: new Date().toISOString() })
    .eq("id", input.orgId);
  if (error) return { ok: false, error: "Could not rename the workspace." };

  revalidateSettings();
  return { ok: true, message: "Workspace renamed." };
}

// ---------------------------------------------------------------------------
// Communities
// ---------------------------------------------------------------------------

export async function createProperty(input: {
  orgId: string;
  name: string;
  location?: string;
  contactEmail?: string;
}): Promise<CreatePropertyResult> {
  const fields = validateCommunityFields(input);
  if ("error" in fields) return { ok: false, error: fields.error as string };

  const orgId = clean(input.orgId);
  const context = await authorize(orgId, ["owner", "admin"]);
  if (!context) return { ok: false, error: FORBIDDEN };

  const admin = createSupabaseAdminClient();
  const allowance = await checkAllowance(admin, orgId, "communities");
  if (!allowance.ok) return { ok: false, error: allowance.reason };

  const { data: property, error } = await admin
    .from("properties")
    .insert({
      org_id: orgId,
      name: fields.name,
      location: fields.location,
      contact_email: fields.contactEmail,
      created_by: context.user.id
    })
    .select("id")
    .single();

  if (error || !property) return { ok: false, error: "Could not add the community." };

  revalidateSettings();
  return { ok: true, message: `${fields.name} added.`, propertyId: property.id };
}

export async function updateProperty(input: {
  propertyId: string;
  name: string;
  location?: string;
  contactEmail?: string;
}): Promise<ActionResult> {
  const fields = validateCommunityFields(input);
  if ("error" in fields) return { ok: false, error: fields.error as string };

  const context = await authorizeProperty(clean(input.propertyId));
  if (!context) return { ok: false, error: FORBIDDEN };

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("properties")
    .update({
      name: fields.name,
      location: fields.location,
      contact_email: fields.contactEmail,
      updated_at: new Date().toISOString()
    })
    .eq("id", context.property.id)
    .eq("org_id", context.property.org_id);
  if (error) return { ok: false, error: "Could not save the community." };

  revalidateSettings();
  return { ok: true, message: "Community saved." };
}

async function setPropertyStatus(propertyId: string, status: "active" | "archived"): Promise<ActionResult> {
  const context = await authorizeProperty(clean(propertyId));
  if (!context) return { ok: false, error: FORBIDDEN };

  const admin = createSupabaseAdminClient();
  if (status === "active") {
    // Restoring makes the community count toward the plan again.
    const allowance = await checkAllowance(admin, context.property.org_id, "communities");
    if (!allowance.ok) return { ok: false, error: allowance.reason };
  }

  const { error } = await admin
    .from("properties")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", context.property.id)
    .eq("org_id", context.property.org_id);
  if (error) {
    return { ok: false, error: status === "archived" ? "Could not archive the community." : "Could not restore the community." };
  }

  if (status === "archived") {
    const store = await cookies();
    if (store.get(COMMUNITY_COOKIE)?.value === context.property.id) store.delete(COMMUNITY_COOKIE);
  }

  revalidateSettings();
  return {
    ok: true,
    message: status === "archived" ? `${context.property.name} archived.` : `${context.property.name} restored.`
  };
}

export async function archiveProperty(propertyId: string): Promise<ActionResult> {
  return setPropertyStatus(propertyId, "archived");
}

export async function restoreProperty(propertyId: string): Promise<ActionResult> {
  return setPropertyStatus(propertyId, "active");
}

/** Makes the community active and opens its documents page (used right after adding one). */
export async function openCommunityDocuments(propertyId: string): Promise<ActionResult> {
  const context = await authorizeProperty(clean(propertyId));
  if (!context) return { ok: false, error: FORBIDDEN };

  const store = await cookies();
  store.set(COMMUNITY_COOKIE, context.property.id, COOKIE_OPTIONS);
  store.set(WORKSPACE_COOKIE, context.property.org_id, COOKIE_OPTIONS);
  redirect("/documents");
}

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

export async function inviteMember(input: {
  orgId: string;
  email: string;
  role: string;
}): Promise<InviteResult> {
  const orgId = clean(input.orgId);
  const email = clean(input.email).toLowerCase();
  const role = clean(input.role);

  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (role !== "admin" && role !== "member") return { ok: false, error: "Role must be admin or member." };

  const context = await authorize(orgId, ["owner", "admin"]);
  if (!context) return { ok: false, error: FORBIDDEN };

  const admin = createSupabaseAdminClient();

  const { data: existingProfile } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existingProfile) {
    const { data: existingMember } = await admin
      .from("memberships")
      .select("role")
      .eq("org_id", orgId)
      .eq("user_id", existingProfile.id)
      .maybeSingle();
    if (existingMember) return { ok: false, error: `${email} is already a member of this workspace.` };
  }

  // Re-sending a pending invitation doesn't take another seat.
  const { count: pendingForEmail } = await admin
    .from("membership_invitations")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString());
  const allowance = await checkAllowance(admin, orgId, "seats", { adding: pendingForEmail ? 0 : 1 });
  if (!allowance.ok) return { ok: false, error: allowance.reason };

  const invitation = {
    org_id: orgId,
    email,
    role,
    invited_by: context.user.id,
    expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
  };

  let invitationId: string | null = null;
  const inserted = await admin.from("membership_invitations").insert(invitation).select("id").single();
  if (inserted.error?.code === "23505") {
    // A pending invite already exists: refresh its role and expiry.
    const updated = await admin
      .from("membership_invitations")
      .update(invitation)
      .eq("org_id", orgId)
      .eq("email", email)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .select("id")
      .single();
    if (updated.error || !updated.data) return { ok: false, error: "Could not update the invitation." };
    invitationId = updated.data.id;
  } else if (inserted.error || !inserted.data) {
    return { ok: false, error: "Could not create the invitation." };
  } else {
    invitationId = inserted.data.id;
  }

  const { data: organization } = await admin.from("organizations").select("name").eq("id", orgId).maybeSingle();
  const inviteUrl = `${env.NEXT_PUBLIC_APP_URL}/invite/${invitationId}`;
  const sent = await sendInvitationEmail({
    to: email,
    workspaceName: organization?.name ?? "your workspace",
    inviterEmail: context.user.email ?? null,
    role,
    acceptUrl: inviteUrl
  }).catch(() => ({ sent: false as const, reason: "Email failed to send." }));

  revalidateSettings();
  return {
    ok: true,
    emailSent: sent.sent,
    inviteUrl,
    message: sent.sent
      ? `Invitation emailed to ${email}.`
      : "Invitation created — email isn't set up yet, copy the link."
  };
}

export async function revokeInvitation(input: { orgId: string; invitationId: string }): Promise<ActionResult> {
  const orgId = clean(input.orgId);
  const invitationId = clean(input.invitationId);
  if (!invitationId) return { ok: false, error: "Invitation is required." };

  const context = await authorize(orgId, ["owner", "admin"]);
  if (!context) return { ok: false, error: FORBIDDEN };

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("membership_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", invitationId)
    .eq("org_id", orgId)
    .is("accepted_at", null);
  if (error) return { ok: false, error: "Could not revoke the invitation." };

  revalidateSettings();
  return { ok: true, message: "Invitation revoked." };
}

export async function updateMemberRole(input: {
  orgId: string;
  userId: string;
  role: string;
}): Promise<ActionResult> {
  const orgId = clean(input.orgId);
  const userId = clean(input.userId);
  const role = clean(input.role);
  if (!userId) return { ok: false, error: "Member is required." };
  if (role !== "admin" && role !== "member") return { ok: false, error: "Role must be admin or member." };

  const context = await authorize(orgId, ["owner"]);
  if (!context) return { ok: false, error: "Only the workspace owner can change roles." };
  if (context.user.id === userId) return { ok: false, error: "Owners cannot change their own role." };

  const admin = createSupabaseAdminClient();
  const { data: target } = await admin
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!target) return { ok: false, error: "Member not found." };
  if (target.role === "owner") return { ok: false, error: "Owner roles cannot be changed here." };

  const { error } = await admin.from("memberships").update({ role }).eq("org_id", orgId).eq("user_id", userId);
  if (error) return { ok: false, error: "Could not update the role." };

  revalidateSettings();
  return { ok: true, message: "Role updated." };
}

export async function removeMember(input: { orgId: string; userId: string }): Promise<ActionResult> {
  const orgId = clean(input.orgId);
  const userId = clean(input.userId);
  if (!userId) return { ok: false, error: "Member is required." };

  const context = await authorize(orgId, ["owner", "admin"]);
  if (!context) return { ok: false, error: FORBIDDEN };
  if (context.user.id === userId) return { ok: false, error: "You cannot remove yourself." };

  const admin = createSupabaseAdminClient();
  const { data: target } = await admin
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!target) return { ok: false, error: "Member not found." };
  if (target.role === "owner") return { ok: false, error: "Owners cannot be removed." };
  if (target.role === "admin" && context.role !== "owner") {
    return { ok: false, error: "Only owners can remove admins." };
  }

  const { error } = await admin.from("memberships").delete().eq("org_id", orgId).eq("user_id", userId);
  if (error) return { ok: false, error: "Could not remove the member." };

  revalidateSettings();
  return { ok: true, message: "Member removed." };
}
