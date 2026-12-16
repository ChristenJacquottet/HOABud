import assert from "node:assert/strict";
import { test } from "node:test";
import { citedLabels, linkCitations } from "../lib/chat/citations.ts";
import {
  extractAnswerQuotes,
  extractQuoteForLabel,
  findHighlightBoxes,
  type TextBox
} from "../lib/documents/highlight.ts";

const SAMPLE_PAGE: TextBox[] = [
  { text: "ARTICLE VII. USE RESTRICTIONS", x: 0.25, y: 0.1, w: 0.5, h: 0.025 },
  {
    text: "7.2 Passenger vehicles shall be parked only in garages or upon paved driveways.",
    x: 0.1,
    y: 0.18,
    w: 0.8,
    h: 0.022
  },
  {
    text: "7.3 No boat, boat trailer, camper or utility trailer shall be parked upon",
    x: 0.1,
    y: 0.24,
    w: 0.8,
    h: 0.022
  },
  {
    text: "any driveway for a period exceeding forty-eight (48) consecutive hours",
    x: 0.1,
    y: 0.27,
    w: 0.78,
    h: 0.022
  },
  {
    text: "without the prior written approval of the Board.",
    x: 0.1,
    y: 0.3,
    w: 0.55,
    h: 0.022
  }
];

test("highlights multi-line exact quote on a page", () => {
  const rects = findHighlightBoxes(SAMPLE_PAGE, {
    quote:
      "No boat, boat trailer, camper or utility trailer shall be parked upon any driveway for a period exceeding forty-eight (48) consecutive hours without the prior written approval of the Board."
  });

  assert.equal(rects.length, 3);
  assert.ok(rects[0].y >= 0.23 && rects[0].y <= 0.25);
  assert.ok(rects[1].y >= 0.26 && rects[1].y <= 0.28);
  assert.ok(rects[2].y >= 0.29 && rects[2].y <= 0.31);
});

test("matches scanned OCR text with minor character errors", () => {
  const ocrPage: TextBox[] = [
    { text: "4.1 No fence or wall shall be erected without approval.", x: 0.1, y: 0.15, w: 0.75, h: 0.02 },
    { text: "4.2 Fences sha1l not exceed slx (6) feet ln height and", x: 0.1, y: 0.22, w: 0.78, h: 0.02 },
    { text: "shall be 1ocated in rear yards on1y.", x: 0.1, y: 0.25, w: 0.52, h: 0.02 }
  ];

  const rects = findHighlightBoxes(ocrPage, {
    quote: "Fences shall not exceed six (6) feet in height and shall be located in rear yards only."
  });

  assert.equal(rects.length, 2);
  assert.ok(rects[0].y >= 0.21 && rects[0].y <= 0.23);
  assert.ok(rects[1].y >= 0.24 && rects[1].y <= 0.26);
});

test("falls back to chunk text when no explicit quote is present", () => {
  const rects = findHighlightBoxes(SAMPLE_PAGE, {
    chunkText: "7.2 Passenger vehicles shall be parked only in garages or upon paved driveways."
  });
  assert.equal(rects.length, 1);
  assert.ok(rects[0].y >= 0.17 && rects[0].y <= 0.19);
});

test("extracts markdown blockquotes and strips citation labels", () => {
  const md = [
    "Yes, for up to 48 hours [S1].",
    "",
    '> "No boat, boat trailer, camper or utility trailer shall be parked upon any driveway." [S1]'
  ].join("\n");

  const quotes = extractAnswerQuotes(md);
  assert.equal(quotes.length, 1);
  assert.match(quotes[0], /No boat, boat trailer/);
  assert.doesNotMatch(quotes[0], /\[S1\]/);
});

test("links bare and page-annotated inline citations", () => {
  const sample = "Pets allowed [S1, pdfPage 16] and leashed [S2, pdfPage 82; S3, p. 82].";
  assert.deepEqual([...citedLabels(sample)], ["S1", "S2", "S3"]);
  assert.equal(
    linkCitations(sample),
    "Pets allowed [S1](#cite-S1) and leashed [S2](#cite-S2)[S3](#cite-S3)."
  );
});

test("extracts the quote matching a specific citation label in multi-source answers", () => {
  const md = [
    "- Declaration amendment requires 75% [S3].",
    '- Articles amendment requires 75% of the entire membership [S1].',
    '> "12.2.1 For twenty (20) years..." [S3]',
    '> "These By-laws may be amended by majority vote." [S4]'
  ].join("\n");

  assert.match(extractQuoteForLabel(md, "S3") ?? "", /12\.2\.1 For twenty/);
  assert.match(extractQuoteForLabel(md, "S4") ?? "", /These By-laws may be amended/);
  assert.match(extractQuoteForLabel(md, "S1") ?? "", /Articles amendment requires 75%/);
});
