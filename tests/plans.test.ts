import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkLimit,
  checkOcrLimit,
  MAX_OCR_PAGES_PER_DOCUMENT,
  PLANS,
  planForPriceId,
  resolveAccess,
  TRIAL_ENDED_MESSAGE,
  TRIAL_LIMITS,
  TRIAL_OCR_PAGE_LIMIT,
  type PriceCatalog
} from "../lib/billing/plans.ts";

const catalog: PriceCatalog = {
  board: { month: "price_board_m", year: "price_board_y" },
  portfolio: { month: "price_portfolio_m", year: "price_portfolio_y" },
  firm: { month: "price_firm_m" }
};
const created = new Date("2026-12-01T00:00:00Z");
const day = 24 * 60 * 60 * 1000;
const usage = { communities: 0, seats: 1, documents: 0, questions: 0 };

test("catalog matches the approved pricing", () => {
  assert.deepEqual(
    Object.values(PLANS).map((plan) => [plan.id, plan.monthlyPrice, plan.annualPrice]),
    [
      ["board", 49, 490],
      ["portfolio", 149, 1490],
      ["firm", 399, 3990],
      ["scale", 699, 6990]
    ]
  );
  assert.deepEqual(PLANS.portfolio.limits, { communities: 15, seats: 5, documents: 250, questions: 2000 });
  assert.equal(PLANS.scale.selfServe, false);
  for (const plan of Object.values(PLANS)) assert.equal(plan.annualPrice, plan.monthlyPrice * 10);
});

test("maps price ids to plans and intervals", () => {
  assert.deepEqual(planForPriceId("price_portfolio_y", catalog), { plan: "portfolio", interval: "year" });
  assert.deepEqual(planForPriceId("price_firm_m", catalog), { plan: "firm", interval: "month" });
  assert.equal(planForPriceId("price_unknown", catalog), null);
  assert.equal(planForPriceId(null, catalog), null);
});

test("new workspaces get a trial with trial limits, then become read-only", () => {
  const base = { billingStatus: null, plan: null, priceId: null, catalog, orgCreatedAt: created, trialDays: 14 };

  const early = resolveAccess({ ...base, now: new Date(created.getTime() + 2 * day) });
  assert.equal(early.kind, "trial");
  assert.deepEqual(early.limits, TRIAL_LIMITS);
  assert.equal(early.kind === "trial" && early.daysLeft, 12);

  const lastHour = resolveAccess({ ...base, now: new Date(created.getTime() + 14 * day - 60_000) });
  assert.equal(lastHour.kind === "trial" && lastHour.daysLeft, 1);

  const after = resolveAccess({ ...base, now: new Date(created.getTime() + 14 * day + 1) });
  assert.equal(after.kind, "expired");
  assert.deepEqual(checkLimit(after, usage, "questions"), {
    ok: false,
    reason: TRIAL_ENDED_MESSAGE,
    trialEnded: true
  });
});

test("an active subscription wins over the trial and uses the plan's limits", () => {
  const now = new Date(created.getTime() + 60 * day);
  const byPrice = resolveAccess({
    billingStatus: "active",
    plan: null,
    priceId: "price_firm_m",
    catalog,
    orgCreatedAt: created,
    trialDays: 14,
    now
  });
  assert.equal(byPrice.kind === "subscribed" && byPrice.plan, "firm");

  const stored = resolveAccess({
    billingStatus: "past_due",
    plan: "scale",
    priceId: "price_custom",
    catalog,
    orgCreatedAt: created,
    trialDays: 14,
    now
  });
  assert.equal(stored.kind === "subscribed" && stored.plan, "scale");

  const canceled = resolveAccess({
    billingStatus: "canceled",
    plan: "firm",
    priceId: "price_firm_m",
    catalog,
    orgCreatedAt: created,
    trialDays: 14,
    now
  });
  assert.equal(canceled.kind, "expired");

  const unknown = resolveAccess({
    billingStatus: "active",
    plan: null,
    priceId: "price_unknown",
    catalog,
    orgCreatedAt: created,
    trialDays: 14,
    now
  });
  assert.equal(unknown.kind === "subscribed" && unknown.plan, "board");
});

