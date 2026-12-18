import { PLANS, formatUsd, type PlanDefinition, type PlanId } from "../billing/plans.ts";

/** Maximum PDF pages inspected in the browser to keep audits snappy. */
export const MAX_AUDIT_PAGES = 300;

/** Minimum non-whitespace characters for a page to be reliably searchable with Ctrl+F. */
export const SEARCHABLE_PAGE_MIN_CHARS = 80;

/** Minimum non-whitespace characters before a page counts as a pure 0-char image scan. */
export const WEAK_PAGE_MIN_CHARS = 1;

/** Conservative annual manual lookup minutes saved per unsearchable page once OCR'd. */
export const OCR_MINUTES_SAVED_PER_UNSEARCHABLE_PAGE = 3;

export const WEEKS_PER_MONTH = 52 / 12;
export const HOA_BUD_LOOKUP_MINUTES = 1;

export type PageTextStatus = "searchable" | "weak" | "scanned";

export type AuditedPageInput = {
  pageNumber: number;
  charCount: number;
};

export type AuditedPage = AuditedPageInput & {
  status: PageTextStatus;
};

export type OcrAuditSummary = {
  /** Total pages reported by the PDF document (may exceed MAX_AUDIT_PAGES). */
  totalPagesInDocument: number;
  /** Number of pages actually inspected in the browser (capped at MAX_AUDIT_PAGES). */
  inspectedPages: number;
  /** True when the PDF exceeded MAX_AUDIT_PAGES and inspection was capped. */
  wasCapped: boolean;
  /** Pages with >= 80 extractable non-whitespace characters (Ctrl+F works). */
  searchablePages: number;
  /** Pages with 1–79 extractable characters (partial/broken text layer). */
  weakPages: number;
  /** Pages with 0 extractable characters (pure image scan). */
  scannedPages: number;
  /** All pages where Ctrl+F fails or is unreliable (`scannedPages + weakPages`). */
  unsearchablePages: number;
  /** Integer percentage (0–100) of inspected pages that are reliably searchable. */
  searchabilityScore: number;
  /** Integer percentage (0–100) of inspected pages that need OCR (`100 - searchabilityScore`). */
  unsearchablePercent: number;
  /** Integer percentage (0–100) of inspected pages that are pure 0-char image scans. */
  scannedPercent: number;
  /** Estimated annual manual page-flipping hours saved by running OCR. */
  estimatedLookupHoursSaved: number;
  pages: AuditedPage[];
};

/**
 * Counts non-whitespace characters across pdf.js `getTextContent()` items so
 * blank spacing items on scanned pages do not falsely count as searchable text.
 */
export function countPageChars(items: ReadonlyArray<{ str?: unknown }>): number {
  let count = 0;
  for (const item of items) {
    if (typeof item.str !== "string") continue;
    count += item.str.replace(/\s+/g, "").length;
  }
  return count;
}

/**
 * Classifies a single PDF page by extractable non-whitespace character count:
 * - `"searchable"`: >= 80 chars
 * - `"weak"`: 1–79 chars (partial/broken text)
 * - `"scanned"`: 0 chars (pure image scan)
 */
export function classifyPageText(charCount: number): PageTextStatus {
  const normalized = Number.isFinite(charCount) ? Math.max(0, Math.floor(charCount)) : 0;
  if (normalized >= SEARCHABLE_PAGE_MIN_CHARS) return "searchable";
  if (normalized >= WEAK_PAGE_MIN_CHARS) return "weak";
  return "scanned";
}

/** Estimates annual lookup hours saved once unsearchable pages are OCR'd (rounded to 0.1 hr). */
export function estimateOcrLookupHoursSaved(unsearchablePages: number): number {
  const safeCount = Number.isFinite(unsearchablePages) ? Math.max(0, Math.floor(unsearchablePages)) : 0;
  if (safeCount === 0) return 0;
  return Math.round(((safeCount * OCR_MINUTES_SAVED_PER_UNSEARCHABLE_PAGE) / 60) * 10) / 10;
}

