import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type OrgRole = "owner" | "admin" | "member";

export const MANAGER_ROLES: readonly OrgRole[] = ["owner", "admin"];

export function isManagerRole(role: OrgRole | null | undefined): role is "owner" | "admin" {
  return role === "owner" || role === "admin";
}

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type AuthedContext = {
  supabase: ServerClient;
  user: User;
};

/** Returns the signed-in user with a user-scoped (RLS-enforced) client, or null. */
export async function getAuthedContext(): Promise<AuthedContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) return null;
  return { supabase, user };
}

export async function getOrgRole(
  { supabase, user }: AuthedContext,
  orgId: string
): Promise<OrgRole | null> {
  const { data } = await supabase
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", user.id)
    .maybeSingle();

  return (data?.role as OrgRole | undefined) ?? null;
}

export type PropertyAccess = {
  property: { id: string; org_id: string; name: string };
  role: OrgRole;
};

/**
 * Resolves a property the user can see (via RLS) together with the user's role
 * in the owning organization. Returns null when the property is not visible.
 */
export async function getPropertyAccess(
  context: AuthedContext,
  propertyId: string
): Promise<PropertyAccess | null> {
  const { data: property } = await context.supabase
    .from("properties")
    .select("id, org_id, name")
    .eq("id", propertyId)
    .maybeSingle();

  if (!property) return null;

  const role = await getOrgRole(context, property.org_id);
  if (!role) return null;

  return { property, role };
}
