import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PropertyChat } from "@/components/chat/property-chat";
import { countReadyDocuments, loadConversation } from "@/lib/app/chat";
import { getAppContext } from "@/lib/app/context";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat · HOA Bud" };

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const context = await getAppContext();
  const conversation = await loadConversation(id, context.user.id);
  if (!conversation) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: property } = await supabase
    .from("properties")
    .select("name, location")
    .eq("id", conversation.propertyId)
    .maybeSingle();
  const propertyName = property?.name ?? "this community";

  return (
    <PropertyChat
      key={conversation.id}
      conversationId={conversation.id}
      initialMessages={conversation.messages}
      propertyId={conversation.propertyId}
      propertyName={propertyName}
      headerTitle={conversation.title}
      headerSubtitle={propertyName}
      readyDocuments={await countReadyDocuments(conversation.propertyId)}
      canManage={context.canManage}
    />
  );
}
