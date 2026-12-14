import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";
import type { AccessState } from "@/lib/billing/plans";

/** App-shell notice when the trial is ending soon or has ended (read-only). */
export function TrialBanner({ access, canManage }: { access: AccessState; canManage: boolean }) {
  if (access.kind === "expired") {
    return (
      <div
        role="status"
        className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm"
      >
        <AlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
        <span className="font-medium">Your trial ended — choose a plan.</span>
        <span className="text-muted-foreground">
          Chats and documents stay readable; new questions, uploads and invites are paused.
        </span>
        {canManage ? (
          <Link href="/settings?tab=billing" className="ml-auto font-medium text-primary underline-offset-4 hover:underline">
            Choose a plan
          </Link>
        ) : (
          <span className="ml-auto text-muted-foreground">Ask a workspace admin to choose a plan.</span>
        )}
      </div>
    );
  }

  if (access.kind === "trial" && access.daysLeft <= 3) {
    return (
      <div role="status" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/60 px-4 py-2 text-sm">
        <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>
          {access.daysLeft === 1 ? "1 day" : `${access.daysLeft} days`} left in your free trial.
        </span>
        {canManage ? (
          <Link href="/settings?tab=billing" className="ml-auto font-medium text-primary underline-offset-4 hover:underline">
            Choose a plan
          </Link>
        ) : null}
      </div>
    );
  }

  return null;
}
