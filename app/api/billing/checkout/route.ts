import { NextResponse } from "next/server";
import { z } from "zod";
import { env, hasStripeConfig, stripePriceCatalog } from "@/lib/env";
import { isBillingInterval, isPaidPlanId } from "@/lib/billing/plans";
import { createStripeClient, isProvisionedBillingStatus } from "@/lib/billing/stripe";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const requestSchema = z.object({
  orgId: z.string().uuid(),
  plan: z.string().refine(isPaidPlanId, "Choose the Board, Portfolio or Firm plan."),
  interval: z.string().refine(isBillingInterval, "Choose monthly or annual billing.")
});

type RawMembership = {
  role: "owner" | "admin" | "member";
  organizations:
    | {
        id: string;
        name: string;
        slug: string;
      }
    | {
        id: string;
        name: string;
        slug: string;
      }[]
    | null;
};

function normalizeOrganization(organizations: RawMembership["organizations"]) {
  return Array.isArray(organizations) ? (organizations[0] ?? null) : organizations;
}

export async function POST(request: Request) {
  if (!hasStripeConfig()) {
    return NextResponse.json(
      { error: "Stripe billing is not configured yet." },
      { status: 503 }
    );
  }

  const payload = requestSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json(
      { error: payload.error.issues[0]?.message ?? "Workspace, plan and billing interval are required." },
      { status: 400 }
    );
  }

  const plan = payload.data.plan;
  const interval = payload.data.interval;
  if (!isPaidPlanId(plan) || !isBillingInterval(interval)) {
    return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
  }
  const priceId = stripePriceCatalog()[plan]?.[interval];
  if (!priceId) {
    return NextResponse.json({ error: "That plan isn't available for checkout yet." }, { status: 503 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("role, organizations(id, name, slug)")
    .eq("org_id", payload.data.orgId)
    .eq("user_id", user.id)
    .single();

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    return NextResponse.json({ error: "Owner or admin access required." }, { status: 403 });
  }

  const organization = normalizeOrganization(
    (membership as unknown as RawMembership).organizations
  );
  const admin = createSupabaseAdminClient();
  const { data: billing } = await admin
    .from("billing_customers")
    .select("stripe_customer_id, stripe_subscription_id, status")
    .eq("org_id", payload.data.orgId)
    .maybeSingle();

  if (isProvisionedBillingStatus(billing?.status) && billing?.stripe_subscription_id) {
    return NextResponse.json(
      { error: "This workspace already has an active subscription." },
      { status: 409 }
    );
  }

  const stripe = createStripeClient();
  const customerId =
    billing?.stripe_customer_id ??
    (
      await stripe.customers.create({
        email: user.email,
        name: organization?.name ?? undefined,
        metadata: {
          org_id: payload.data.orgId,
          user_id: user.id
        }
      })
    ).id;

  await admin.from("billing_customers").upsert(
    {
      org_id: payload.data.orgId,
      stripe_customer_id: customerId,
      status: billing?.status ?? "checkout_started"
    },
    { onConflict: "org_id" }
  );

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: payload.data.orgId,
    line_items: [{ price: priceId, quantity: 1 }],
    allow_promotion_codes: true,
    success_url: `${env.NEXT_PUBLIC_APP_URL}/settings?tab=billing&billing=success`,
    cancel_url: `${env.NEXT_PUBLIC_APP_URL}/settings?tab=billing&billing=cancelled`,
    metadata: {
      org_id: payload.data.orgId,
      user_id: user.id,
      plan,
      interval
    },
    subscription_data: {
      metadata: {
        org_id: payload.data.orgId,
        plan
      }
    }
  });

  return NextResponse.json({ url: session.url });
}
