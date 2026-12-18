import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_POSTHOG_HOST,
  getAnalyticsConsent,
  getPostHogConfig,
  initPostHog,
  isAnalyticsConfigured,
  sanitizeAnalyticsProperties,
  stripUrlQueryAndHash,
  trackEvent
} from "../lib/analytics/posthog.ts";
import {
  CITATION_FEEDBACK_REASONS,
  citationFeedbackSchema
} from "../lib/feedback/validation.ts";

const VALID_PROPERTY_ID = "11111111-1111-4111-8111-111111111111";
const VALID_CONVERSATION_ID = "22222222-2222-4222-8222-222222222222";

describe("citationFeedbackSchema", () => {
  it("accepts a minimal thumbs-up payload and normalizes optional fields to null", () => {
    const parsed = citationFeedbackSchema.safeParse({
      propertyId: VALID_PROPERTY_ID,
      rating: "up"
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.propertyId, VALID_PROPERTY_ID);
      assert.equal(parsed.data.conversationId, null);
      assert.equal(parsed.data.rating, "up");
      assert.equal(parsed.data.reason, null);
      assert.equal(parsed.data.documentName, null);
      assert.equal(parsed.data.pageNumber, null);
    }
  });

  it("accepts a thumbs-down payload with reason, documentName, and positive pageNumber", () => {
    const parsed = citationFeedbackSchema.safeParse({
      propertyId: VALID_PROPERTY_ID,
      conversationId: VALID_CONVERSATION_ID,
      rating: "down",
      reason: ` ${CITATION_FEEDBACK_REASONS[0]} `,
      documentName: "  Oakridge_CCRs.pdf  ",
      pageNumber: 14
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.conversationId, VALID_CONVERSATION_ID);
      assert.equal(parsed.data.rating, "down");
      assert.equal(parsed.data.reason, "Wrong page");
      assert.equal(parsed.data.documentName, "Oakridge_CCRs.pdf");
      assert.equal(parsed.data.pageNumber, 14);
    }
  });

  it("normalizes whitespace-only reason and documentName to null", () => {
    const parsed = citationFeedbackSchema.safeParse({
      propertyId: VALID_PROPERTY_ID,
      rating: "down",
      reason: "   ",
      documentName: "  "
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.reason, null);
      assert.equal(parsed.data.documentName, null);
    }
  });

  it("rejects invalid UUIDs, unknown ratings, oversized strings, and non-positive pages", () => {
    assert.equal(
      citationFeedbackSchema.safeParse({ propertyId: "not-a-uuid", rating: "up" }).success,
      false
    );
    assert.equal(
      citationFeedbackSchema.safeParse({
        propertyId: VALID_PROPERTY_ID,
        conversationId: "bad-id",
        rating: "up"
      }).success,
      false
    );
    assert.equal(
      citationFeedbackSchema.safeParse({ propertyId: VALID_PROPERTY_ID, rating: "neutral" }).success,
      false
    );
    assert.equal(
      citationFeedbackSchema.safeParse({
        propertyId: VALID_PROPERTY_ID,
        rating: "down",
        reason: "x".repeat(201)
      }).success,
      false
    );
    assert.equal(
      citationFeedbackSchema.safeParse({
        propertyId: VALID_PROPERTY_ID,
        rating: "down",
        documentName: "x".repeat(261)
      }).success,
      false
    );
    for (const invalidPage of [0, -2, 1.5, "14"]) {
      assert.equal(
        citationFeedbackSchema.safeParse({
          propertyId: VALID_PROPERTY_ID,
          rating: "up",
          pageNumber: invalidPage
        }).success,
        false
      );
    }
  });
});

describe("sanitizeAnalyticsProperties", () => {
  it("strips all disallowed PII and content keys while keeping safe analytics metadata", () => {
    const sanitized = sanitizeAnalyticsProperties({
      rating: "down",
      reason: "Wrong page",
      page_number: 14,
      pathname: "/chat/abc",
      context: "citation_panel",
      content: "Secret bylaw text",
      text: "User chat text",
      question: "Can I park a boat?",
      answer: "No trailers for more than 48 hours.",
      quote: "No boat, boat trailer, camper...",
      email: "board@arborcreek.org",
      password: "super-secret-password"
    });

    assert.deepEqual(sanitized, {
      rating: "down",
      reason: "Wrong page",
      page_number: 14,
      pathname: "/chat/abc",
      context: "citation_panel"
    });
  });

  it("strips case-insensitive, camelCase, snake_case, and nested PII keys", () => {
    const sanitized = sanitizeAnalyticsProperties({
      Email: "member@example.com",
      userEmail: "member@example.com",
      user_email: "member@example.com",
      answerMarkdown: "## Answer",
      document_content: "Full HOA PDF text",
      chunkText: "chunk body",
      cited_quote: "exact snippet",
      user_question: "fence height?",
      Password: "123",
      nested: {
        page_number: 6,
        email: "nested@example.com",
        question: "nested question"
      },
      items: [
        { page_number: 2, quote: "secret" },
        "safe-label"
      ],
      omitted: undefined
    });

    assert.deepEqual(sanitized, {
      nested: { page_number: 6 },
      items: [{ page_number: 2 }, "safe-label"]
    });
  });

  it("returns an empty object for null or undefined properties", () => {
    assert.deepEqual(sanitizeAnalyticsProperties(null), {});
    assert.deepEqual(sanitizeAnalyticsProperties(undefined), {});
  });

  it("keeps safe boolean flags has_quote and larger_text while stripping non-boolean values", () => {
    const sanitized = sanitizeAnalyticsProperties({
      page_number: 4,
      has_quote: true,
      larger_text: false
    });
    assert.deepEqual(sanitized, {
      page_number: 4,
      has_quote: true,
      larger_text: false
    });

    const stripped = sanitizeAnalyticsProperties({
      has_quote: "Verbatim quote text",
      larger_text: "Some user text"
    });
    assert.deepEqual(stripped, {});
  });
});

describe("privacy-first PostHog helpers", () => {
  it("strips query parameters and hashes from URLs and pathnames", () => {
    assert.equal(stripUrlQueryAndHash("/invite/123?token=secret#frag"), "/invite/123");
    assert.equal(stripUrlQueryAndHash("https://hoabud.com/reset?code=xyz"), "https://hoabud.com/reset");
    assert.equal(stripUrlQueryAndHash("   "), "/");
  });

  it("safely no-ops when NEXT_PUBLIC_POSTHOG_KEY is unset and defaults host", () => {
    const prevKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const prevHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    delete process.env.NEXT_PUBLIC_POSTHOG_HOST;

    try {
      const cfg = getPostHogConfig();
      assert.equal(cfg.key, "");
      assert.equal(cfg.host, DEFAULT_POSTHOG_HOST);
      assert.equal(isAnalyticsConfigured(), false);
      assert.equal(getAnalyticsConsent(), null);
      assert.equal(initPostHog(), false);
      assert.doesNotThrow(() => trackEvent("citation_feedback_submitted", { rating: "up" }));
    } finally {
      if (prevKey !== undefined) process.env.NEXT_PUBLIC_POSTHOG_KEY = prevKey;
      if (prevHost !== undefined) process.env.NEXT_PUBLIC_POSTHOG_HOST = prevHost;
    }
  });
});
