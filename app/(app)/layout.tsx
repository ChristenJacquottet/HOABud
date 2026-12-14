import { cookies } from "next/headers";
import { AppSidebar } from "@/components/app/app-sidebar";
import { ConversationsProvider } from "@/components/app/conversations-store";
import { TrialBanner } from "@/components/app/trial-banner";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getAppContext } from "@/lib/app/context";
import { getWorkspaceAccess } from "@/lib/billing/entitlements";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Signed-in app shell: ChatGPT/Claude-style sidebar (community switcher, new
 * chat, chat history, documents, settings, account) around the page content.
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
          workspaces={context.workspaces}
          workspace={context.workspace}
          communities={context.communities}
          community={context.community}
          canManage={context.canManage}
        />
        <SidebarInset className="min-h-0 overflow-hidden md:peer-data-[variant=inset]:my-2 md:h-[calc(100svh-1rem)]">
          <TrialBanner access={access} canManage={context.canManage} />
          {children}
        </SidebarInset>
      </ConversationsProvider>
    </SidebarProvider>
  );
}