/** Summarizes page-level text counts into searchability metrics and OCR savings. */
export function summarizeOcrAudit(
  rawPages: ReadonlyArray<AuditedPageInput>,
  totalPagesInDocument?: number
): OcrAuditSummary {
  const pages: AuditedPage[] = rawPages.slice(0, MAX_AUDIT_PAGES).map((page, index) => {
    const charCount = Number.isFinite(page.charCount) ? Math.max(0, Math.floor(page.charCount)) : 0;
    const pageNumber = Number.isFinite(page.pageNumber) && page.pageNumber >= 1 ? Math.floor(page.pageNumber) : index + 1;
    return {
      pageNumber,
      charCount,
      status: classifyPageText(charCount)
    };
  });

  const inspectedPages = pages.length;
  const resolvedTotal =
    typeof totalPagesInDocument === "number" && Number.isFinite(totalPagesInDocument)
      ? Math.max(inspectedPages, Math.floor(totalPagesInDocument))
      : inspectedPages;

  let searchablePages = 0;
  let weakPages = 0;
  let scannedPages = 0;

  for (const page of pages) {
    if (page.status === "searchable") searchablePages += 1;
    else if (page.status === "weak") weakPages += 1;
    else scannedPages += 1;
  }

  const unsearchablePages = weakPages + scannedPages;
  const searchabilityScore = inspectedPages > 0 ? Math.round((searchablePages / inspectedPages) * 100) : 0;
  const unsearchablePercent = inspectedPages > 0 ? 100 - searchabilityScore : 0;
  const scannedPercent = inspectedPages > 0 ? Math.round((scannedPages / inspectedPages) * 100) : 0;

  return {
    totalPagesInDocument: resolvedTotal,
    inspectedPages,
    wasCapped: resolvedTotal > inspectedPages,
    searchablePages,
    weakPages,
    scannedPages,
    unsearchablePages,
    searchabilityScore,
    unsearchablePercent,
    scannedPercent,
    estimatedLookupHoursSaved: estimateOcrLookupHoursSaved(unsearchablePages),
    pages
  };
}

/** Privacy-safe PostHog properties for completed OCR audits (counts only, never filenames or PDF text). */
export function buildOcrAuditAnalyticsPayload(summary: OcrAuditSummary): {
  page_count: number;
  scanned_pages: number;
  scan_percent: number;
} {
  return {
    page_count: summary.totalPagesInDocument,
    scanned_pages: summary.unsearchablePages,
    scan_percent: summary.unsearchablePercent
  };
}

export type CamRoiInput = {
  communities: number;
  staff: number;
  ruleQuestionsPerCommunityPerWeek: number;
  minutesPerManualLookup: number;
  staffHourlyRate: number;
};

export type PlanRecommendation = {
  plan: PlanDefinition;
  /** Display label such as `"Portfolio $149"` or `"Scale $699+"`. */
  shortLabel: string;
  /** Price string such as `"$149/mo"` or `"$699+/mo"`. */
  monthlyPriceLabel: string;
  /** Human-readable explanation of why this tier fits the inputs. */
  reason: string;
};

export type CamRoiResult = {
  input: CamRoiInput;
  weeklyQuestions: number;
  monthlyQuestions: number;
  monthlyManualHours: number;
  monthlyManualLaborCost: number;
  monthlyHoursWithBud: number;
  monthlyHoursSaved: number;
  hoursSavedPerStaff: number;
  monthlyLaborCostSaved: number;
  monthlyNetSavings: number;
  annualNetSavings: number;
  roiMultiple: number;
  paybackDays: number | null;
  recommendation: PlanRecommendation;
};

function clampNonNegative(value: number, fallback = 0): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, value);
}

function clampPositiveInt(value: number, fallback = 1): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(1, Math.round(value));
}

export function sanitizeCamRoiInput(raw: CamRoiInput): CamRoiInput {
  return {
    communities: clampPositiveInt(raw.communities, 1),
    staff: clampPositiveInt(raw.staff, 1),
    ruleQuestionsPerCommunityPerWeek: clampNonNegative(raw.ruleQuestionsPerCommunityPerWeek, 0),
    minutesPerManualLookup: clampNonNegative(raw.minutesPerManualLookup, 0),
    staffHourlyRate: clampNonNegative(raw.staffHourlyRate, 0)
  };
}

export function formatPlanShortLabel(planId: PlanId): string {
  const plan = PLANS[planId];
  const price = formatUsd(plan.monthlyPrice);
  return plan.selfServe ? `${plan.name} ${price}` : `${plan.name} ${price}+`;
}

export function formatPlanMonthlyPrice(planId: PlanId): string {
  const plan = PLANS[planId];
  const price = formatUsd(plan.monthlyPrice);
  return plan.selfServe ? `${price}/mo` : `${price}+/mo`;
}

/**
 * Recommends the lowest HOA Bud tier whose community, seat, and monthly question
 * limits accommodate the portfolio without hitting caps.
 */
export function recommendPlanForPortfolio({
  communities,
  staff,
  monthlyQuestions
}: {
  communities: number;
  staff: number;
  monthlyQuestions: number;
}): PlanRecommendation {
  const safeCommunities = clampPositiveInt(communities, 1);
  const safeStaff = clampPositiveInt(staff, 1);
  const safeQuestions = clampNonNegative(monthlyQuestions, 0);

  const orderedSelfServe: PlanId[] = ["board", "portfolio", "firm"];
  let selectedId: PlanId = "scale";

  for (const id of orderedSelfServe) {
    const limits = PLANS[id].limits;
    if (
      safeCommunities <= limits.communities &&
      safeStaff <= limits.seats &&
      safeQuestions <= limits.questions
    ) {
      selectedId = id;
      break;
    }
  }

  const plan = PLANS[selectedId];
  const reason =
    selectedId === "scale"
      ? `Built for ${safeCommunities} communities, ${safeStaff} team seats, and ~${safeQuestions.toLocaleString("en-US")} monthly questions above the Firm tier.`
      : `Covers up to ${plan.limits.communities.toLocaleString("en-US")} ${plan.limits.communities === 1 ? "community" : "communities"}, ${plan.limits.seats} seats, and ${plan.limits.questions.toLocaleString("en-US")} questions/month.`;

  return {
    plan,
    shortLabel: formatPlanShortLabel(selectedId),
    monthlyPriceLabel: formatPlanMonthlyPrice(selectedId),
    reason
  };
}

