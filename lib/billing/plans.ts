// Plan catalog and pure entitlement rules. No server-only imports so the
// logic can be unit tested (tests/plans.test.ts) and shared with the UI.

export type PaidPlanId = "board" | "portfolio" | "firm";
export type PlanId = PaidPlanId | "scale";
export type BillingInterval = "month" | "year";

export type PlanLimits = {
  /** Active (non-archived) communities. */
  communities: number;
  /** Members plus pending invitations. */
  seats: number;
  /** Documents across all communities in the workspace. */
  documents: number;
  /** Questions per calendar month (UTC); during the trial, total questions. */
  questions: number;
};

export type PlanDefinition = {
  id: PlanId;
  name: string;
  tagline: string;
  /** USD per month; Scale is "from" this price. */
  monthlyPrice: number;
  /** USD per year (10 × monthly: two months free). */
  annualPrice: number;
  limits: PlanLimits;
  features: string[];
  popular?: boolean;
  /** Scale is invoiced manually, never through checkout. */
  selfServe: boolean;
};

export const SALES_EMAIL = "hello@hoabud.com";
export const DEFAULT_TRIAL_DAYS = 14;
export const MAX_OCR_PAGES_PER_DOCUMENT = 250;
export const TRIAL_OCR_PAGE_LIMIT = 300;
export const OCR_PAGE_LIMITS: Record<"trial" | PlanId, number | null> = {
  trial: TRIAL_OCR_PAGE_LIMIT,
  board: null,
  portfolio: null,
  firm: null,
  scale: null
};

export const TRIAL_LIMITS: PlanLimits = { communities: 5, seats: 5, documents: 50, questions: 150 };

export const PLANS: Record<PlanId, PlanDefinition> = {
  board: {
    id: "board",
    name: "Board",
    tagline: "For a self-managed HOA board.",
    monthlyPrice: 49,
    annualPrice: 490,
    limits: { communities: 1, seats: 5, documents: 25, questions: 250 },
    features: ["1 community", "5 seats", "25 PDFs", "250 questions / month", "Cited answers, OCR for scans"],
    selfServe: true
  },
  portfolio: {
    id: "portfolio",
    name: "Portfolio",
    tagline: "For managers running a handful of communities.",
    monthlyPrice: 149,
    annualPrice: 1490,
    limits: { communities: 15, seats: 5, documents: 250, questions: 2000 },
    features: ["15 communities", "5 seats", "250 PDFs", "2,000 questions / month", "Everything in Board"],
    popular: true,
    selfServe: true
  },
  firm: {
    id: "firm",
    name: "Firm",
    tagline: "For management companies with a team.",
    monthlyPrice: 399,
    annualPrice: 3990,
    limits: { communities: 50, seats: 15, documents: 800, questions: 6000 },
    features: ["50 communities", "15 seats", "800 PDFs", "6,000 questions / month", "Setup help importing documents"],
    selfServe: true
  },
  scale: {
    id: "scale",
    name: "Scale",
    tagline: "For large firms with 50+ communities.",
    monthlyPrice: 699,
    annualPrice: 6990,
    // Custom contracts; these defaults apply until limits are agreed per customer.
    limits: { communities: 150, seats: 30, documents: 3000, questions: 20000 },
    features: ["51+ communities", "30+ seats", "Custom document and question limits", "Concierge import", "Invoiced billing"],
    selfServe: false
  }
};

export const PLAN_ORDER: PlanId[] = ["board", "portfolio", "firm", "scale"];
export const PAID_PLAN_IDS: PaidPlanId[] = ["board", "portfolio", "firm"];

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && value in PLANS;
}

export function isPaidPlanId(value: unknown): value is PaidPlanId {
  return typeof value === "string" && (PAID_PLAN_IDS as string[]).includes(value);
}

export function isBillingInterval(value: unknown): value is BillingInterval {
  return value === "month" || value === "year";
}

/** Price ids by plan and interval, from env (STRIPE_PRICE_<PLAN>_<MONTHLY|ANNUAL>). */
export type PriceCatalog = Partial<Record<PaidPlanId, Partial<Record<BillingInterval, string>>>>;

export function planForPriceId(priceId: string | null | undefined, catalog: PriceCatalog) {
  if (!priceId) return null;
  for (const plan of PAID_PLAN_IDS) {
    const prices = catalog[plan];
    if (prices?.month === priceId) return { plan, interval: "month" as const };
    if (prices?.year === priceId) return { plan, interval: "year" as const };
  }
  return null;
}

/** Stripe statuses that keep paid access (past_due keeps access while Stripe retries the card). */
export function isProvisionedBillingStatus(status: string | null | undefined) {
  return status === "active" || status === "trialing" || status === "past_due";
}

export type AccessState =
  | { kind: "subscribed"; plan: PlanId; limits: PlanLimits }
  | { kind: "trial"; limits: PlanLimits; trialEndsAt: Date; daysLeft: number }
  | { kind: "expired"; limits: PlanLimits; trialEndsAt: Date };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Decides what a workspace may do: a provisioned subscription wins; otherwise
 * the workspace is in its trial (from creation) or read-only after it.
 */
