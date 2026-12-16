"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { User } from "@supabase/supabase-js";
import { getAuthedContext, getOrgRole, isManagerRole } from "@/lib/auth/access";
import { COMMUNITY_COOKIE, WORKSPACE_COOKIE } from "@/lib/app/context";
import { ensureUserProfile } from "@/lib/profiles";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/app/invite/actions";
import { checkAllowance } from "@/lib/billing/entitlements";
import { seedSampleCommunity } from "@/lib/onboarding/sample-community";

const COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };

function field(formData: FormData, key: string, max = 120) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 48);
}

function firstNameFromUser(user: User) {
  const metadata = user.user_metadata ?? {};
  const raw = metadata.full_name ?? metadata.name;
  if (typeof raw !== "string") return null;
  const first = raw.trim().split(/\s+/)[0] ?? "";
  return first.length >= 2 ? first.slice(0, 40) : null;
}

async function requireContext() {
  const context = await getAuthedContext();
  if (!context) redirect("/login?next=/welcome");
  await ensureUserProfile(context.user);
  return context;
}

/** Step 1: creates a workspace (management company) owned by the current user. */
export async function createWorkspace(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const { user } = await requireContext();
  const name = field(formData, "name");
  if (name.length < 2) return { ok: false, error: "Workspace name must be at least 2 characters." };

  const admin = createSupabaseAdminClient();
  const { data: organization, error } = await admin
    .from("organizations")
    .insert({ name, slug: `${slugify(name) || "workspace"}-${randomUUID().slice(0, 8)}`, created_by: user.id })
    .select("id")
    .single();

  if (error || !organization) return { ok: false, error: "Could not create the workspace. Try again." };

  const { error: memberError } = await admin
    .from("memberships")
    .insert({ org_id: organization.id, user_id: user.id, role: "owner" });

  if (memberError) {
    await admin.from("organizations").delete().eq("id", organization.id);
    return { ok: false, error: "Could not create the workspace. Try again." };
  }

  const store = await cookies();
  store.set(WORKSPACE_COOKIE, organization.id, COOKIE_OPTIONS);
  store.delete(COMMUNITY_COOKIE);

  revalidatePath("/", "layout");
  redirect("/welcome?step=community");
}

/** Step 2: adds the first community to a workspace the user manages. */
export async function createCommunity(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const context = await requireContext();
  const orgId = field(formData, "orgId", 64);
  const name = field(formData, "name");
  const location = field(formData, "location", 160);

  if (!orgId) return { ok: false, error: "Workspace is required." };
  if (name.length < 2) return { ok: false, error: "Community name must be at least 2 characters." };

  const role = await getOrgRole(context, orgId);
  if (!isManagerRole(role)) {
    return { ok: false, error: "Only workspace owners and admins can add communities." };
  }

  const admin = createSupabaseAdminClient();
  const allowance = await checkAllowance(admin, orgId, "communities");
  if (!allowance.ok) return { ok: false, error: allowance.reason };

  const { data: property, error } = await admin
    .from("properties")
    .insert({ org_id: orgId, name, location: location || null, created_by: context.user.id })
    .select("id")
    .single();

  if (error || !property) return { ok: false, error: "Could not add the community. Try again." };

  const store = await cookies();
  store.set(WORKSPACE_COOKIE, orgId, COOKIE_OPTIONS);
  store.set(COMMUNITY_COOKIE, property.id, COOKIE_OPTIONS);

  revalidatePath("/", "layout");
  redirect("/documents");
}

/**
 * Creates a private, tenant-isolated sample workspace pre-loaded with
 * Magnolia Creek HOA and redirects straight to the dashboard.
 */
export async function createDemoWorkspace(
  _prev: ActionResult | null,
  _formData: FormData
): Promise<ActionResult> {
  void _prev;
  void _formData;
  const { user } = await requireContext();
  const firstName = firstNameFromUser(user);
  const name = (firstName ? `${firstName}'s Sample Workspace` : "Magnolia Creek Demo").slice(0, 120);

  const admin = createSupabaseAdminClient();
  const { data: organization, error } = await admin
    .from("organizations")
    .insert({
      name,
      slug: `${slugify(name) || "sample-workspace"}-${randomUUID().slice(0, 8)}`,
      created_by: user.id
    })
    .select("id")
    .single();

  if (error || !organization) {
    return { ok: false, error: "Could not create your sample workspace. Try again." };
  }

  const { error: memberError } = await admin
    .from("memberships")
    .insert({ org_id: organization.id, user_id: user.id, role: "owner" });

  if (memberError) {
    await admin.from("organizations").delete().eq("id", organization.id);
    return { ok: false, error: "Could not create your sample workspace. Try again." };
  }

  let propertyId: string;
  try {
    const seeded = await seedSampleCommunity({
      admin,
      orgId: organization.id,
      userId: user.id
    });
    propertyId = seeded.propertyId;
  } catch (seedError) {
    console.error("[welcome] failed to seed sample workspace", seedError);
    await admin.from("organizations").delete().eq("id", organization.id);
    return { ok: false, error: "Could not set up the sample community. Try again." };
  }

  const store = await cookies();
  store.set(WORKSPACE_COOKIE, organization.id, COOKIE_OPTIONS);
  store.set(COMMUNITY_COOKIE, propertyId, COOKIE_OPTIONS);

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/**
 * Adds a pre-loaded Magnolia Creek HOA sample community to an existing
 * workspace the user manages (Step 2 alternative).
 */
export async function createDemoCommunity(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const context = await requireContext();
  const orgId = field(formData, "orgId", 64);

  if (!orgId) return { ok: false, error: "Workspace is required." };

  const role = await getOrgRole(context, orgId);
  if (!isManagerRole(role)) {
    return { ok: false, error: "Only workspace owners and admins can add communities." };
  }

  const admin = createSupabaseAdminClient();
  const allowance = await checkAllowance(admin, orgId, "communities");
  if (!allowance.ok) return { ok: false, error: allowance.reason };

  let propertyId: string;
  try {
    const seeded = await seedSampleCommunity({
      admin,
      orgId,
      userId: context.user.id
    });
    propertyId = seeded.propertyId;
  } catch (seedError) {
    console.error("[welcome] failed to seed sample community", seedError);
    return { ok: false, error: "Could not set up the sample community. Try again." };
  }

  const store = await cookies();
  store.set(WORKSPACE_COOKIE, orgId, COOKIE_OPTIONS);
  store.set(COMMUNITY_COOKIE, propertyId, COOKIE_OPTIONS);

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
