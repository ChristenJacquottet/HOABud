import { cookies } from "next/headers";
import { AppSidebar } from "@/components/app/app-sidebar";
import { ConversationsProvider } from "@/components/app/conversations-store";
import { TrialBanner } from "@/components/app/trial-banner";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getAppContext } from "@/lib/app/context";
import { getWorkspaceAccess } from "@/lib/billing/entitlements";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Signed-in Bold Buddy app shell: sidebar (community switcher, Home, Ask Bud,
 * Documents, Chats, Settings, account menu) around the page content.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const context = await getAppContext();
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  // The workspace came from the user's own memberships, so the service-role read is scoped.
  const { access } = await getWorkspaceAccess(createSupabaseAdminClient(), context.workspace.id);

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <ConversationsProvider initial={context.conversations}>
        <AppSidebar
          email={context.user.email ?? ""}
          displayName={context.displayName}
          avatarUrl={context.avatarUrl}
          workspaces={context.workspaces}
          workspace={context.workspace}
          communities={context.communities}
          community={context.community}
          documentCount={context.documentCount}
          canManage={context.canManage}
        />
        <SidebarInset className="min-h-0 h-svh overflow-hidden">
          <TrialBanner access={access} canManage={context.canManage} />
          {children}
        </SidebarInset>
      </ConversationsProvider>
    </SidebarProvider>
  );
}
