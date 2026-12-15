import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { PendingQuestionCapture } from "@/components/chat/pending-question";
import { PropertyChat } from "@/components/chat/property-chat";
import { countReadyDocuments } from "@/lib/app/chat";
import { getAppContext } from "@/lib/app/context";
import { NoCommunity } from "./no-community";

export const metadata: Metadata = { title: "Ask Bud · HOA Bud" };

export default async function NewChatPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q }, context] = await Promise.all([searchParams, getAppContext()]);
  const { community, workspace, canManage } = context;

  return (
    <>
      <PendingQuestionCapture question={q} />
      {community ? (
        <PropertyChat
          // A fresh id per visit: the chat gets its own URL after the first answer.
          key={community.id}
          conversationId={randomUUID()}
          initialMessages={[]}
          propertyId={community.id}
          propertyName={community.name}
          headerTitle={community.name}
          headerSubtitle={community.location ?? workspace.name}
          readyDocuments={await countReadyDocuments(community.id)}
          canManage={canManage}
        />
      ) : (
        <>
          <PageHeader title="HOA Bud" />
          <NoCommunity canManage={canManage} />
        </>
      )}
    </>
  );
}
