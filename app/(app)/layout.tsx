import { cookies } from "next/headers";
import { AppSidebar } from "@/components/app/app-sidebar";
import { ConversationsProvider } from "@/components/app/conversations-store";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getAppContext } from "@/lib/app/context";

/**
 * Signed-in app shell: ChatGPT/Claude-style sidebar (community switcher, new
 * chat, chat history, documents, settings, account) around the page content.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const context = await getAppContext();
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value !== "false";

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
          {children}
        </SidebarInset>
      </ConversationsProvider>
    </SidebarProvider>
  );
}
