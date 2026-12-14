import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { isSettingsTab } from "@/components/settings/types";
import { Button } from "@/components/ui/button";
import { getAppContext } from "@/lib/app/context";
import { loadSettingsData } from "./data";

export const metadata: Metadata = { title: "Settings · HOA Bud" };

export default async function SettingsPage({
  searchParams
}: {
  searchParams: Promise<{ tab?: string | string[]; billing?: string | string[] }>
}) {
  const [params, context] = await Promise.all([searchParams, getAppContext()]);
  const { workspace, user, canManage } = context;

  if (!canManage) {
    return (
      <>
        <PageHeader title="Settings" />
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-sm text-center">
            <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted">
              <ShieldCheck className="size-5 text-muted-foreground" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-medium">Only admins can change settings</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ask an owner or admin of {workspace.name} if you need a community, teammate or plan change.
            </p>
            <Button asChild className="mt-5">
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
      <PageHeader title="Settings" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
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
