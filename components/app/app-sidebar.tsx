"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Check,
  ChevronDown,
  FileText,
  Home,
  Inbox,
  MoreHorizontal,
  Pencil,
  Plus,
  Settings,
  SquarePen,
  Trash2
} from "lucide-react";
import { deleteConversation, renameConversation, selectCommunity, selectWorkspace } from "@/app/(app)/actions";
import { AccountMenu } from "@/components/app/account-menu";
import { useConversations } from "@/components/app/conversations-store";
import { Bud } from "@/components/bud";
import { Logo } from "@/components/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Community, ConversationSummary, Workspace } from "@/lib/app/context";

type AppSidebarProps = {
  email: string;
  displayName: string | null;
  avatarUrl?: string | null;
  workspaces: Workspace[];
  workspace: Workspace;
  communities: Community[];
  community: Community | null;
  documentCount: number;
  canManage: boolean;
};

function initials(text: string) {
  const parts = text.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return text.slice(0, 2).toUpperCase() || "HB";
}

function CommunitySwitcher({
  workspaces,
  workspace,
  communities,
  community,
  canManage
}: Pick<AppSidebarProps, "workspaces" | "workspace" | "communities" | "community" | "canManage">) {
  const [isPending, startTransition] = useTransition();
  const { isMobile, state } = useSidebar();
  const communityLabel = community?.name ?? workspace.name;

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              variant="outline"
              aria-label={`Switch community (${communityLabel})`}
              className="h-auto min-h-14 border-[3px] border-border bg-card px-2.5 py-2 text-card-foreground bb-shadow-sm hover:bg-card data-[state=open]:bg-card group-data-[collapsible=icon]:size-9! group-data-[collapsible=icon]:min-h-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:shadow-none"
              disabled={isPending}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] text-xs font-black text-[#152232] group-data-[collapsible=icon]:size-8">
                {initials(communityLabel)}
              </span>
              <div className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate text-[15px] font-extrabold">{community?.name ?? "No community yet"}</span>
                <span className="truncate text-xs font-medium text-muted-foreground">{workspace.name}</span>
              </div>
              <ChevronDown
                className="size-4 shrink-0 text-foreground group-data-[collapsible=icon]:hidden"
                aria-hidden="true"
              />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="right" align="center" hidden={state !== "collapsed" || isMobile}>
          {communityLabel}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-60" align="start">
        <DropdownMenuLabel>Communities</DropdownMenuLabel>
        {communities.map((item) => (
          <DropdownMenuItem
            key={item.id}
            onSelect={() => startTransition(() => selectCommunity(item.id))}
            className="gap-2.5"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-[5px] border-2 border-border bg-[var(--bb-yellow)] text-[11px] font-black text-[#152232]">
              {initials(item.name)}
            </span>
            <span className="truncate">{item.name}</span>
            {item.id === community?.id ? <Check className="ml-auto size-4" aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
        {canManage ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="gap-2">
              <Link href="/settings#communities">
                <Plus className="size-4" aria-hidden="true" />
                Add community
              </Link>
            </DropdownMenuItem>
          </>
        ) : null}
        {workspaces.length > 1 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            {workspaces.map((item) => (
              <DropdownMenuItem key={item.id} onSelect={() => startTransition(() => selectWorkspace(item.id))}>
                <span className="truncate">{item.name}</span>
                {item.id === workspace.id ? <Check className="ml-auto size-4" aria-hidden="true" /> : null}
              </DropdownMenuItem>
            ))}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ChatHistory() {
  const pathname = usePathname();
  const { conversations, remove, rename } = useConversations();
  const [renaming, setRenaming] = useState<ConversationSummary | null>(null);
  const [deleting, setDeleting] = useState<ConversationSummary | null>(null);
  const [title, setTitle] = useState("");

  if (!conversations.length) {
    return <p className="px-3 py-1.5 text-sm text-muted-foreground">Your chats will appear here.</p>;
  }

  return (
    <>
      <SidebarMenu className="gap-0.5">
        {conversations.map((conversation) => {
          const href = `/chat/${conversation.id}`;
          return (
            <SidebarMenuItem key={conversation.id}>
              <SidebarMenuButton asChild size="sm" isActive={pathname === href} tooltip={conversation.title}>
                <Link href={href}>
                  <span className="truncate">{conversation.title}</span>
                </Link>
              </SidebarMenuButton>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuAction
                    showOnHover
                    aria-label={`Options for ${conversation.title}`}
                    className="top-1.5 right-1 size-7 rounded-[6px] hover:bg-card"
                  >
                    <MoreHorizontal />
                  </SidebarMenuAction>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="start">
                  <DropdownMenuItem
                    className="gap-2"
                    onSelect={() => {
                      setTitle(conversation.title);
                      setRenaming(conversation);
                    }}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" className="gap-2" onSelect={() => setDeleting(conversation)}>
                    <Trash2 className="size-4" aria-hidden="true" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>

      <Dialog open={Boolean(renaming)} onOpenChange={(open) => !open && setRenaming(null)}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const next = title.trim();
              if (!renaming || !next) return;
              rename(renaming.id, next);
              void renameConversation(renaming.id, next);
              setRenaming(null);
            }}
            className="flex flex-col gap-4"
          >
            <DialogHeader>
              <DialogTitle>Rename chat</DialogTitle>
            </DialogHeader>
            <div>
              <Label htmlFor="chat-title" className="sr-only">
                Chat name
              </Label>
              <Input
                id="chat-title"
                value={title}
                maxLength={80}
                autoFocus
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenaming(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!title.trim()}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.title}&rdquo; and its messages will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                const isOpen = window.location.pathname === `/chat/${deleting.id}`;
                remove(deleting.id);
                void deleteConversation(deleting.id, isOpen);
                setDeleting(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function AppSidebar(props: AppSidebarProps) {
  const pathname = usePathname() ?? "";

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="gap-3.5 px-3 pt-4 pb-2 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-1.5">
        <div className="px-1.5 group-data-[collapsible=icon]:hidden">
          <Logo href="/dashboard" height={38} />
        </div>
        <Link
          href="/dashboard"
          aria-label="HOA Bud home"
          className="hidden size-9 items-center justify-center rounded-lg hover:bg-card focus-visible:outline-[3px] focus-visible:outline-offset-[2px] focus-visible:outline-ring group-data-[collapsible=icon]:flex"
        >
          <Bud mood="logo" className="h-7 w-auto" />
        </Link>
        <SidebarMenu className="gap-1.5 group-data-[collapsible=icon]:items-center">
          <SidebarMenuItem className="mb-1">
            <CommunitySwitcher
              workspaces={props.workspaces}
              workspace={props.workspace}
              communities={props.communities}
              community={props.community}
              canManage={props.canManage}
            />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Home" isActive={pathname === "/dashboard"}>
              <Link href="/dashboard">
                <Home aria-hidden="true" />
                <span className="group-data-[collapsible=icon]:hidden">Home</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Ask Bud" isActive={pathname === "/chat"}>
              <Link href="/chat">
                <SquarePen aria-hidden="true" />
                <span className="group-data-[collapsible=icon]:hidden">Ask Bud</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Inbox" isActive={pathname.startsWith("/inbox")}>
              <Link href="/inbox">
                <Inbox aria-hidden="true" />
                <span className="group-data-[collapsible=icon]:hidden">Inbox</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Documents" isActive={pathname.startsWith("/documents")}>
              <Link href="/documents">
                <FileText aria-hidden="true" />
                <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">Documents</span>
                {props.documentCount > 0 ? (
                  <span className="ml-auto text-xs font-extrabold opacity-80 tabular-nums group-data-[collapsible=icon]:hidden">
                    {props.documentCount}
                  </span>
                ) : null}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Chats</SidebarGroupLabel>
          <SidebarGroupContent>
            <ChatHistory />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-2 px-3 pb-3.5 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-1.5">
        <SidebarMenu className="gap-1.5 group-data-[collapsible=icon]:items-center">
          {props.canManage ? (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Settings" isActive={pathname.startsWith("/settings")}>
                <Link href="/settings">
                  <Settings aria-hidden="true" />
                  <span className="group-data-[collapsible=icon]:hidden">Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ) : null}
          <SidebarMenuItem>
            <AccountMenu
              variant="sidebar"
              email={props.email}
              displayName={props.displayName}
              avatarUrl={props.avatarUrl ?? null}
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
