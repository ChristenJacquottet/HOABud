import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanitizeAnalyticsProperties } from "../lib/analytics/posthog.ts";
import { PLANS } from "../lib/billing/plans.ts";
import {
  MAX_AUDIT_PAGES,
  WEEKS_PER_MONTH,
  buildOcrAuditAnalyticsPayload,
  buildRoiAnalyticsPayload,
  calculateCamRoi,
  classifyPageText,
  countPageChars,
  estimateOcrLookupHoursSaved,
  recommendPlanForPortfolio,
  summarizeOcrAudit
} from "../lib/tools/ocr-audit.ts";

describe("countPageChars and classifyPageText", () => {
  it("counts only non-whitespace characters across pdf.js text items", () => {
    assert.equal(countPageChars([]), 0);
    assert.equal(countPageChars([{ str: "   " }, { str: "\n\t" }, { str: undefined }]), 0);
    assert.equal(
      countPageChars([{ str: "Section 3.2 " }, { str: "Boat trailers." }]),
      "Section3.2Boattrailers.".length
    );
  });

  it("classifies searchable (>= 80), weak (1..79), and scanned (0) pages at exact boundaries", () => {
    assert.equal(classifyPageText(0), "scanned");
    assert.equal(classifyPageText(-5), "scanned");
    assert.equal(classifyPageText(Number.NaN), "scanned");

    assert.equal(classifyPageText(1), "weak");
    assert.equal(classifyPageText(79), "weak");

    assert.equal(classifyPageText(80), "searchable");
    assert.equal(classifyPageText(1200), "searchable");
  });
});

describe("summarizeOcrAudit", () => {
  it("scores a fully searchable PDF at 100% with 0% unsearchable and 0 OCR hours saved", () => {
    const summary = summarizeOcrAudit([
      { pageNumber: 1, charCount: 420 },
      { pageNumber: 2, charCount: 80 }
    ]);

    assert.equal(summary.totalPagesInDocument, 2);
    assert.equal(summary.inspectedPages, 2);
    assert.equal(summary.wasCapped, false);
    assert.equal(summary.searchablePages, 2);
    assert.equal(summary.weakPages, 0);
    assert.equal(summary.scannedPages, 0);
    assert.equal(summary.unsearchablePages, 0);
    assert.equal(summary.searchabilityScore, 100);
    assert.equal(summary.unsearchablePercent, 0);
    assert.equal(summary.scannedPercent, 0);
    assert.equal(summary.estimatedLookupHoursSaved, 0);
  });

  it("scores a pure scanned PDF at 0% searchable and 100% unsearchable", () => {
    const pages = Array.from({ length: 20 }, (_, i) => ({
      pageNumber: i + 1,
      charCount: 0
    }));
    const summary = summarizeOcrAudit(pages);

    assert.equal(summary.inspectedPages, 20);
    assert.equal(summary.searchablePages, 0);
    assert.equal(summary.weakPages, 0);
    assert.equal(summary.scannedPages, 20);
    assert.equal(summary.unsearchablePages, 20);
    assert.equal(summary.searchabilityScore, 0);
    assert.equal(summary.unsearchablePercent, 100);
    assert.equal(summary.scannedPercent, 100);
    assert.equal(summary.estimatedLookupHoursSaved, 1);
  });

  it("computes mixed searchable, weak, and scanned breakdown and preserves 100% complement", () => {
    const summary = summarizeOcrAudit([
      { pageNumber: 1, charCount: 600 },
      { pageNumber: 2, charCount: 120 },
      { pageNumber: 3, charCount: 14 },
      { pageNumber: 4, charCount: 0 },
      { pageNumber: 5, charCount: 0 },
      { pageNumber: 6, charCount: 95 },
      { pageNumber: 7, charCount: 0 },
      { pageNumber: 8, charCount: 45 },
      { pageNumber: 9, charCount: 300 },
      { pageNumber: 10, charCount: 0 }
    ]);

    assert.equal(summary.searchablePages, 4);
    assert.equal(summary.weakPages, 2);
    assert.equal(summary.scannedPages, 4);
    assert.equal(summary.unsearchablePages, 6);
    assert.equal(summary.searchabilityScore, 40);
    assert.equal(summary.unsearchablePercent, 60);
    assert.equal(summary.scannedPercent, 40);
    assert.equal(summary.searchabilityScore + summary.unsearchablePercent, 100);
    assert.equal(summary.estimatedLookupHoursSaved, estimateOcrLookupHoursSaved(6));
  });

  it("handles empty documents and caps browser audits cleanly at 300 pages", () => {
    const empty = summarizeOcrAudit([]);
    assert.equal(empty.inspectedPages, 0);
    assert.equal(empty.searchabilityScore, 0);
    assert.equal(empty.unsearchablePercent, 0);
    assert.equal(empty.wasCapped, false);

    const largePages = Array.from({ length: MAX_AUDIT_PAGES + 25 }, (_, i) => ({
      pageNumber: i + 1,
      charCount: i % 2 === 0 ? 150 : 0
    }));
    const capped = summarizeOcrAudit(largePages, 420);
    assert.equal(capped.inspectedPages, MAX_AUDIT_PAGES);
    assert.equal(capped.totalPagesInDocument, 420);
    assert.equal(capped.wasCapped, true);
    assert.equal(capped.searchablePages, 150);
    assert.equal(capped.scannedPages, 150);
  });
});

