"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Check, CreditCard, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { SettingsBilling } from "./types";

const number = new Intl.NumberFormat("en-US");

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  trialing: "Trialing",
  past_due: "Past due",
  unpaid: "Unpaid",
  canceled: "Canceled",
  incomplete: "Incomplete",
  incomplete_expired: "Expired",
  paused: "Paused",
  checkout_started: "Checkout not finished"
};

async function startBillingFlow(endpoint: string, orgId: string) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orgId })
  });
  const payload = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !payload.url) throw new Error(payload.error ?? "Billing request failed.");
  window.location.assign(payload.url);
}

export function BillingSettings({
  orgId,
  workspaceName,
  billing
}: {
  orgId: string;
  workspaceName: string;
  billing: SettingsBilling;
}) {
  const [pending, startTransition] = useTransition();
  const isPaid = billing.plan === "paid";
  // An existing Stripe customer manages its subscription in the portal; otherwise start checkout.
  const usePortal = isPaid || billing.hasStripeCustomer;
  const actionLabel = usePortal ? "Manage billing" : "Start subscription";
  const endpoint = usePortal ? "/api/billing/portal" : "/api/billing/checkout";
  const statusLabel = billing.status ? (STATUS_LABELS[billing.status] ?? billing.status) : null;

  function openBilling() {
    startTransition(async () => {
      try {
        await startBillingFlow(endpoint, orgId);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Billing request failed.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {isPaid ? "Starter plan" : "Free plan"}
            {statusLabel ? (
              <Badge variant={billing.active ? "secondary" : "outline"}>{statusLabel}</Badge>
            ) : null}
          </CardTitle>
          <CardDescription>
            {isPaid
              ? billing.currentPeriodEnd
                ? `${workspaceName} renews on ${billing.currentPeriodEnd}.`
                : `${workspaceName} is subscribed to Starter.`
              : `${workspaceName} is on the free plan. No card on file.`}
          </CardDescription>
          <CardAction>
            <Button
              onClick={openBilling}
              disabled={!billing.stripeConfigured || pending}
              variant={usePortal ? "outline" : "default"}
            >
              {usePortal ? <ExternalLink aria-hidden="true" /> : <CreditCard aria-hidden="true" />}
              {pending ? "Opening…" : actionLabel}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {!billing.stripeConfigured ? (
            <p className="mb-4 rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
              Billing isn&apos;t connected in this environment yet (Stripe keys are missing), so subscriptions can&apos;t
              be started here. Your free plan keeps working.
            </p>
          ) : null}
          <div className="rounded-lg border bg-muted/40 p-1">
            <div className="px-3 pt-2 pb-2.5">
              <div className="text-sm font-medium">Usage</div>
              <div className="text-xs text-muted-foreground">Question counts reset on the 1st of each month (UTC).</div>
            </div>
            <div className="divide-y rounded-md border bg-card">
              <UsageMeter
                label="Documents"
                hint="Across all communities in this workspace"
                used={billing.usage.documents}
                cap={billing.limits.maxDocuments}
              />
              <UsageMeter
                label="Questions this month"
                hint="Every question anyone on the team asks"
                used={billing.usage.questionsThisMonth}
                cap={billing.limits.monthlyQuestions}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <PlanCard
          name="Free"
          price="$0"
          description="Try HOA Bud with one community’s core documents."
          current={!isPaid}
          features={[
            `${number.format(billing.plans.free.maxDocuments)} documents`,
            `${number.format(billing.plans.free.monthlyQuestions)} questions / month`,
            "Unlimited teammates",
            "No card required"
          ]}
        />
        <PlanCard
          name="Starter"
          // TODO(pricing): replace with the launch price once it is set.
          price="Set at launch"
          description="For management companies running several communities."
          current={isPaid}
          features={[
            `${number.format(billing.plans.starter.maxDocuments)} documents`,
            `${number.format(billing.plans.starter.monthlyQuestions)} questions / month`,
            "Unlimited teammates",
            "Billing portal and invoices"
          ]}
          footer={
            !isPaid ? (
              <Button className="w-full" onClick={openBilling} disabled={!billing.stripeConfigured || pending}>
                {pending ? "Opening…" : billing.stripeConfigured ? actionLabel : "Available soon"}
              </Button>
            ) : null
          }
        />
      </div>
    </div>
  );
}

function UsageMeter({ label, hint, used, cap }: { label: string; hint: string; used: number; cap: number }) {
  const percent = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;
  const state = used >= cap ? "full" : percent >= 80 ? "near" : "ok";
  return (
    <div className="flex flex-col gap-2.5 px-3 py-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-medium">{label}</div>
          <div className="text-xs text-muted-foreground">{hint}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-sm tabular-nums">
            {number.format(used)} <span className="text-muted-foreground">/ {number.format(cap)}</span>
          </div>
          <div
            className={cn(
              "text-xs",
              state === "full" ? "text-destructive" : state === "near" ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {state === "full" ? "Limit reached" : state === "near" ? "Near limit" : `${percent}% used`}
          </div>
        </div>
      </div>
      <Progress
        value={percent}
        aria-label={`${label}: ${used} of ${cap}`}
        className={cn(state === "full" && "[&>[data-slot=progress-indicator]]:bg-destructive")}
      />
    </div>
  );
}

function PlanCard({
  name,
  price,
  description,
  features,
  current,
  footer
}: {
  name: string;
  price: string;
  description: string;
  features: string[];
  current: boolean;
  footer?: React.ReactNode;
}) {
  return (
    <Card className={cn(current && "ring-2 ring-primary")}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {name}
          {current ? <Badge>Current plan</Badge> : null}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="text-2xl font-semibold tracking-tight">
          {price}
          {price.startsWith("$") ? <span className="text-sm font-normal text-muted-foreground"> / month</span> : null}
        </div>
        <ul className="grid gap-2 text-sm">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-2">
              <Check className="size-4 text-primary" aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>
      </CardContent>
      {footer ? <CardFooter>{footer}</CardFooter> : null}
    </Card>
  );
}
