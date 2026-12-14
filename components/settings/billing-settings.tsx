"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, CreditCard, ExternalLink, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatUsd,
  isPaidPlanId,
  PLAN_ORDER,
  PLANS,
  SALES_EMAIL,
  type BillingInterval,
  type PaidPlanId,
  type PlanDefinition,
  type Resource
} from "@/lib/billing/plans";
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

async function postForRedirect(endpoint: string, body: Record<string, string>) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const payload = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !payload.url) throw new Error(payload.error ?? "Billing request failed.");
  window.location.assign(payload.url);
}

const METERS: { resource: Resource; label: string; hint: (billing: SettingsBilling) => string }[] = [
  { resource: "communities", label: "Communities", hint: () => "Active communities (archived ones don't count)" },
  { resource: "seats", label: "Seats", hint: () => "Teammates plus pending invitations" },
  { resource: "documents", label: "Documents", hint: () => "PDFs across all communities in this workspace" },
  {
    resource: "questions",
    label: "Questions",
    hint: (billing) =>
      billing.state === "subscribed" ? "This month; resets on the 1st (UTC)" : "Total during the trial"
  }
];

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
  const [interval, setBillingInterval] = useState<BillingInterval>(billing.interval ?? "month");
  const subscribed = billing.state === "subscribed";
  const statusLabel = subscribed && billing.status ? (STATUS_LABELS[billing.status] ?? billing.status) : null;

  function run(action: () => Promise<void>) {
    startTransition(async () => {
      try {
        await action();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Billing request failed.");
      }
    });
  }

  const openPortal = () => run(() => postForRedirect("/api/billing/portal", { orgId }));
  const startCheckout = (plan: PaidPlanId) =>
    run(() => postForRedirect("/api/billing/checkout", { orgId, plan, interval }));

  const description =
    billing.state === "trial"
      ? `${workspaceName} is on a free trial: ${billing.trialDaysLeft} ${billing.trialDaysLeft === 1 ? "day" : "days"} left (ends ${billing.trialEndsAt}). Choose a plan any time; no card needed until you do.`
      : billing.state === "expired"
        ? `${workspaceName}'s trial ended on ${billing.trialEndsAt}. Everything stays readable, but new questions, uploads, communities and invites are paused until you choose a plan.`
        : billing.currentPeriodEnd
          ? `${workspaceName} is on ${billing.planName}${billing.interval === "year" ? " (annual)" : ""}. Renews on ${billing.currentPeriodEnd}.`
          : `${workspaceName} is on the ${billing.planName} plan.`;

  return (
    <div className="flex flex-col gap-6">
      <Card className={cn(billing.state === "expired" && "border-destructive/40")}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {subscribed ? `${billing.planName} plan` : billing.planName}
            {billing.state === "trial" ? <Badge variant="secondary">{billing.trialDaysLeft} days left</Badge> : null}
            {billing.state === "expired" ? <Badge variant="destructive">Read-only</Badge> : null}
            {statusLabel ? <Badge variant="secondary">{statusLabel}</Badge> : null}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
          {billing.hasStripeCustomer && billing.stripeConfigured ? (
            <CardAction>
              <Button onClick={openPortal} disabled={pending} variant="outline">
                <ExternalLink aria-hidden="true" />
                {pending ? "Opening…" : "Manage billing"}
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent>
          {!billing.stripeConfigured ? (
            <p className="mb-4 rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
              Billing isn&apos;t connected in this environment yet (Stripe keys are missing), so plans can&apos;t be
              purchased here.
            </p>
          ) : null}
          <div className="rounded-lg border bg-muted/40 p-1">
            <div className="px-3 pt-2 pb-2.5 text-sm font-medium">Usage</div>
            <div className="grid divide-y rounded-md border bg-card sm:grid-cols-2 sm:divide-y-0">
              {METERS.map((meter, index) => (
                <UsageMeter
                  key={meter.resource}
                  label={meter.label}
                  hint={meter.hint(billing)}
                  used={billing.usage[meter.resource]}
                  cap={billing.limits[meter.resource]}
                  className={cn(index >= 2 && "sm:border-t", index % 2 === 1 && "sm:border-l")}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-medium">{subscribed ? "Change plan" : "Choose a plan"}</h2>
          <p className="text-sm text-muted-foreground">Priced by communities. Documents and questions are pooled.</p>
        </div>
        <Tabs value={interval} onValueChange={(value) => setBillingInterval(value as BillingInterval)}>
          <TabsList aria-label="Billing interval">
            <TabsTrigger value="month" className="px-3">
              Monthly
            </TabsTrigger>
            <TabsTrigger value="year" className="gap-1.5 px-3">
              Annual <span className="text-xs text-primary">2 months free</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((planId) => {
          const plan = PLANS[planId];
          const current = subscribed && billing.planId === planId;
          return (
            <PlanCard
              key={planId}
              plan={plan}
              interval={interval}
              current={current}
              footer={
                <PlanAction
                  plan={plan}
                  interval={interval}
                  billing={billing}
                  current={current}
                  pending={pending}
                  onCheckout={startCheckout}
                  onPortal={openPortal}
                />
              }
            />
          );
        })}
      </div>
    </div>
  );
}

function PlanAction({
  plan,
  interval,
  billing,
  current,
  pending,
  onCheckout,
  onPortal
}: {
  plan: PlanDefinition;
  interval: BillingInterval;
  billing: SettingsBilling;
  current: boolean;
  pending: boolean;
  onCheckout: (plan: PaidPlanId) => void;
  onPortal: () => void;
}) {
  if (!plan.selfServe) {
    return (
      <Button asChild variant="outline" className="w-full">
        <a href={`mailto:${SALES_EMAIL}?subject=HOA%20Bud%20Scale%20plan`}>
          <Mail aria-hidden="true" />
          Contact us
        </a>
      </Button>
    );
  }
  if (current) {
    return (
      <Button variant="outline" className="w-full" disabled>
        Current plan
      </Button>
    );
  }
  // Subscribers change plans in the Stripe portal (proration handled there).
  if (billing.state === "subscribed") {
    return (
      <Button variant="outline" className="w-full" onClick={onPortal} disabled={pending || !billing.stripeConfigured}>
        Switch in billing portal
      </Button>
    );
  }
  const available = isPaidPlanId(plan.id) && billing.checkoutAvailable[plan.id][interval];
  return (
    <Button
      className="w-full"
      variant={plan.popular ? "default" : "outline"}
      onClick={() => isPaidPlanId(plan.id) && onCheckout(plan.id)}
      disabled={pending || !available}
    >
      <CreditCard aria-hidden="true" />
      {pending ? "Opening…" : available ? `Choose ${plan.name}` : "Available soon"}
    </Button>
  );
}

function UsageMeter({
  label,
  hint,
  used,
  cap,
  className
}: {
  label: string;
  hint: string;
  used: number;
  cap: number;
  className?: string;
}) {
  const percent = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;
  const state = used >= cap ? "full" : percent >= 80 ? "near" : "ok";
  return (
    <div className={cn("flex flex-col gap-2.5 px-3 py-3", className)}>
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
  plan,
  interval,
  current,
  footer
}: {
  plan: PlanDefinition;
  interval: BillingInterval;
  current: boolean;
  footer: React.ReactNode;
}) {
  const amount = interval === "year" ? plan.annualPrice : plan.monthlyPrice;
  return (
    <Card className={cn(current ? "ring-2 ring-primary" : plan.popular && "ring-1 ring-primary/40")}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {plan.name}
          {current ? <Badge>Current</Badge> : plan.popular ? <Badge variant="secondary">Most popular</Badge> : null}
        </CardTitle>
        <CardDescription className="min-h-[2lh]">{plan.tagline}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <div>
          <div className="text-2xl font-semibold tracking-tight">
            {plan.selfServe ? null : <span className="text-sm font-normal text-muted-foreground">from </span>}
            {formatUsd(amount)}
            <span className="text-sm font-normal text-muted-foreground"> / {interval === "year" ? "year" : "month"}</span>
          </div>
          <div className="h-4 text-xs text-muted-foreground">
            {interval === "year" ? `${formatUsd(Math.round(plan.annualPrice / 12))} / month billed yearly` : null}
          </div>
        </div>
        <ul className="grid gap-2 text-sm">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>{footer}</CardFooter>
    </Card>
  );
}
