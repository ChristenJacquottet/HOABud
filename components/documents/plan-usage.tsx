import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

/** "n of N documents" meter for the workspace's plan or trial. */
export function PlanUsage({
  planName,
  used,
  limit,
  workspaceName,
  readOnly,
  canManage
}: {
  planName: string;
  used: number;
  limit: number;
  workspaceName: string;
  /** Trial ended without a subscription. */
  readOnly: boolean;
  canManage: boolean;
}) {
  const atLimit = used >= limit;
  const blocked = atLimit || readOnly;
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const scope = planName === "Trial" ? "during the trial" : `on the ${planName} plan`;

  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <p>
          <span className="font-medium tabular-nums">
            {used} of {limit}
          </span>{" "}
          <span className="text-muted-foreground">documents {readOnly ? "(trial ended)" : scope}</span>
        </p>
        <p className="text-xs text-muted-foreground">Shared across {workspaceName}</p>
      </div>
      <Progress
        value={percent}
        className={atLimit ? "mt-2.5 [&_[data-slot=progress-indicator]]:bg-destructive" : "mt-2.5"}
        aria-label={`${used} of ${limit} documents used`}
      />
      {blocked ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {readOnly
              ? canManage
                ? "Your trial ended — choose a plan to upload more documents. Everything you uploaded stays available."
                : "This workspace's trial ended. A workspace admin can choose a plan."
              : canManage
                ? `You've reached the ${limit}-document limit. Choose a bigger plan, or delete documents you no longer need.`
                : "This workspace has reached its document limit. A workspace admin can upgrade the plan."}
          </p>
          {canManage ? (
            <Button asChild size="sm" className="shrink-0">
              <Link href="/settings?tab=billing">{readOnly ? "Choose a plan" : "Upgrade plan"}</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
