import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  DOCUMENT_TYPES,
  DOCUMENT_TYPE_META,
  formatEffectiveDate,
  inferDocumentTypeFromFilename,
  isValidIsoDate
} from "../lib/documents/doc-types.ts";
import { buildCommunityNotices, type NoticeDocumentInput } from "../lib/documents/notices.ts";

describe("inferDocumentTypeFromFilename", () => {
  test("recognizes amendments before the underlying document they amend", () => {
    assert.equal(inferDocumentTypeFromFilename("First_Amendment_to_CCRs_2024.pdf"), "amendment");
    assert.equal(inferDocumentTypeFromFilename("2nd-amend-bylaws.pdf"), "amendment");
    assert.equal(inferDocumentTypeFromFilename("Parking Rules Addendum.pdf"), "amendment");
    assert.equal(inferDocumentTypeFromFilename("Supplemental Declaration Phase 3.pdf"), "amendment");
  });

  test("recognizes declarations and CC&Rs (including restated declarations)", () => {
    assert.equal(inferDocumentTypeFromFilename("Oak_Ridge_CC&Rs.pdf"), "declaration");
    assert.equal(inferDocumentTypeFromFilename("CC_and_Rs_Master.pdf"), "declaration");
    assert.equal(inferDocumentTypeFromFilename("Declaration_of_Covenants_1998.pdf"), "declaration");
    assert.equal(inferDocumentTypeFromFilename("Amended_and_Restated_Declaration_2022.pdf"), "declaration");
    assert.equal(inferDocumentTypeFromFilename("Master-Deed.pdf"), "declaration");
  });

  test("recognizes bylaws, rules, policies, and board minutes", () => {
    assert.equal(inferDocumentTypeFromFilename("HOA-By-Laws-2019.pdf"), "bylaws");
    assert.equal(inferDocumentTypeFromFilename("Bylaws_Signed.pdf"), "bylaws");
    assert.equal(inferDocumentTypeFromFilename("Rules_and_Regulations_2023.pdf"), "rules");
    assert.equal(inferDocumentTypeFromFilename("ARC_Guidelines.pdf"), "rules");
    assert.equal(inferDocumentTypeFromFilename("Pool-Rules.pdf"), "rules");
    assert.equal(inferDocumentTypeFromFilename("2024_Fine_Schedule.pdf"), "policy");
    assert.equal(inferDocumentTypeFromFilename("Collection-Policy-Resolution.pdf"), "policy");
    assert.equal(inferDocumentTypeFromFilename("Board_Meeting_Minutes_Jan_2025.pdf"), "minutes");
  });

  test("returns null for generic or unrecognized filenames", () => {
    assert.equal(inferDocumentTypeFromFilename("scan0042.pdf"), null);
    assert.equal(inferDocumentTypeFromFilename("welcome-packet.pdf"), null);
    assert.equal(inferDocumentTypeFromFilename(""), null);
  });

  test("defines all 7 document types in hierarchy order without red styling", () => {
    assert.equal(DOCUMENT_TYPES.length, 7);
    for (const type of DOCUMENT_TYPES) {
      const meta = DOCUMENT_TYPE_META[type];
      assert.ok(meta.label.length > 0);
      assert.doesNotMatch(meta.badgeClassName, /red|rose|crimson|#[ef][0-9a-f]{5}/i);
    }
    assert.ok(DOCUMENT_TYPE_META.amendment.hierarchyRank < DOCUMENT_TYPE_META.declaration.hierarchyRank);
    assert.ok(DOCUMENT_TYPE_META.declaration.hierarchyRank < DOCUMENT_TYPE_META.bylaws.hierarchyRank);
    assert.ok(DOCUMENT_TYPE_META.bylaws.hierarchyRank < DOCUMENT_TYPE_META.rules.hierarchyRank);
    assert.ok(DOCUMENT_TYPE_META.rules.hierarchyRank < DOCUMENT_TYPE_META.policy.hierarchyRank);
  });
});

describe("effective date helpers", () => {
  test("validates calendar dates and rejects impossible dates", () => {
    assert.equal(isValidIsoDate("2024-03-15"), true);
    assert.equal(isValidIsoDate("2024-02-29"), true);
    assert.equal(isValidIsoDate("2023-02-29"), false);
    assert.equal(isValidIsoDate("2024-02-30"), false);
    assert.equal(isValidIsoDate("03/15/2024"), false);
  });

  test("formats YYYY-MM-DD in UTC without day shifting", () => {
    assert.equal(formatEffectiveDate("2024-03-01"), "Mar 1, 2024");
    assert.equal(formatEffectiveDate(null), null);
    assert.equal(formatEffectiveDate("invalid"), null);
  });
});

describe("buildCommunityNotices", () => {
  const cleanDeclaration: NoticeDocumentInput = {
    id: "doc-ccrs",
    name: "Declaration of CC&Rs.pdf",
    status: "ready",
    totalPages: 42,
    ocrPages: 0,
    unreadablePages: 0,
    docType: "declaration",
    effectiveDate: "2004-06-01"
  };

  const cleanBylaws: NoticeDocumentInput = {
    id: "doc-bylaws",
    name: "Bylaws.pdf",
    status: "ready",
    totalPages: 18,
    ocrPages: 2,
    unreadablePages: 0,
    docType: "bylaws",
    effectiveDate: "2004-06-01"
  };

  test("returns no notices when a community has no documents", () => {
    assert.deepEqual(buildCommunityNotices([]), []);
  });

  test("returns no notices when multiple ready docs are cleanly labeled and readable", () => {
    assert.deepEqual(buildCommunityNotices([cleanDeclaration, cleanBylaws]), []);
  });

  test("flags failed indexing documents with a direct link to /documents", () => {
    const notices = buildCommunityNotices([
      cleanDeclaration,
      cleanBylaws,
      { id: "doc-bad", name: "Broken_Scan.pdf", status: "error", totalPages: null }
    ]);
    assert.equal(notices.length, 1);
    assert.equal(notices[0].kind, "failed_or_unreadable");
    assert.equal(notices[0].severity, "attention");
    assert.equal(notices[0].actionHref, "/documents");
    assert.match(notices[0].body, /Broken_Scan\.pdf/);
  });

  test("flags unreadable pages from either flat fields or raw metadata", () => {
    const notices = buildCommunityNotices([
      cleanDeclaration,
      {
        ...cleanBylaws,
        unreadablePages: undefined,
        metadata: { total_pages: 18, ocr_pages: 2, unreadable_pages: 3 }
      }
    ]);
    assert.equal(notices.length, 1);
    assert.equal(notices[0].kind, "failed_or_unreadable");
    assert.match(notices[0].title, /3 unreadable pages/);
    assert.equal(notices[0].actionHref, "/documents");
  });

  test("combines failed documents and unreadable pages into one attention notice", () => {
    const notices = buildCommunityNotices([
      cleanDeclaration,
      { ...cleanBylaws, unreadablePages: 2 },
      { id: "doc-err", name: "Corrupt.pdf", status: "error" }
    ]);
    const attention = notices.filter((n) => n.kind === "failed_or_unreadable");
    assert.equal(attention.length, 1);
    assert.match(attention[0].title, /1 failed document and 2 unreadable pages/);
  });

  test("flags an amendment missing its effective date even when it is the only unlabeled doc", () => {
    const notices = buildCommunityNotices([
      cleanDeclaration,
      cleanBylaws,
      {
        id: "doc-amend",
        name: "First Amendment 2024.pdf",
        status: "ready",
        totalPages: 4,
        ocrPages: 0,
        unreadablePages: 0,
        docType: "amendment",
        effectiveDate: null
      }
    ]);
    const hierarchy = notices.find((n) => n.kind === "unlabeled_hierarchy");
    assert.ok(hierarchy);
    assert.match(hierarchy.title, /amendment/i);
    assert.match(hierarchy.body, /override older/i);
    assert.equal(hierarchy.actionHref, "/documents");
  });

  test("flags multiple ready documents missing doc_type or effective_date", () => {
    const notices = buildCommunityNotices([
      { ...cleanDeclaration, docType: null, effectiveDate: null },
      { ...cleanBylaws, docType: "bylaws", effectiveDate: null }
    ]);
    const hierarchy = notices.find((n) => n.kind === "unlabeled_hierarchy");
    assert.ok(hierarchy);
    assert.match(hierarchy.body, /2 of 2 ready documents/);
  });

  test("flags heavy OCR scans (>= 50% OCR pages) and ignores light OCR scans", () => {
    const heavy = buildCommunityNotices([
      cleanDeclaration,
      { ...cleanBylaws, totalPages: 20, ocrPages: 10 }
    ]);
    const heavyNotice = heavy.find((n) => n.kind === "heavy_ocr");
    assert.ok(heavyNotice);
    assert.match(heavyNotice.title, /10 of 20 scanned pages/);
    assert.match(heavyNotice.body, /double-check/i);

    const light = buildCommunityNotices([
      cleanDeclaration,
      { ...cleanBylaws, totalPages: 20, ocrPages: 9 }
    ]);
    assert.equal(light.find((n) => n.kind === "heavy_ocr"), undefined);
  });

  test("flags a single ready document and suppresses it while a second document is processing", () => {
    const single = buildCommunityNotices([cleanDeclaration]);
    const singleNotice = single.find((n) => n.kind === "single_document");
    assert.ok(singleNotice);
    assert.match(singleNotice.body, /Amendments, Bylaws, or Rules/i);

    const uploadingSecond = buildCommunityNotices([
      cleanDeclaration,
      { id: "doc-2", name: "Bylaws.pdf", status: "processing" }
    ]);
    assert.equal(uploadingSecond.find((n) => n.kind === "single_document"), undefined);
  });
});
