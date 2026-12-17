import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEMO_QA_ENTRIES,
  DEMO_SUGGESTED_QUESTIONS,
  matchDemoQuestion,
  type DemoDocumentSlug
} from "../lib/demo/sample-demo.ts";
import { findHighlightBoxes } from "../lib/documents/highlight.ts";
import { buildSamplePdf, DEMO_SAMPLE_DOCUMENTS } from "../lib/onboarding/sample-pdf.ts";

test("all 3 Magnolia Creek demo PDFs build valid PDF bytes and match every corpus citation highlight", async () => {
  const builtBySlug = new Map<DemoDocumentSlug, Awaited<ReturnType<typeof buildSamplePdf>>>();

  for (const slug of ["ccrs", "amendment", "pool-rules"] as const) {
    const built = await buildSamplePdf(DEMO_SAMPLE_DOCUMENTS[slug]);
    builtBySlug.set(slug, built);

    // Valid %PDF- header bytes
    const header = Buffer.from(built.bytes.subarray(0, 5)).toString("ascii");
    assert.equal(header, "%PDF-", `${slug} must start with %PDF-`);
    assert.ok(built.pages.length >= 1, `${slug} must have at least 1 page`);
  }

  for (const entry of DEMO_QA_ENTRIES) {
    assert.ok(entry.answer.found, `Corpus entry ${entry.id} should be marked found`);
    assert.ok(entry.answer.citations.length >= 1, `Corpus entry ${entry.id} must cite at least one source`);

    for (const citation of entry.answer.citations) {
      const built = builtBySlug.get(citation.slug);
      assert.ok(built, `Unknown document slug ${citation.slug} on ${citation.id}`);
      assert.ok(
        citation.page >= 1 && citation.page <= built.pages.length,
        `Citation ${citation.id} page ${citation.page} out of range 1..${built.pages.length}`
      );

      const layout = built.pageLayouts[citation.page - 1];
      assert.ok(layout, `Missing layout for ${citation.slug} page ${citation.page}`);
      const rects = findHighlightBoxes(layout.lines, { quote: citation.quote });
      assert.ok(
        rects.length > 0,
        `Citation ${citation.id} quote failed to highlight on ${citation.slug} p.${citation.page}`
      );
    }
  }
});

test("matches all core Magnolia Creek intents cleanly", () => {
  const cases: { query: string; expectedId: string }[] = [
    { query: "How tall can my fence be?", expectedId: "answer-fences" },
    { query: "What is the fence height on a perimeter lot?", expectedId: "answer-fences" },
    { query: "How many dogs or cats can I have?", expectedId: "answer-pets" },
    { query: "Are pets allowed at the pool?", expectedId: "answer-pets" },
    { query: "Can I list my house on Airbnb or VRBO?", expectedId: "answer-rentals" },
    { query: "What is the minimum lease term?", expectedId: "answer-rentals" },
    { query: "Can I park a boat trailer in the driveway?", expectedId: "answer-parking" },
    { query: "Are RVs or campers allowed overnight?", expectedId: "answer-parking" },
    { query: "What are the pool hours and guest limits?", expectedId: "answer-pool-hours" },
    { query: "Do I need architectural approval to paint my front door?", expectedId: "answer-architectural" },
    { query: "What is the late fee for overdue assessments?", expectedId: "answer-assessments" },
    { query: "How do I reserve the clubhouse?", expectedId: "answer-clubhouse" },
    { query: "Can I run a commercial business from home?", expectedId: "answer-residential-use" }
  ];

  for (const { query, expectedId } of cases) {
    const answer = matchDemoQuestion(query);
    assert.equal(answer.found, true, `Expected found=true for "${query}"`);
    assert.equal(answer.id, expectedId, `Expected ${expectedId} for "${query}", got ${answer.id}`);
    assert.ok(answer.citations.length >= 1, `Expected citations for "${query}"`);
  }
});

test("returns an honest not-found answer with zero citations for out-of-scope questions", () => {
  const outOfScopeQueries = [
    "Are drones allowed in the community?",
    "Can I fly a drone over the pool?",
    "Are solar panels allowed on the roof?",
    "When do trash cans have to be put away?",
    "Can I install an EV charger in my driveway?",
    "What is the WiFi password?",
    ""
  ];

  for (const query of outOfScopeQueries) {
    const answer = matchDemoQuestion(query);
    assert.equal(answer.found, false, `Expected found=false for "${query}"`);
    assert.equal(answer.citations.length, 0, `Expected 0 citations for "${query}"`);
    assert.match(answer.headline, /Not in Magnolia Creek/i);
  }
});

test("suggested questions all resolve as expected", () => {
  for (const chip of DEMO_SUGGESTED_QUESTIONS) {
    const answer = matchDemoQuestion(chip.question);
    if (chip.isNotFoundExample) {
      assert.equal(answer.found, false);
      assert.equal(answer.citations.length, 0);
    } else {
      assert.equal(answer.found, true, `Suggested question "${chip.question}" should match`);
      assert.ok(answer.citations.length >= 1);
    }
  }
});
