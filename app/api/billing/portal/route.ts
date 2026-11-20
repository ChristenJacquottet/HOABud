import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { createStripeClient } from "@/lib/billing/stripe";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const requestSchema = z.object({
  orgId: z.string().uuid()
});

export async function POST(request: Request) {
  if (!env.STRIPE_SECRET_KEY) {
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

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("org_id", payload.data.orgId)
    .eq("user_id", user.id)
    .single();

  if (!membership || !["owner", "admin"].includes(membership.role)) {
    return NextResponse.json({ error: "Owner or admin access required." }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  const { data: billing } = await admin
    .from("billing_customers")
    .select("stripe_customer_id")
    .eq("org_id", payload.data.orgId)
    .maybeSingle();

  if (!billing?.stripe_customer_id) {
    return NextResponse.json({ error: "No Stripe customer found." }, { status: 404 });
  }

  const stripe = createStripeClient();
  const session = await stripe.billingPortal.sessions.create({
    customer: billing.stripe_customer_id,
    return_url: `${env.NEXT_PUBLIC_APP_URL}/dashboard?org=${payload.data.orgId}`
  });

  return NextResponse.json({ url: session.url });
}
