import Link from "next/link";
import type { AccessState } from "@/lib/billing/plans";

/** App-shell Bold Buddy notice when the trial is ending soon (yellow) or has ended (solid ink, no red). */
export function TrialBanner({ access, canManage }: { access: AccessState; canManage: boolean }) {
  if (access.kind === "expired") {
    return (
      <div
        role="status"
        className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b-[3px] border-border bg-destructive px-4 py-2 text-sm text-destructive-foreground sm:px-5 sm:text-[15px]"
      >
        <p className="mr-auto">
          <b className="font-extrabold">Your trial ended. Choose a plan.</b>{" "}
          <span>Chats and documents stay readable; new questions, uploads and invites are paused.</span>
        </p>
        {canManage ? (
          <Link
            href="/settings?tab=billing"
            className="font-extrabold text-[var(--bb-yellow)] underline decoration-2 underline-offset-3 dark:text-[#152232]"
          >
            Choose a plan
          </Link>
        ) : (
          <span className="font-bold opacity-85">Ask a workspace admin to choose a plan.</span>
        )}
      </div>
    );
  }

  if (access.kind === "trial" && access.daysLeft <= 3) {
    return (
      <div
        role="status"
        className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b-[3px] border-border bg-[var(--bb-yellow)] px-4 py-2 text-sm text-[#152232] sm:px-5 sm:text-[15px]"
      >
        <p className="mr-auto font-extrabold">
          {access.daysLeft === 1 ? "1 day" : `${access.daysLeft} days`} left in your free trial.
        </p>
        {canManage ? (
          <Link
            href="/settings?tab=billing"
            className="font-extrabold text-[#152232] underline decoration-2 underline-offset-3"
          >
            Choose a plan
          </Link>
        ) : null}
      </div>
    );
  }

  return null;
}