test("limits are checked against pooled usage", () => {
  const board = resolveAccess({
    billingStatus: "active",
    plan: "board",
    priceId: null,
    catalog,
    orgCreatedAt: created,
    trialDays: 14
  });
  assert.equal(checkLimit(board, usage, "communities").ok, true);

  const full = checkLimit(board, { ...usage, communities: 1 }, "communities");
  assert.equal(full.ok, false);
  assert.match(!full.ok ? full.reason : "", /Board plan's 1 community/);

  const questions = checkLimit(board, { ...usage, questions: 250 }, "questions");
  assert.match(!questions.ok ? questions.reason : "", /250 questions for this month/);

  // Re-checks with adding = 0 pass at exactly the limit (e.g. accepting a reserved seat).
  assert.equal(checkLimit(board, { ...usage, seats: 5 }, "seats", 0).ok, true);
  assert.equal(checkLimit(board, { ...usage, seats: 5 }, "seats").ok, false);
});

test("enforces per-document and trial OCR page caps", () => {
  const trial = resolveAccess({
    billingStatus: null,
    plan: null,
    priceId: null,
    catalog,
    orgCreatedAt: created,
    trialDays: 14,
    now: new Date(created.getTime() + 2 * day)
  });
  const board = resolveAccess({
    billingStatus: "active",
    plan: "board",
    priceId: null,
    catalog,
    orgCreatedAt: created,
    trialDays: 14
  });
  const expired = resolveAccess({
    billingStatus: null,
    plan: null,
    priceId: null,
    catalog,
    orgCreatedAt: created,
    trialDays: 14,
    now: new Date(created.getTime() + 15 * day)
  });

  // Zero-OCR (born-digital) PDFs are always allowed without consuming OCR budget.
  assert.equal(checkOcrLimit({ access: trial, documentOcrPages: 0, workspaceOcrPagesUsed: TRIAL_OCR_PAGE_LIMIT }).ok, true);
  assert.equal(checkOcrLimit({ access: expired, documentOcrPages: 0, workspaceOcrPagesUsed: 0 }).ok, true);

  // Per-document cap blocks oversized scanned PDFs even on paid plans.
  const tooLongTrial = checkOcrLimit({
    access: trial,
    documentOcrPages: MAX_OCR_PAGES_PER_DOCUMENT + 1,
    workspaceOcrPagesUsed: 0
  });
  assert.equal(tooLongTrial.ok, false);
  assert.match(!tooLongTrial.ok ? tooLongTrial.reason : "", /250-page per-document limit/);

  const tooLongBoard = checkOcrLimit({
    access: board,
    documentOcrPages: MAX_OCR_PAGES_PER_DOCUMENT + 1,
    workspaceOcrPagesUsed: 0
  });
  assert.equal(tooLongBoard.ok, false);

  // Trial allows up to 300 total OCR pages across documents, then blocks cleanly.
  assert.equal(checkOcrLimit({ access: trial, documentOcrPages: 250, workspaceOcrPagesUsed: 50 }).ok, true);
  const trialExceeded = checkOcrLimit({ access: trial, documentOcrPages: 60, workspaceOcrPagesUsed: 250 });
  assert.equal(trialExceeded.ok, false);
  assert.match(!trialExceeded.ok ? trialExceeded.reason : "", /trial's 300-page OCR limit/);

  // Expired trials reject OCR work with the trial-ended message.
  const expiredCheck = checkOcrLimit({ access: expired, documentOcrPages: 10, workspaceOcrPagesUsed: 0 });
  assert.deepEqual(expiredCheck, { ok: false, reason: TRIAL_ENDED_MESSAGE, trialEnded: true });

  // Paid plans allow <= 250-page scanned documents regardless of prior workspace OCR usage.
  assert.equal(checkOcrLimit({ access: board, documentOcrPages: 250, workspaceOcrPagesUsed: 1000 }).ok, true);
});
