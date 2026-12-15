import type { ReactNode } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";

/** Top bar used by every page inside the Bold Buddy app shell. */
export function PageHeader({
  title,
  subtitle,
  children
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex min-h-[60px] shrink-0 items-center gap-3 border-b-[4px] border-border bg-background px-3 py-2 sm:px-5">
      <SidebarTrigger className="shrink-0" />
      <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
        <h1 className="truncate text-lg font-black tracking-[-0.03em] sm:text-[22px]">{title}</h1>
        {subtitle ? (
          <span className="hidden truncate text-[15px] font-bold text-muted-foreground sm:inline">{subtitle}</span>
        ) : null}
      </div>
      {children ? <div className="flex shrink-0 items-center gap-2">{children}</div> : null}
    </header>
  );
}
