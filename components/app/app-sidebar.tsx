"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Building2,
  Check,
  ChevronsUpDown,
  FileText,
  LogOut,
  Monitor,
  Moon,
  MoreHorizontal,
  Pencil,
  Plus,
  Settings,
  SquarePen,
  Sun,
  Trash2
} from "lucide-react";
import { signOut } from "@/app/login/actions";
import { deleteConversation, renameConversation, selectCommunity, selectWorkspace } from "@/app/(app)/actions";
import { useConversations } from "@/components/app/conversations-store";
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
  SidebarRail
} from "@/components/ui/sidebar";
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

// Layout follows the React Bits Pro App UI "app-sidebar-1" pattern (workspace
// header, grouped sections, account footer), built on the shadcn Sidebar.

type AppSidebarProps = {
  email: string;
  workspaces: Workspace[];
  workspace: Workspace;
  communities: Community[];
  community: Community | null;
  canManage: boolean;
};

function initials(text: string) {
  return text
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function CommunitySwitcher({ workspaces, workspace, communities, community, canManage }: Omit<AppSidebarProps, "email">) {
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent" disabled={isPending}>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="size-4" aria-hidden="true" />
          </div>
          <div className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate text-sm font-medium">{community?.name ?? "No community yet"}</span>
            <span className="truncate text-xs text-muted-foreground">{workspace.name}</span>
          </div>
          <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden="true" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-60" align="start">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Communities</DropdownMenuLabel>
        {communities.map((item) => (
          <DropdownMenuItem
            key={item.id}
            onSelect={() => startTransition(() => selectCommunity(item.id))}
            className="gap-2"
          >
            <Building2 className="size-4 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">{item.name}</span>
            {item.id === community?.id ? <Check className="ml-auto size-4" aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
        {canManage ? (
          <DropdownMenuItem asChild className="gap-2">
            <Link href="/settings#communities">
              <Plus className="size-4" aria-hidden="true" />
              Add community
            </Link>
          </DropdownMenuItem>
        ) : null}
        {workspaces.length > 1 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">Workspaces</DropdownMenuLabel>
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
    return <p className="px-2 py-1.5 text-xs text-muted-foreground">Your chats will appear here.</p>;
  }

  return (
    <>
      <SidebarMenu>
        {conversations.map((conversation) => {
          const href = `/chat/${conversation.id}`;
          return (
            <SidebarMenuItem key={conversation.id}>
              <SidebarMenuButton asChild isActive={pathname === href} tooltip={conversation.title}>
                <Link href={href}>
                  <span className="truncate">{conversation.title}</span>
                </Link>
              </SidebarMenuButton>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuAction showOnHover aria-label={`Options for ${conversation.title}`}>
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
          >
            <DialogHeader>
              <DialogTitle>Rename chat</DialogTitle>
            </DialogHeader>
            <Label htmlFor="chat-title" className="sr-only">
              Chat name
            </Label>
            <Input
              id="chat-title"
              className="mt-4"
              value={title}
              maxLength={80}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
            />
            <DialogFooter className="mt-4">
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
              className="bg-destructive text-white hover:bg-destructive/90"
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

function UserMenu({ email }: { email: string }) {
  const { setTheme, theme } = useTheme();
  const themes = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor }
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-medium">
            {initials(email)}
          </div>
          <span className="min-w-0 flex-1 truncate text-left text-sm">{email}</span>
          <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden="true" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Theme</DropdownMenuLabel>
        {themes.map(({ value, label, icon: Icon }) => (
          <DropdownMenuItem key={value} className="gap-2" onSelect={() => setTheme(value)}>
            <Icon className="size-4" aria-hidden="true" />
            {label}
            {theme === value ? <Check className="ml-auto size-4" aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="gap-2" onSelect={() => void signOut()}>
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppSidebar(props: AppSidebarProps) {
  const pathname = usePathname() ?? "";

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 pb-1 pt-1.5 group-data-[collapsible=icon]:hidden">
          <Image src="/assets/hoa-bud-logo.png" alt="" width={24} height={24} className="size-6" />
          <span className="text-sm font-semibold tracking-tight">HOA Bud</span>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <CommunitySwitcher {...props} />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="New chat" isActive={pathname === "/chat"}>
              <Link href="/chat">
                <SquarePen aria-hidden="true" />
                <span>New chat</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Documents" isActive={pathname.startsWith("/documents")}>
              <Link href="/documents">
                <FileText aria-hidden="true" />
                <span>Documents</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Chats</SidebarGroupLabel>
          <SidebarGroupContent>
            <ChatHistory />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {props.canManage ? (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Settings" isActive={pathname.startsWith("/settings")}>
                <Link href="/settings">
                  <Settings aria-hidden="true" />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ) : null}
          <SidebarMenuItem>
            <UserMenu email={props.email} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
