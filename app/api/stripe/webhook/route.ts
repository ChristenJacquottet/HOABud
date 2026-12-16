import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { env, stripePriceCatalog } from "@/lib/env";
import { isPlanId, planForPriceId } from "@/lib/billing/plans";
import {
  createStripeClient,
  stripeId,
  subscriptionPeriodEnd,
  subscriptionPriceId
} from "@/lib/billing/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

export const runtime = "nodejs";

type SupabaseAdminClient = ReturnType<typeof createSupabaseAdminClient>;

async function recordBillingEvent({
  admin,
  event
}: {
  admin: SupabaseAdminClient;
  event: Stripe.Event;
}): Promise<{ duplicate: boolean }> {
  const { data, error } = await admin
    .from("billing_events")
    .upsert(
      {
        provider: "stripe",
        event_id: event.id,
        event_type: event.type,
        payload: event as unknown as NonNullable<Json>
      },
      { onConflict: "event_id", ignoreDuplicates: true }
    )
    .select("event_id");

  if (error) {
    throw new Error(error.message);
  }

  return { duplicate: !data || data.length === 0 };
}

async function orgIdFromCustomer({
  admin,
  customerId
}: {
  admin: SupabaseAdminClient;
  customerId: string | null;
}) {
  if (!customerId) return null;

  const { data } = await admin
    .from("billing_customers")
    .select("org_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();

  return data?.org_id ?? null;
}

async function syncSubscription({
  admin,
  subscription,
  fallbackOrgId
}: {
  admin: SupabaseAdminClient;
  subscription: Stripe.Subscription;
  fallbackOrgId?: string | null;
}) {
  const customerId = stripeId(subscription.customer);
  const orgId =
    subscription.metadata.org_id ??
    fallbackOrgId ??
    (await orgIdFromCustomer({ admin, customerId }));

  if (!orgId || !customerId) {
    return;
  }

  // The plan comes from the price actually billed, not from client-supplied metadata.
  const priceId = subscriptionPriceId(subscription);
  const priced = planForPriceId(priceId, stripePriceCatalog());
  const { data: existing } = await admin
    .from("billing_customers")
    .select("plan, billing_interval")
    .eq("org_id", orgId)
    .maybeSingle();

  const { error } = await admin.from("billing_customers").upsert(
    {
      org_id: orgId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      stripe_price_id: priceId,
      // Unknown prices keep the stored plan (e.g. a manually set "scale").
      plan: priced?.plan ?? (isPlanId(existing?.plan) ? existing.plan : null),
      billing_interval: priced?.interval ?? existing?.billing_interval ?? null,
      status: subscription.status,
      current_period_end: subscriptionPeriodEnd(subscription)
    },
    { onConflict: "org_id" }
  );

  if (error) {
    throw new Error(error.message);
  }
}

async function syncCheckoutSession({
  admin,
  stripe,
  session
}: {
  admin: SupabaseAdminClient;
  stripe: Stripe;
  session: Stripe.Checkout.Session;
}) {
  const orgId = session.metadata?.org_id ?? session.client_reference_id;
  const customerId = stripeId(session.customer);
  const subscriptionId = stripeId(session.subscription);

  if (!orgId || !customerId) {
    return;
  }

  if (subscriptionId) {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    await syncSubscription({ admin, subscription, fallbackOrgId: orgId });
    return;
  }

  const { error } = await admin.from("billing_customers").upsert(
    {
      org_id: orgId,
      stripe_customer_id: customerId,
      status: "checkout_completed"
    },
    { onConflict: "org_id" }
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function POST(request: Request) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  }

  const stripe = createStripeClient();
  const signature = (await headers()).get("stripe-signature");
  const body = await request.text();

  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error("[stripe/webhook] invalid signature", error);
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  try {
    const { duplicate } = await recordBillingEvent({ admin, event });
    if (duplicate) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    switch (event.type) {
      case "checkout.session.completed":
        await syncCheckoutSession({
          admin,
          stripe,
          session: event.data.object as Stripe.Checkout.Session
        });
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const eventSubscription = event.data.object as Stripe.Subscription;
        // Fetch live canonical subscription state so out-of-order events cannot overwrite newer state.
        const latestSubscription = await stripe.subscriptions
          .retrieve(eventSubscription.id)
          .catch(() => eventSubscription);
        await syncSubscription({
          admin,
          subscription: latestSubscription
        });
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error("[stripe/webhook] handler failed", error);
    return NextResponse.json({ error: "Stripe webhook handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
