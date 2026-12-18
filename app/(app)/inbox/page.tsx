import type { Metadata } from "next";
import { NoCommunity } from "@/app/(app)/chat/no-community";
import { PageHeader } from "@/components/app/page-header";
import { InboxTriageClient } from "@/components/inbox/inbox-triage-client";
import { getAppContext } from "@/lib/app/context";
import { getEntitlements } from "@/lib/billing/entitlements";
import { isTransactionalEmailConfigured } from "@/lib/email";
import { env } from "@/lib/env";
import { loadPropertyInbox } from "@/lib/inbox/queries";
import { emptyInboxCounts } from "@/lib/inbox/types";
import { ensurePropertyInboundToken } from "@/lib/inbox/webhook-auth";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Homeowner Inbox · HOA Bud" };

export default async function InboxPage() {
  const { workspace, community, canManage } = await getAppContext();

  if (!community) {
    return (
      <>
        <PageHeader title="Homeowner Inbox" subtitle={workspace.name} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-[1060px] flex-col gap-5 px-3.5 py-5 pb-12 sm:px-7 sm:py-7">
            <NoCommunity canManage={canManage} />
          </div>
        </div>
      </>
    );
  }

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  const [inboxResult, inboundEmailToken, entitlements] = await Promise.all([
    loadPropertyInbox({ supabase, propertyId: community.id }).catch((error) => {
      console.error("[inbox/page] failed to load inbox", error);
      return { inquiries: [], counts: emptyInboxCounts() };
    }),
    ensurePropertyInboundToken(admin, community.id),
    getEntitlements(admin, workspace.id)
  ]);

  return (
    <>
      <PageHeader title="Homeowner Inbox" subtitle={community.name} />
      <InboxTriageClient
        key={community.id}
        propertyId={community.id}
        communityName={community.name}
        initialInquiries={inboxResult.inquiries}
        initialCounts={inboxResult.counts}
        initialInboundEmailToken={inboundEmailToken}
        emailConfigured={isTransactionalEmailConfigured()}
        readOnly={entitlements.readOnly}
        appUrl={env.NEXT_PUBLIC_APP_URL}
      />
    </>
  );
}