/** Computes monthly PDF lookup labor, HOA Bud time savings, net ROI, and recommended plan. */
export function calculateCamRoi(rawInput: CamRoiInput): CamRoiResult {
  const input = sanitizeCamRoiInput(rawInput);

  const weeklyQuestions = Math.round(input.communities * input.ruleQuestionsPerCommunityPerWeek * 10) / 10;
  const monthlyQuestions = Math.round(weeklyQuestions * WEEKS_PER_MONTH);

  const manualHoursExact = (monthlyQuestions * input.minutesPerManualLookup) / 60;
  const budMinutesPerLookup = Math.min(HOA_BUD_LOOKUP_MINUTES, input.minutesPerManualLookup * 0.25);
  const budHoursExact = (monthlyQuestions * budMinutesPerLookup) / 60;
  const savedHoursExact = Math.max(0, manualHoursExact - budHoursExact);

  const monthlyManualHours = Math.round(manualHoursExact * 10) / 10;
  const monthlyHoursWithBud = Math.round(budHoursExact * 10) / 10;
  const monthlyHoursSaved = Math.round(savedHoursExact * 10) / 10;
  const hoursSavedPerStaff = Math.round((savedHoursExact / input.staff) * 10) / 10;

  const monthlyManualLaborCost = Math.round(manualHoursExact * input.staffHourlyRate);
  const monthlyLaborCostSaved = Math.round(savedHoursExact * input.staffHourlyRate);

  const recommendation = recommendPlanForPortfolio({
    communities: input.communities,
    staff: input.staff,
    monthlyQuestions
  });

  const planMonthlyCost = recommendation.plan.monthlyPrice;
  const monthlyNetSavings = monthlyLaborCostSaved - planMonthlyCost;
  const annualNetSavings = monthlyLaborCostSaved * 12 - recommendation.plan.annualPrice;
  const roiMultiple =
    planMonthlyCost > 0 ? Math.round((monthlyLaborCostSaved / planMonthlyCost) * 10) / 10 : 0;
  const paybackDays =
    monthlyLaborCostSaved > 0 ? Math.max(1, Math.round((planMonthlyCost / monthlyLaborCostSaved) * 30)) : null;

  return {
    input,
    weeklyQuestions,
    monthlyQuestions,
    monthlyManualHours,
    monthlyManualLaborCost,
    monthlyHoursWithBud,
    monthlyHoursSaved,
    hoursSavedPerStaff,
    monthlyLaborCostSaved,
    monthlyNetSavings,
    annualNetSavings,
    roiMultiple,
    paybackDays,
    recommendation
  };
}

/** Privacy-safe PostHog properties for ROI CTA clicks. */
export function buildRoiAnalyticsPayload(result: CamRoiResult): {
  communities: number;
  recommended_plan: PlanId;
} {
  return {
    communities: result.input.communities,
    recommended_plan: result.recommendation.plan.id
  };
}

export type CamRoiPreset = {
  id: string;
  label: string;
  input: CamRoiInput;
};

export const CAM_ROI_PRESETS: CamRoiPreset[] = [
  {
    id: "board",
    label: "Self-managed board (1 HOA)",
    input: {
      communities: 1,
      staff: 3,
      ruleQuestionsPerCommunityPerWeek: 8,
      minutesPerManualLookup: 15,
      staffHourlyRate: 40
    }
  },
  {
    id: "portfolio",
    label: "Boutique CAM (10 HOAs)",
    input: {
      communities: 10,
      staff: 4,
      ruleQuestionsPerCommunityPerWeek: 6,
      minutesPerManualLookup: 12,
      staffHourlyRate: 45
    }
  },
  {
    id: "firm",
    label: "Regional firm (35 HOAs)",
    input: {
      communities: 35,
      staff: 10,
      ruleQuestionsPerCommunityPerWeek: 6,
      minutesPerManualLookup: 12,
      staffHourlyRate: 48
    }
  },
  {
    id: "scale",
    label: "Enterprise firm (75 HOAs)",
    input: {
      communities: 75,
      staff: 20,
      ruleQuestionsPerCommunityPerWeek: 6,
      minutesPerManualLookup: 12,
      staffHourlyRate: 50
    }
  }
];
