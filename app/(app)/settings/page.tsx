import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/app/page-header";
import { Bud } from "@/components/bud";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { isSettingsTab } from "@/components/settings/types";
import { Button } from "@/components/ui/button";
import { getAppContext } from "@/lib/app/context";
import { loadSettingsData } from "./data";

export const metadata: Metadata = { title: "Settings · HOA Bud" };

export default async function SettingsPage({
  searchParams
}: {
  searchParams: Promise<{ tab?: string | string[]; billing?: string | string[] }>;
}) {
  const [params, context] = await Promise.all([searchParams, getAppContext()]);
  const { workspace, user, canManage } = context;

  if (!canManage) {
    return (
      <>
        <PageHeader title="Settings" subtitle={workspace.name} />
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex max-w-md flex-col items-center gap-3 text-center">
            <div className="mb-2 w-32">
              <Bud mood="shy" sticker className="w-full" />
            </div>
            <h2 className="text-balance text-3xl leading-none font-black tracking-[-0.035em]">
              Only admins can change settings
            </h2>
            <p className="max-w-[44ch] text-base text-muted-foreground">
              Ask an owner or admin of {workspace.name} if you need a community, teammate or plan change.
            </p>
            <Button asChild className="mt-2">
              <Link href="/chat">Back to chat</Link>
            </Button>
          </div>
        </div>
      </>
    );
  }

  const data = await loadSettingsData(workspace.id);
  const tab = isSettingsTab(params.tab) ? params.tab : "general";
  const billingReturn = params.billing === "success" || params.billing === "cancelled" ? params.billing : null;

  return (
    <>
      <PageHeader title="Settings" subtitle={workspace.name} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1060px] px-3.5 py-5 pb-12 sm:px-7 sm:py-7">
          <SettingsTabs
            initialTab={tab}
            billingReturn={billingReturn}
            workspace={workspace}
            currentUserId={user.id}
            {...data}
          />
        </div>
      </div>
    </>
  );
}
