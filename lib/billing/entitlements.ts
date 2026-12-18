import "server-only";
import { env, stripePriceCatalog } from "@/lib/env";
import {
  checkLimit,
  checkOcrLimit,
  formatDocumentOcrLimitMessage,
  MAX_OCR_PAGES_PER_DOCUMENT,
  PLANS,
  resolveAccess,
  type AccessState,
  type PlanLimits,
  type Resource,
  type Usage
} from "@/lib/billing/plans";
import type { createSupabaseAdminClient } from "@/lib/supabase/server";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

export type Entitlements = {
  access: AccessState;
  /** Display name: "Trial", "Trial ended" or the plan name. */
  planName: string;
  billingStatus: string | null;
  limits: PlanLimits;
  usage: Usage;
  /** True when the trial ended without a subscription: nothing new can be created. */
  readOnly: boolean;
};

function startOfMonthUtc(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

function planName(access: AccessState) {
  if (access.kind === "subscribed") return PLANS[access.plan].name;
  return access.kind === "trial" ? "Trial" : "Trial ended";
}

/**
 * Trial or subscription state only (two small reads): used by the app shell
 * banner on every page. Call only after authorizing the user for `orgId`.
 */
export async function getWorkspaceAccess(admin: AdminClient, orgId: string, now = new Date()) {
  const [organization, billing] = await Promise.all([
    admin.from("organizations").select("created_at").eq("id", orgId).single(),
    admin.from("billing_customers").select("status, plan, stripe_price_id").eq("org_id", orgId).maybeSingle()
  ]);

  const billingStatus = billing.data?.status ?? null;
  const access = resolveAccess({
    billingStatus,
    plan: billing.data?.plan,
    priceId: billing.data?.stripe_price_id,
    catalog: stripePriceCatalog(),
    orgCreatedAt: new Date(organization.data?.created_at ?? now.toISOString()),
    trialDays: env.HOABUD_TRIAL_DAYS,
    now
  });
  return { access, billingStatus };
}

function isMissingTableError(error: { code?: string | null; message?: string | null } | null | undefined) {
  if (!error) return false;
  if (error.code === "PGRST205" || error.code === "42P01") return true;
  const message = (error.message ?? "").toLowerCase();
  return message.includes("does not exist") || message.includes("could not find the table");
}

/**
 * Plan, trial state and pooled usage for a workspace. Uses the service-role
 * client, so call it only after authorizing the user for `orgId`.
 */
export async function getEntitlements(admin: AdminClient, orgId: string): Promise<Entitlements> {
  const now = new Date();
  const { access, billingStatus } = await getWorkspaceAccess(admin, orgId, now);
  const monthStart = access.kind === "subscribed" ? startOfMonthUtc(now) : null;

  // Paid plans count AI questions per calendar month; the trial counts every question asked.
  let questionsQuery = admin
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .eq("role", "user");
  if (monthStart) questionsQuery = questionsQuery.gte("created_at", monthStart);

  // Also meter non-escalated resident portal answers and drafted homeowner inbox replies.
  let portalQuestionsQuery = admin
    .from("resident_portal_logs" as never)
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .eq("escalated", false);
  if (monthStart) portalQuestionsQuery = portalQuestionsQuery.gte("created_at", monthStart);

  let inboxDraftsQuery = admin
    .from("resident_inquiries" as never)
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .not("ai_draft_body", "is", null);
  if (monthStart) inboxDraftsQuery = inboxDraftsQuery.gte("created_at", monthStart);

  const [communities, members, invitations, documents, questions, portalQuestions, inboxDrafts] =
    await Promise.all([
      admin
        .from("properties")
        .select("id", { count: "exact", head: true })
        .eq("org_id", orgId)
        .neq("status", "archived"),
      admin.from("memberships").select("user_id", { count: "exact", head: true }).eq("org_id", orgId),
      admin
        .from("membership_invitations")
        .select("id", { count: "exact", head: true })
        .eq("org_id", orgId)
        .is("accepted_at", null)
        .is("revoked_at", null)
        .gt("expires_at", now.toISOString()),
      admin
        .from("documents")
        .select("id", { count: "exact", head: true })
        .eq("org_id", orgId)
        // In-flight uploads count for an hour so parallel requests can't exceed the limit.
        .or(`status.neq.uploading,created_at.gt.${new Date(now.getTime() - 60 * 60 * 1000).toISOString()}`),
      questionsQuery,
      portalQuestionsQuery,
      inboxDraftsQuery
    ]);

  if (portalQuestions.error && !isMissingTableError(portalQuestions.error)) {
    console.warn("[entitlements] failed to count resident_portal_logs:", portalQuestions.error.message);
  }
  if (inboxDrafts.error && !isMissingTableError(inboxDrafts.error)) {
    console.warn("[entitlements] failed to count resident_inquiries:", inboxDrafts.error.message);
  }

  const totalQuestions =
    (questions.count ?? 0) +
    (portalQuestions.error ? 0 : (portalQuestions.count ?? 0)) +
    (inboxDrafts.error ? 0 : (inboxDrafts.count ?? 0));

  return {
    access,
    planName: planName(access),
    billingStatus,
    limits: access.limits,
    readOnly: access.kind === "expired",
    usage: {
      communities: communities.count ?? 0,
      // Pending invitations hold a seat until they are accepted, revoked or expire.
      seats: (members.count ?? 0) + (invitations.count ?? 0),
      documents: documents.count ?? 0,
      questions: totalQuestions
    }
  };
}

export type LimitCheck =
  | { ok: true; entitlements: Entitlements }
  | { ok: false; reason: string; trialEnded: boolean; entitlements: Entitlements };

/** Loads entitlements and checks whether `adding` more of `resource` fits the plan. */
export async function checkAllowance(
  admin: AdminClient,
  orgId: string,
  resource: Resource,
  { adding = 1, usageOverride }: { adding?: number; usageOverride?: Partial<Usage> } = {}
): Promise<LimitCheck> {
  const entitlements = await getEntitlements(admin, orgId);
  const usage = { ...entitlements.usage, ...usageOverride };
  const result = checkLimit(entitlements.access, usage, resource, adding);
  return result.ok ? { ok: true, entitlements } : { ...result, entitlements };
}

export function checkCanAsk(admin: AdminClient, orgId: string) {
  return checkAllowance(admin, orgId, "questions");
}

export function checkCanUpload(admin: AdminClient, orgId: string) {
  return checkAllowance(admin, orgId, "documents");
}

function parseOcrPages(metadata: unknown): number {
  if (!metadata || typeof metadata !== "object") return 0;
  const raw = Number((metadata as { ocr_pages?: unknown }).ocr_pages);
  return Number.isFinite(raw) && raw > 0 ? Math.trunc(raw) : 0;
}

/** Total scanned pages already OCR'd across the workspace's documents. */
export async function getWorkspaceOcrPagesUsed(
  admin: AdminClient,
  orgId: string,
  excludeDocumentId?: string
): Promise<number> {
  let query = admin.from("documents").select("metadata").eq("org_id", orgId);
  if (excludeDocumentId) {
    query = query.neq("id", excludeDocumentId);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error(`Could not verify workspace OCR usage: ${error.message}`);
  }
  return (data ?? []).reduce((sum, row) => sum + parseOcrPages(row.metadata), 0);
}

/** Checks per-document and workspace OCR page caps before calling an OCR provider. */
export async function checkCanOcr(
  admin: AdminClient,
  orgId: string,
  documentOcrPages: number,
  excludeDocumentId?: string
): Promise<{ ok: true } | { ok: false; reason: string; trialEnded: boolean }> {
  if (documentOcrPages <= 0) return { ok: true };

  if (documentOcrPages > MAX_OCR_PAGES_PER_DOCUMENT) {
    return {
      ok: false,
      reason: formatDocumentOcrLimitMessage(documentOcrPages),
      trialEnded: false
    };
  }

  const [{ access }, workspaceOcrPagesUsed] = await Promise.all([
    getWorkspaceAccess(admin, orgId),
    getWorkspaceOcrPagesUsed(admin, orgId, excludeDocumentId)
  ]);

  return checkOcrLimit({ access, documentOcrPages, workspaceOcrPagesUsed });
}
