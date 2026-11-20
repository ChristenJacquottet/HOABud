import Stripe from "stripe";
import { env } from "@/lib/env";

export function createStripeClient() {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }

  return new Stripe(env.STRIPE_SECRET_KEY);
}

export function stripeId(
  value:
    | string
    | { id?: string; deleted?: boolean | void }
    | null
    | undefined
) {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (value.deleted) return null;
  return value.id ?? null;
}

export function subscriptionPriceId(subscription: Stripe.Subscription) {
  return subscription.items.data[0]?.price.id ?? null;
}

export function subscriptionPeriodEnd(subscription: Stripe.Subscription) {
  const periodEnd =
    subscription.items.data[0]?.current_period_end ??
    subscription.ended_at ??
    subscription.cancel_at;

  return periodEnd ? new Date(periodEnd * 1000).toISOString() : null;
}

export function isProvisionedBillingStatus(status: string | null | undefined) {
  return status === "active" || status === "trialing";
}
