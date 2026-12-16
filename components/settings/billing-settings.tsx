"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CreditCard, ExternalLink, Mail } from "lucide-react";
import { Bud } from "@/components/bud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
  const expired = billing.state === "expired";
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
      : expired
        ? `${workspaceName}'s trial ended on ${billing.trialEndsAt}. Everything stays readable, but new questions, uploads, communities and invites are paused until you choose a plan.`
        : billing.currentPeriodEnd
          ? `${workspaceName} is on ${billing.planName}${billing.interval === "year" ? " (annual)" : ""}. Renews on ${billing.currentPeriodEnd}.`
          : `${workspaceName} is on the ${billing.planName} plan.`;

  return (
    <div className="flex flex-col gap-6">
      <Card className="gap-5 p-5 sm:p-6">
        <div className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[84px_minmax(0,1fr)] sm:gap-5">
          <Bud mood={expired ? "sleep" : "idle"} className="w-full" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-[22px] font-black tracking-[-0.02em]">
                {subscribed ? `${billing.planName} plan` : expired ? "Trial ended" : billing.planName}
              </h3>
              {billing.state === "trial" ? (
                <Badge variant="secondary">
                  <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
                  {billing.trialDaysLeft} {billing.trialDaysLeft === 1 ? "day" : "days"} left
                </Badge>
              ) : null}
              {expired ? (
                <Badge variant="destructive">
                  <span className="size-[7px] rounded-full bg-destructive-foreground" aria-hidden="true" />
                  Read-only
                </Badge>
              ) : null}
              {statusLabel ? (
                <Badge variant="default">
                  <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
                  {statusLabel}
                </Badge>
              ) : null}
              {billing.hasStripeCustomer && billing.stripeConfigured ? (
                <Button onClick={openPortal} disabled={pending} variant="outline" size="sm" className="sm:ml-auto">
                  <ExternalLink aria-hidden="true" />
                  {pending ? "Opening…" : "Manage billing"}
                </Button>
              ) : null}
            </div>
            <p className="mt-1.5 text-[15px] text-muted-foreground">{description}</p>
          </div>
        </div>

        {!billing.stripeConfigured ? (
          <div className="rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-4 py-3 text-sm font-bold text-[#152232]">
            HOA Bud is currently in free early access — no credit card or payment is needed right now. Need higher
            limits or want to reserve a plan? Email{" "}
            <a href={`mailto:${SALES_EMAIL}?subject=HOA%20Bud%20Early%20Access`} className="underline underline-offset-4">
              {SALES_EMAIL}
            </a>
            .
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {METERS.map((meter) => (
            <UsageMeter
              key={meter.resource}
              label={meter.label}
              hint={meter.hint(billing)}
              used={billing.usage[meter.resource]}
              cap={billing.limits[meter.resource]}
            />
          ))}
        </div>
      </Card>

      <div className="mt-1 flex flex-wrap items-end justify-between gap-3.5">
        <div>
          <h3 className="text-[22px] font-black tracking-[-0.02em]">
            {subscribed ? "Change plan" : "Choose a plan"}
          </h3>
          <p className="mt-1 text-[15px] text-muted-foreground">
            Priced by communities. Documents and questions are pooled.
          </p>
        </div>

        {/* Bold Buddy Monthly / Annual segmented control */}
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex overflow-hidden rounded-lg border-[3px] border-border bg-card"
        >
          <button
            type="button"
            aria-pressed={interval === "month"}
            onClick={() => setBillingInterval("month")}
            className={cn(
              "min-h-11 cursor-pointer px-4 text-sm font-extrabold",
              interval === "month" ? "bg-[var(--bb-yellow)] text-[#152232]" : "text-card-foreground hover:bg-muted"
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={interval === "year"}
            onClick={() => setBillingInterval("year")}
            className={cn(
              "min-h-11 cursor-pointer border-l-[3px] border-border px-4 text-sm font-extrabold",
              interval === "year" ? "bg-[var(--bb-yellow)] text-[#152232]" : "text-card-foreground hover:bg-muted"
            )}
          >
            Annual <small className="ml-1 text-xs font-bold opacity-80">2 months free</small>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4.5 sm:grid-cols-2 xl:grid-cols-4">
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
  if (billing.state === "subscribed") {
    return (
      <Button variant="outline" className="w-full" onClick={onPortal} disabled={pending || !billing.stripeConfigured}>
        Switch in billing portal
      </Button>
    );
  }
  const available = isPaidPlanId(plan.id) && billing.checkoutAvailable[plan.id][interval];
  if (!billing.stripeConfigured) {
    return (
      <Button className="w-full" variant="outline" disabled>
        Included in free beta
      </Button>
    );
  }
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

function UsageMeter({ label, hint, used, cap }: { label: string; hint: string; used: number; cap: number }) {
  const percent = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;
  const state = used >= cap ? "full" : percent >= 80 ? "near" : "ok";
  return (
    <div className="rounded-lg border-[3px] border-border bg-background px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <b className="font-extrabold">{label}</b>
        <span className="font-extrabold tabular-nums">
          {number.format(used)} / {number.format(cap)}
        </span>
      </div>
      <Progress
        value={percent}
        aria-label={`${label}: ${used} of ${cap}`}
        className={cn("mt-2.5", state === "full" && "[&_[data-slot=progress-indicator]]:bg-destructive")}
      />
      <small className="mt-2 block text-[13.5px] text-muted-foreground">
        {state === "full" ? "Limit reached" : state === "near" ? "Near limit" : `${percent}% used`} &middot; {hint}
      </small>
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
    <div
      className={cn(
        "relative flex flex-col rounded-lg border-[3px] border-border p-5 bb-shadow",
        plan.popular ? "bg-[var(--bb-yellow)] text-[#152232]" : "bg-card text-card-foreground"
      )}
    >
      {current ? (
        <span className="absolute -top-3.5 right-3.5 rotate-2 rounded-[6px] border-2 border-[#152232] bg-[var(--bb-blue)] px-2 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase text-[#152232] motion-reduce:rotate-0">
          Current
        </span>
      ) : plan.popular ? (
        <span className="absolute -top-3.5 right-3.5 rotate-2 rounded-[6px] border-2 border-[#152232] bg-[var(--bb-green)] px-2 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase text-[#152232] motion-reduce:rotate-0">
          Most popular
        </span>
      ) : null}

      <h4 className="text-2xl font-black tracking-[-0.025em]">{plan.name}</h4>
      <p className={cn("mt-1 text-[14.5px]", plan.popular ? "text-[#152232]/85" : "text-muted-foreground")}>
        {plan.tagline}
      </p>

      <p className="mt-3.5 text-[42px] leading-none font-black tracking-[-0.04em] tabular-nums">
        {!plan.selfServe ? <small className="mr-1 text-[15px] font-bold tracking-normal">from</small> : null}
        {formatUsd(amount)}
        <small className="text-[15px] font-bold tracking-normal">/{interval === "year" ? "yr" : "mo"}</small>
      </p>
      {plan.selfServe && interval === "year" ? (
        <small className={cn("mt-1 text-[13.5px]", plan.popular ? "text-[#152232]/85" : "text-muted-foreground")}>
          {formatUsd(Math.round(plan.annualPrice / 12))}/month billed yearly
        </small>
      ) : null}

      <ul className="my-4 border-t-[3px] border-current pt-3 text-[14.5px] font-bold">
        {plan.features.map((feature) => (
          <li key={feature} className="py-1">
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-auto">{footer}</div>
    </div>
  );
}
