import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { isManagerRole, type OrgRole } from "@/lib/auth/access";
import { getUserAvatarUrl, getUserDisplayName } from "@/lib/auth/user-display";
import { ensureUserProfile } from "@/lib/profiles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Cookies that remember the user's current workspace and community. */
export const WORKSPACE_COOKIE = "hb_workspace";
export const COMMUNITY_COOKIE = "hb_community";

export type Workspace = { id: string; name: string; role: OrgRole };
export type Community = { id: string; orgId: string; name: string; location: string | null };
export type ConversationSummary = { id: string; title: string; updatedAt: string };

export type AppContext = {
  user: User;
  displayName: string | null;
  avatarUrl: string | null;
  workspaces: Workspace[];
  workspace: Workspace;
  communities: Community[];
  community: Community | null;
  documentCount: number;
  conversations: ConversationSummary[];
  canManage: boolean;
};

/** PostgREST returns embedded to-one relations as an object or a one-item array. */
function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

/**
 * Loads everything the signed-in app shell needs, once per request.
 * Redirects to /login when signed out and to /welcome when the user has no
 * workspace yet. All reads go through the user-scoped client (RLS applies).
 */
export const getAppContext = cache(async (): Promise<AppContext> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await ensureUserProfile(user);

  const { data: membershipRows } = await supabase
    .from("memberships")
    .select("role, organizations(id, name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  const workspaces: Workspace[] = (membershipRows ?? []).flatMap((row) => {
    const org = one(row.organizations);
    return org ? [{ id: org.id, name: org.name, role: row.role as OrgRole }] : [];
  });
  if (!workspaces.length) redirect("/welcome");

  const cookieStore = await cookies();
  const workspace =
    workspaces.find((w) => w.id === cookieStore.get(WORKSPACE_COOKIE)?.value) ?? workspaces[0];

  const { data: propertyRows } = await supabase
    .from("properties")
    .select("id, org_id, name, location")
    .eq("org_id", workspace.id)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  const communities: Community[] = (propertyRows ?? []).map((row) => ({
    id: row.id,
    orgId: row.org_id,
    name: row.name,
    location: row.location
  }));
  const community =
    communities.find((c) => c.id === cookieStore.get(COMMUNITY_COOKIE)?.value) ?? communities[0] ?? null;

  const [{ data: conversationRows }, { count: documentCount }] = community
    ? await Promise.all([
        supabase
          .from("conversations")
          .select("id, title, updated_at")
          .eq("property_id", community.id)
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(50),
        supabase
          .from("documents")
          .select("id", { count: "exact", head: true })
          .eq("property_id", community.id)
          .neq("status", "uploading")
      ])
    : [{ data: [] }, { count: 0 }];

  return {
    user,
    displayName: getUserDisplayName(user),
    avatarUrl: getUserAvatarUrl(user),
    workspaces,
    workspace,
    communities,
    community,
    documentCount: documentCount ?? 0,
    conversations: (conversationRows ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      updatedAt: row.updated_at
    })),
    canManage: isManagerRole(workspace.role)
  };
});
