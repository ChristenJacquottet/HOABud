import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

/** "n of N documents" Bold Buddy meter for the workspace's plan or trial. */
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
    <Card className="gap-2.5 px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[15px]">
        <p>
          <b className="font-black tabular-nums">
            {used} of {limit}
          </b>{" "}
          <span className="text-muted-foreground">documents {readOnly ? "(trial ended)" : scope}</span>
        </p>
        <small className="text-sm text-muted-foreground">Shared across {workspaceName}</small>
      </div>
      <Progress
        value={percent}
        className={atLimit ? "[&_[data-slot=progress-indicator]]:bg-destructive" : undefined}
        aria-label={`${used} of ${limit} documents used`}
      />
      {blocked ? (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-border pt-3 text-sm font-bold">
          <p className="max-w-[60ch]">
            {readOnly
              ? canManage
                ? "Your trial ended. Choose a plan to upload more documents. Everything you uploaded stays available."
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
    </Card>
  );
}
