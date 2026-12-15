"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { Check, ChevronDown, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { signOut } from "@/app/login/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getUserInitials } from "@/lib/auth/user-display";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor }
] as const;

export type UserAvatarProps = {
  displayName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "md";
  className?: string;
};

/**
 * Circular Bold Buddy user avatar that renders an OAuth profile photo when
 * available and falls back cleanly to uppercase initials if missing or broken.
 */
export function UserAvatar({
  displayName,
  email,
  avatarUrl,
  size = "md",
  className
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(avatarUrl && failedUrl !== avatarUrl);
  const initials = getUserInitials(displayName, email);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-border bg-[var(--bb-yellow)] font-black text-[#152232]",
        size === "sm" ? "size-8 text-xs" : "size-9 text-sm",
        className
      )}
    >
      {showImage && avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Arbitrary OAuth provider avatar URLs with client-side fallback on load error.
        <img
          src={avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(avatarUrl)}
          className="size-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}

type SidebarAccountTriggerProps = {
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  primaryLabel: string;
  ariaLabel: string;
};

function SidebarAccountTrigger({
  email,
  displayName,
  avatarUrl,
  primaryLabel,
  ariaLabel
}: SidebarAccountTriggerProps) {
  const { isMobile, state } = useSidebar();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            size="lg"
            aria-label={ariaLabel}
            className="min-h-12 px-2 hover:bg-card data-[state=open]:bg-card group-data-[collapsible=icon]:size-9! group-data-[collapsible=icon]:min-h-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
          >
            <UserAvatar
              displayName={displayName}
              email={email}
              avatarUrl={avatarUrl}
              size="md"
              className="group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:text-xs"
            />
            <div className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
              <span className="truncate text-sm font-extrabold">{primaryLabel}</span>
              {displayName && email ? (
                <span className="truncate text-xs font-medium text-muted-foreground">{email}</span>
              ) : null}
            </div>
            <ChevronDown
              className="size-4 shrink-0 text-foreground group-data-[collapsible=icon]:hidden"
              aria-hidden="true"
            />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
      </TooltipTrigger>
      <TooltipContent side="right" align="center" hidden={state !== "collapsed" || isMobile}>
        {primaryLabel}
      </TooltipContent>
    </Tooltip>
  );
}

export type AccountMenuProps = {
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  variant: "sidebar" | "header";
};

/**
 * Unified signed-in account control shared by the app sidebar and the /welcome
 * onboarding header: avatar + name/email trigger with theme switcher and sign-out.
 */
export function AccountMenu({ email, displayName, avatarUrl, variant }: AccountMenuProps) {
  const { setTheme, theme } = useTheme();
  const primaryLabel = displayName || email || "Account";
  const ariaLabel = displayName
    ? `Account menu for ${displayName}`
    : email
      ? `Account menu for ${email}`
      : "Account menu";

  return (
    <DropdownMenu>
      {variant === "sidebar" ? (
        <SidebarAccountTrigger
          email={email}
          displayName={displayName}
          avatarUrl={avatarUrl}
          primaryLabel={primaryLabel}
          ariaLabel={ariaLabel}
        />
      ) : (
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            className="inline-flex min-h-11 max-w-[200px] cursor-pointer items-center gap-2 rounded-lg border-[3px] border-border bg-card px-2.5 py-1.5 text-left text-card-foreground bb-shadow-sm bb-press-sm hover:bg-[var(--bb-yellow)] hover:text-[#152232] focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring data-[state=open]:bg-[var(--bb-yellow)] data-[state=open]:text-[#152232] motion-reduce:transition-none sm:max-w-[260px]"
          >
            <UserAvatar displayName={displayName} email={email} avatarUrl={avatarUrl} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{primaryLabel}</span>
            <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
      )}

      <DropdownMenuContent
        side={variant === "sidebar" ? "top" : "bottom"}
        align={variant === "sidebar" ? "start" : "end"}
        className={
          variant === "sidebar"
            ? "w-(--radix-dropdown-menu-trigger-width) min-w-60"
            : "min-w-60"
        }
      >
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-extrabold text-popover-foreground">{primaryLabel}</p>
          {displayName && email ? (
            <p className="truncate text-xs font-medium text-muted-foreground">{email}</p>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        {THEMES.map(({ value, label, icon: Icon }) => (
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
