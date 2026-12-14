import "server-only";
import type { UIMessage } from "ai";
import { rowsToUIMessages } from "@/lib/chat/messages";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Number of indexed (ready) documents for a community. */
export async function countReadyDocuments(propertyId: string) {
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("property_id", propertyId)
    .eq("status", "ready");
  return count ?? 0;
}

/**
 * Loads one of the user's conversations with its messages, or null when it
 * does not exist or belongs to someone else.
 */
export async function loadConversation(conversationId: string, userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: conversation } = await supabase
    .from("conversations")
    .select("id, title, property_id, org_id, user_id")
    .eq("id", conversationId)
    .maybeSingle();

  if (!conversation || conversation.user_id !== userId) return null;

  const { data: rows } = await supabase
    .from("messages")
    .select("id, role, content, parts")
    .eq("conversation_id", conversation.id)
    .order("created_at", { ascending: true });

  return {
    id: conversation.id,
    title: conversation.title,
    propertyId: conversation.property_id,
    orgId: conversation.org_id,
    messages: rowsToUIMessages(rows ?? []) as UIMessage[]
  };
}
