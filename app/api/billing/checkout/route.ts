import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { createStripeClient, isProvisionedBillingStatus } from "@/lib/billing/stripe";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const requestSchema = z.object({
  orgId: z.string().uuid()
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
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_PRICE_ID_STARTER) {
    return NextResponse.json(
      { error: "Stripe billing is not configured yet." },
      { status: 503 }
    );
  }

  const payload = requestSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "Organization is required." }, { status: 400 });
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
    line_items: [{ price: env.STRIPE_PRICE_ID_STARTER, quantity: 1 }],
    allow_promotion_codes: true,
    success_url: `${env.NEXT_PUBLIC_APP_URL}/dashboard?billing=success&org=${payload.data.orgId}`,
    cancel_url: `${env.NEXT_PUBLIC_APP_URL}/dashboard?billing=cancelled&org=${payload.data.orgId}`,
    metadata: {
      org_id: payload.data.orgId,
      user_id: user.id
    },
    subscription_data: {
      metadata: {
        org_id: payload.data.orgId
      }
    }
  });

  return NextResponse.json({ url: session.url });
}
