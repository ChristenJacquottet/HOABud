import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

/** "n of N documents" meter for the workspace's plan. */
export function PlanUsage({
  planName,
  used,
  limit,
  workspaceName,
  isFreePlan,
  upgradeLimit,
  canManage
}: {
  planName: string;
  used: number;
  limit: number;
  workspaceName: string;
  isFreePlan: boolean;
  upgradeLimit: number;
  canManage: boolean;
}) {
  const atLimit = used >= limit;
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;

  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <p>
          <span className="font-medium tabular-nums">
            {used} of {limit}
          </span>{" "}
          <span className="text-muted-foreground">documents on the {planName} plan</span>
        </p>
        <p className="text-xs text-muted-foreground">Shared across {workspaceName}</p>
      </div>
      <Progress
        value={percent}
        className={atLimit ? "mt-2.5 [&_[data-slot=progress-indicator]]:bg-destructive" : "mt-2.5"}
        aria-label={`${used} of ${limit} documents used`}
      />
      {atLimit ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {canManage
              ? isFreePlan
                ? `You've reached the ${limit}-document limit. Upgrade to Starter for up to ${upgradeLimit} documents, or delete documents you no longer need.`
                : `You've reached the ${limit}-document limit. Delete documents you no longer need to upload more.`
              : "This workspace has reached its document limit. A workspace admin can upgrade the plan."}
          </p>
          {canManage && isFreePlan ? (
            <Button asChild size="sm" className="shrink-0">
              <Link href="/settings?tab=billing">Upgrade plan</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