describe("CAM ROI calculator and plan recommendations", () => {
  it("recommends Board $49 for a single community within 5 seats and 250 questions/month", () => {
    const rec = recommendPlanForPortfolio({ communities: 1, staff: 3, monthlyQuestions: 45 });
    assert.equal(rec.plan.id, "board");
    assert.equal(rec.plan.monthlyPrice, PLANS.board.monthlyPrice);
    assert.equal(rec.shortLabel, "Board $49");
  });

  it("bumps to Portfolio $149 for 2–15 communities or high question volume on 1 community", () => {
    const multiHoa = recommendPlanForPortfolio({ communities: 12, staff: 5, monthlyQuestions: 600 });
    assert.equal(multiHoa.plan.id, "portfolio");
    assert.equal(multiHoa.plan.monthlyPrice, PLANS.portfolio.monthlyPrice);
    assert.equal(multiHoa.shortLabel, "Portfolio $149");

    const highVolumeSingleHoa = recommendPlanForPortfolio({ communities: 1, staff: 2, monthlyQuestions: 320 });
    assert.equal(highVolumeSingleHoa.plan.id, "portfolio");
  });

  it("bumps to Firm $399 when communities > 15, seats > 5, or monthly questions > 2,000", () => {
    const largeTeamSmallPortfolio = recommendPlanForPortfolio({
      communities: 8,
      staff: 8,
      monthlyQuestions: 200
    });
    assert.equal(largeTeamSmallPortfolio.plan.id, "firm");
    assert.equal(largeTeamSmallPortfolio.shortLabel, "Firm $399");

    const midFirm = recommendPlanForPortfolio({ communities: 45, staff: 15, monthlyQuestions: 5500 });
    assert.equal(midFirm.plan.id, "firm");
    assert.equal(midFirm.plan.monthlyPrice, PLANS.firm.monthlyPrice);
  });

  it("recommends Scale $699+ when exceeding 50 communities, 15 seats, or 6,000 monthly questions", () => {
    const overCommunities = recommendPlanForPortfolio({ communities: 51, staff: 10, monthlyQuestions: 1000 });
    assert.equal(overCommunities.plan.id, "scale");
    assert.equal(overCommunities.plan.selfServe, false);
    assert.equal(overCommunities.shortLabel, "Scale $699+");

    const overSeats = recommendPlanForPortfolio({ communities: 20, staff: 16, monthlyQuestions: 1000 });
    assert.equal(overSeats.plan.id, "scale");

    const overQuestions = recommendPlanForPortfolio({ communities: 20, staff: 10, monthlyQuestions: 6500 });
    assert.equal(overQuestions.plan.id, "scale");
  });

  it("computes accurate monthly hours, labor cost, hours saved, and net ROI", () => {
    const roi = calculateCamRoi({
      communities: 10,
      staff: 4,
      ruleQuestionsPerCommunityPerWeek: 6,
      minutesPerManualLookup: 12,
      staffHourlyRate: 45
    });

    const expectedMonthlyQuestions = Math.round(60 * WEEKS_PER_MONTH);
    assert.equal(roi.weeklyQuestions, 60);
    assert.equal(roi.monthlyQuestions, expectedMonthlyQuestions);
    assert.equal(roi.monthlyManualHours, 52);
    assert.equal(roi.monthlyHoursWithBud, 4.3);
    assert.equal(roi.monthlyHoursSaved, 47.7);
    assert.equal(roi.monthlyManualLaborCost, 2340);
    assert.equal(roi.monthlyLaborCostSaved, 2145);
    assert.equal(roi.recommendation.plan.id, "portfolio");
    assert.equal(roi.monthlyNetSavings, 2145 - PLANS.portfolio.monthlyPrice);
    assert.equal(roi.annualNetSavings, 2145 * 12 - PLANS.portfolio.annualPrice);
    assert.ok(roi.roiMultiple > 10);
    assert.ok(roi.paybackDays !== null && roi.paybackDays >= 1);
  });

  it("clamps invalid or negative calculator inputs safely without NaN", () => {
    const roi = calculateCamRoi({
      communities: -3,
      staff: 0,
      ruleQuestionsPerCommunityPerWeek: -5,
      minutesPerManualLookup: Number.NaN,
      staffHourlyRate: -20
    });

    assert.equal(roi.input.communities, 1);
    assert.equal(roi.input.staff, 1);
    assert.equal(roi.monthlyManualHours, 0);
    assert.equal(roi.monthlyManualLaborCost, 0);
    assert.equal(roi.monthlyHoursSaved, 0);
    assert.equal(roi.paybackDays, null);
    assert.equal(roi.recommendation.plan.id, "board");
  });
});

describe("privacy-safe PostHog event payloads", () => {
  it("emits only numeric counts and plan enums with zero disallowed PII/content keys", () => {
    const summary = summarizeOcrAudit([
      { pageNumber: 1, charCount: 200 },
      { pageNumber: 2, charCount: 0 }
    ]);
    const ocrPayload = buildOcrAuditAnalyticsPayload(summary);
    assert.deepEqual(ocrPayload, {
      page_count: 2,
      scanned_pages: 1,
      scan_percent: 50
    });
    assert.deepEqual(sanitizeAnalyticsProperties(ocrPayload), ocrPayload);

    const roi = calculateCamRoi({
      communities: 12,
      staff: 4,
      ruleQuestionsPerCommunityPerWeek: 5,
      minutesPerManualLookup: 12,
      staffHourlyRate: 45
    });
    const roiPayload = buildRoiAnalyticsPayload(roi);
    assert.deepEqual(roiPayload, {
      communities: 12,
      recommended_plan: "portfolio"
    });
    assert.deepEqual(sanitizeAnalyticsProperties(roiPayload), roiPayload);
  });
});