export function resolveAccess({
  billingStatus,
  plan,
  priceId,
  catalog,
  orgCreatedAt,
  trialDays,
  now = new Date()
}: {
  billingStatus: string | null | undefined;
  plan: string | null | undefined;
  priceId: string | null | undefined;
  catalog: PriceCatalog;
  orgCreatedAt: Date;
  trialDays: number;
  now?: Date;
}): AccessState {
  if (isProvisionedBillingStatus(billingStatus)) {
    // Stored plan first (set by the webhook), then the price id, then the smallest plan.
    const resolved: PlanId = isPlanId(plan) ? plan : (planForPriceId(priceId, catalog)?.plan ?? "board");
    return { kind: "subscribed", plan: resolved, limits: PLANS[resolved].limits };
  }

  const trialEndsAt = new Date(orgCreatedAt.getTime() + trialDays * DAY_MS);
  const remaining = trialEndsAt.getTime() - now.getTime();
  if (remaining > 0) {
    return { kind: "trial", limits: TRIAL_LIMITS, trialEndsAt, daysLeft: Math.ceil(remaining / DAY_MS) };
  }
  return { kind: "expired", limits: TRIAL_LIMITS, trialEndsAt };
}

export type Resource = keyof PlanLimits;

export type Usage = Record<Resource, number>;

export const TRIAL_ENDED_MESSAGE = "Your trial ended — choose a plan to keep asking questions and adding documents.";

const RESOURCE_LABELS: Record<Resource, (limit: number) => string> = {
  communities: (limit) => `${limit} ${limit === 1 ? "community" : "communities"}`,
  seats: (limit) => `${limit} seats`,
  documents: (limit) => `${limit}-document limit`,
  questions: (limit) => `${limit} questions`
};

/** Whether one more of `resource` fits; returns a user-facing reason when it does not. */
export function checkLimit(
  access: AccessState,
  usage: Usage,
  resource: Resource,
  adding = 1
): { ok: true } | { ok: false; reason: string; trialEnded: boolean } {
  if (access.kind === "expired") return { ok: false, reason: TRIAL_ENDED_MESSAGE, trialEnded: true };

  const limit = access.limits[resource];
  if (usage[resource] + adding <= limit) return { ok: true };

  const scope =
    access.kind === "trial"
      ? `the trial's ${RESOURCE_LABELS[resource](limit)}`
      : `the ${PLANS[access.plan].name} plan's ${RESOURCE_LABELS[resource](limit)}`;
  const period = resource === "questions" && access.kind === "subscribed" ? " for this month" : "";
  return {
    ok: false,
    reason: `This workspace has used ${scope}${period}. Choose a bigger plan in Settings → Billing to raise it.`,
    trialEnded: false
  };
}

export function formatDocumentOcrLimitMessage(documentOcrPages: number) {
  return `This document has ${documentOcrPages} scanned pages requiring OCR, which exceeds the ${MAX_OCR_PAGES_PER_DOCUMENT}-page per-document limit. Split the PDF into smaller files and upload them separately.`;
}

/** Checks per-document and workspace OCR page caps before calling an OCR provider. */
export function checkOcrLimit({
  access,
  documentOcrPages,
  workspaceOcrPagesUsed
}: {
  access: AccessState;
  documentOcrPages: number;
  workspaceOcrPagesUsed: number;
}): { ok: true } | { ok: false; reason: string; trialEnded: boolean } {
  if (documentOcrPages <= 0) return { ok: true };

  if (documentOcrPages > MAX_OCR_PAGES_PER_DOCUMENT) {
    return {
      ok: false,
      reason: formatDocumentOcrLimitMessage(documentOcrPages),
      trialEnded: false
    };
  }

  if (access.kind === "expired") {
    return { ok: false, reason: TRIAL_ENDED_MESSAGE, trialEnded: true };
  }

  const workspaceCap = access.kind === "trial" ? OCR_PAGE_LIMITS.trial : OCR_PAGE_LIMITS[access.plan];
  if (workspaceCap === null) return { ok: true };

  if (workspaceOcrPagesUsed + documentOcrPages <= workspaceCap) return { ok: true };

  const remaining = Math.max(0, workspaceCap - workspaceOcrPagesUsed);
  const scope =
    access.kind === "trial"
      ? `the trial's ${workspaceCap}-page OCR limit`
      : `the ${PLANS[access.plan].name} plan's ${workspaceCap}-page OCR limit`;
  const upgradeHint =
    access.kind === "trial"
      ? "Choose a paid plan in Settings → Billing to unlock full OCR."
      : "Choose a bigger plan in Settings → Billing to raise it.";

  return {
    ok: false,
    reason: `This document needs ${documentOcrPages} OCR pages, which exceeds ${scope} (${workspaceOcrPagesUsed} of ${workspaceCap} pages used, ${remaining} remaining). ${upgradeHint}`,
    trialEnded: false
  };
}

export function formatUsd(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}
