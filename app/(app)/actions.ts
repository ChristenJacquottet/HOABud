"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAuthedContext, getOrgRole } from "@/lib/auth/access";
import { COMMUNITY_COOKIE, WORKSPACE_COOKIE } from "@/lib/app/context";
import { conversationTitle } from "@/lib/chat/messages";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };

/** Switches the active community (and its workspace) and starts a fresh chat. */
export async function selectCommunity(propertyId: string) {
  const context = await getAuthedContext();
  if (!context) redirect("/login");

  const { data: property } = await context.supabase
    .from("properties")
    .select("id, org_id")
    .eq("id", propertyId)
    .maybeSingle();
  if (!property) return;

  const store = await cookies();
  store.set(COMMUNITY_COOKIE, property.id, COOKIE_OPTIONS);
  store.set(WORKSPACE_COOKIE, property.org_id, COOKIE_OPTIONS);
  redirect("/chat");
}

/** Switches the active workspace. */
export async function selectWorkspace(orgId: string) {
  const context = await getAuthedContext();
  if (!context) redirect("/login");
  if (!(await getOrgRole(context, orgId))) return;

  const store = await cookies();
  store.set(WORKSPACE_COOKIE, orgId, COOKIE_OPTIONS);
  store.delete(COMMUNITY_COOKIE);
  redirect("/chat");
}

async function ownedConversation(conversationId: string) {
  const context = await getAuthedContext();
  if (!context) redirect("/login");
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("conversations")
    .select("id, user_id")
    .eq("id", conversationId)
    .maybeSingle();
  if (!data || data.user_id !== context.user.id) return null;
  return admin;
}

export async function renameConversation(conversationId: string, title: string) {
  const admin = await ownedConversation(conversationId);
  if (!admin) return { ok: false as const };
  await admin.from("conversations").update({ title: conversationTitle(title) }).eq("id", conversationId);
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function deleteConversation(conversationId: string, isOpen: boolean) {
  const admin = await ownedConversation(conversationId);
  if (!admin) return { ok: false as const };
  // Messages cascade with the conversation.
  await admin.from("conversations").delete().eq("id", conversationId);
  revalidatePath("/", "layout");
  if (isOpen) redirect("/chat");
  return { ok: true as const };
}
