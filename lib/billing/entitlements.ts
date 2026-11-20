import { env } from "@/lib/env";
import { isProvisionedBillingStatus } from "@/lib/billing/stripe";
import type { createSupabaseAdminClient } from "@/lib/supabase/server";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

export type PlanId = "free" | "paid";

export type PlanLimits = {
  maxDocuments: number;
  monthlyQuestions: number;
};

export type Entitlements = {
  plan: PlanId;
  billingStatus: string | null;
  limits: PlanLimits;
  usage: {
    documents: number;
    questionsThisMonth: number;
  };
};

export function planLimits(plan: PlanId): PlanLimits {
  return plan === "paid"
    ? {
        maxDocuments: env.HOABUD_PAID_MAX_DOCUMENTS,
        monthlyQuestions: env.HOABUD_PAID_MONTHLY_QUESTIONS
      }
    : {
        maxDocuments: env.HOABUD_FREE_MAX_DOCUMENTS,
        monthlyQuestions: env.HOABUD_FREE_MONTHLY_QUESTIONS
      };
}

function startOfMonthUtc(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export async function getEntitlements(admin: AdminClient, orgId: string): Promise<Entitlements> {
  const [billing, documents, questions] = await Promise.all([
    admin.from("billing_customers").select("status").eq("org_id", orgId).maybeSingle(),
    admin
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("org_id", orgId)
      // In-flight uploads count for an hour so parallel requests can't exceed the limit.
      .or(`status.neq.uploading,created_at.gt.${new Date(Date.now() - 60 * 60 * 1000).toISOString()}`),
    admin
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("org_id", orgId)
      .eq("role", "user")
      .gte("created_at", startOfMonthUtc())
  ]);

  const billingStatus = billing.data?.status ?? null;
  const plan: PlanId = isProvisionedBillingStatus(billingStatus) ? "paid" : "free";

  return {
    plan,
    billingStatus,
    limits: planLimits(plan),
    usage: {
      documents: documents.count ?? 0,
      questionsThisMonth: questions.count ?? 0
    }
  };
}

export type LimitCheck = { ok: true; entitlements: Entitlements } | { ok: false; reason: string };

function upgradeHint(plan: PlanId) {
  return plan === "free" ? " Start a subscription from the dashboard to raise this limit." : "";
}

export async function checkCanAsk(admin: AdminClient, orgId: string): Promise<LimitCheck> {
  const entitlements = await getEntitlements(admin, orgId);
  const { usage, limits, plan } = entitlements;

  if (usage.questionsThisMonth >= limits.monthlyQuestions) {
    return {
      ok: false,
      reason: `This workspace has used its ${limits.monthlyQuestions} questions for the month.${upgradeHint(plan)}`
    };
  }

  return { ok: true, entitlements };
}

export async function checkCanUpload(admin: AdminClient, orgId: string): Promise<LimitCheck> {
  const entitlements = await getEntitlements(admin, orgId);
  const { usage, limits, plan } = entitlements;

  if (usage.documents >= limits.maxDocuments) {
    return {
      ok: false,
      reason: `This workspace has reached its ${limits.maxDocuments}-document limit.${upgradeHint(plan)}`
    };
  }

  return { ok: true, entitlements };
}
