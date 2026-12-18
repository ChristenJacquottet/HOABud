"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BillingSettings } from "./billing-settings";
import { CommunitiesSettings } from "./communities-settings";
import { GeneralSettings } from "./general-settings";
import { ResidentPortalSettings } from "./resident-portal-settings";
import { TeamSettings } from "./team-settings";
import {
  isSettingsTab,
  type SettingsBilling,
  type SettingsCommunity,
  type SettingsInvitation,
  type SettingsMember,
  type SettingsTab,
  type SettingsWorkspace
} from "./types";

const TAB_LABELS: Record<SettingsTab, string> = {
  general: "General",
  communities: "Communities",
  team: "Team",
  billing: "Billing",
  portal: "Resident Portal"
};

type SettingsTabsProps = {
  initialTab: SettingsTab;
  billingReturn: "success" | "cancelled" | null;
  workspace: SettingsWorkspace;
  currentUserId: string;
  communities: SettingsCommunity[];
  members: SettingsMember[];
  invitations: SettingsInvitation[];
  billing: SettingsBilling;
};

/** Tab from `#communities`-style links, else `?tab=`. */
function tabFromLocation(searchParams: URLSearchParams | null): SettingsTab | null {
  const hash = window.location.hash.slice(1);
  if (isSettingsTab(hash)) return hash;
  const param = searchParams?.get("tab");
  return isSettingsTab(param) ? param : null;
}

export function SettingsTabs({
  initialTab,
  billingReturn,
  workspace,
  currentUserId,
  communities,
  members,
  invitations,
  billing
}: SettingsTabsProps) {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const canManage = workspace.role === "owner" || workspace.role === "admin";

  // Follow ?tab= and #hash navigations (e.g. "/settings#communities" from the sidebar).
  // Next creates a new searchParams object on every navigation, hash-only ones included.
  useEffect(() => {
    const next = tabFromLocation(searchParams);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL hash is only readable after mount
    if (next) setTab(next);
  }, [searchParams]);

  useEffect(() => {
    const onHashChange = () => {
      const next = tabFromLocation(null);
      if (next) setTab(next);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const toastedBillingReturn = useRef(false);
  useEffect(() => {
    if (!billingReturn || toastedBillingReturn.current) return;
    toastedBillingReturn.current = true;
    if (billingReturn === "success") toast.success("Subscription started. It can take a moment to show here.");
    else toast("Checkout cancelled. Nothing was charged.");
    const url = new URL(window.location.href);
    url.searchParams.delete("billing");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, [billingReturn]);

  function changeTab(value: string) {
    if (!isSettingsTab(value)) return;
    setTab(value);
    const url = new URL(window.location.href);
    url.hash = "";
    if (value === "general") url.searchParams.delete("tab");
    else url.searchParams.set("tab", value);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  return (
    <Tabs value={tab} onValueChange={changeTab} className="gap-6">
      <TabsList>
        {(Object.keys(TAB_LABELS) as SettingsTab[]).map((value) => (
          <TabsTrigger key={value} value={value}>
            {TAB_LABELS[value]}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="general">
        <GeneralSettings workspace={workspace} />
      </TabsContent>
      <TabsContent value="communities">
        <CommunitiesSettings orgId={workspace.id} communities={communities} />
      </TabsContent>
      <TabsContent value="team">
        <TeamSettings
          workspace={workspace}
          currentUserId={currentUserId}
          members={members}
          invitations={invitations}
        />
      </TabsContent>
      <TabsContent value="billing">
        <BillingSettings orgId={workspace.id} workspaceName={workspace.name} billing={billing} />
      </TabsContent>
      <TabsContent value="portal">
        <ResidentPortalSettings communities={communities} canManage={canManage} />
      </TabsContent>
    </Tabs>
  );
}
