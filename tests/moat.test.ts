import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_PORTAL_BRAND_COLOR,
  buildPortalEmbedSnippet as buildMoatPortalEmbedSnippet,
  hashPortalPasscode,
  isSafeHexColor,
  isValidPortalSlug,
  normalizePortalSlug,
  portalSettingsUpdateSchema,
  residentAskSchema,
  residentEscalateSchema,
  resolvePortalBrandColor,
  verifyPortalPasscode,
  verifyPortalPasscodeAsync
} from "../lib/moat/portal.ts";
import {
  buildPortalEmbedSnippet,
  buildPortalUrl,
  extractClientIp,
  portalAskSchema,
  portalEscalateSchema,
  portalSettingsPatchSchema,
  readBoundedJson
} from "../lib/portal/helpers.ts";
import {
  extractEmailAddress,
  formatCitationChipLabel,
  isInquiryChannel,
  isInquiryStatus,
  parseInboxCitations,
  rowToResidentInquiry,
  sanitizeInternalHref
} from "../lib/inbox/types.ts";
import { createRateLimiter } from "../lib/security/rate-limit.ts";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("portal slug helpers", () => {
  it("normalizes names with spaces, punctuation, apostrophes, and accents", () => {
    assert.equal(normalizePortalSlug("Oak Ridge Estates HOA"), "oak-ridge-estates-hoa");
    assert.equal(normalizePortalSlug("  Arbor's Creek — North!!  "), "arbors-creek-north");
    assert.equal(normalizePortalSlug("Café Résidence #4"), "cafe-residence-4");
    assert.equal(normalizePortalSlug("---Multiple   Hyphens---"), "multiple-hyphens");
  });

  it("caps normalized slugs at 64 chars without trailing hyphen", () => {
    const longInput = "a".repeat(63) + " bbbbb";
    const slug = normalizePortalSlug(longInput);
    assert.equal(slug.length, 63);
    assert.equal(slug.endsWith("-"), false);
  });

  it("validates portal slug length and character rules", () => {
    assert.equal(isValidPortalSlug("oak-ridge"), true);
    assert.equal(isValidPortalSlug("hoa"), true);
    assert.equal(isValidPortalSlug("ab"), false);
    assert.equal(isValidPortalSlug("-oak"), false);
    assert.equal(isValidPortalSlug("oak-"), false);
    assert.equal(isValidPortalSlug("oak--ridge"), false);
    assert.equal(isValidPortalSlug("Oak-Ridge"), false);
    assert.equal(isValidPortalSlug("a".repeat(65)), false);
  });
});

describe("portal passcode hashing", () => {
  it("hashes with salted scrypt and verifies matching passcodes sync and async", async () => {
    const hashA = hashPortalPasscode("sunset-2026");
    const hashB = hashPortalPasscode("sunset-2026");

    assert.notEqual(hashA, hashB, "each hash should use a unique random salt");
    assert.match(hashA, /^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    assert.equal(verifyPortalPasscode("sunset-2026", hashA), true);
    assert.equal(verifyPortalPasscode("sunset-2026", hashB), true);
    assert.equal(verifyPortalPasscode("wrong-passcode", hashA), false);
    assert.equal(verifyPortalPasscode("", hashA), false);

    assert.equal(await verifyPortalPasscodeAsync("sunset-2026", hashA), true);
    assert.equal(await verifyPortalPasscodeAsync("sunset-2026", hashB), true);
    assert.equal(await verifyPortalPasscodeAsync("wrong-passcode", hashA), false);
    assert.equal(await verifyPortalPasscodeAsync("", hashA), false);
  });

  it("fails safely on malformed or missing hashes and empty passcodes", async () => {
    assert.throws(() => hashPortalPasscode(""));
    assert.equal(verifyPortalPasscode("secret", null), false);
    assert.equal(verifyPortalPasscode("secret", undefined), false);
    assert.equal(verifyPortalPasscode("secret", "not-a-valid-hash"), false);
    assert.equal(verifyPortalPasscode("secret", "scrypt$16$8$1$aa$bb"), false);
    assert.equal(verifyPortalPasscode("secret", "scrypt$16384$8$1$zz$bb"), false);

    assert.equal(await verifyPortalPasscodeAsync("secret", null), false);
    assert.equal(await verifyPortalPasscodeAsync("secret", undefined), false);
    assert.equal(await verifyPortalPasscodeAsync("secret", "not-a-valid-hash"), false);
    assert.equal(await verifyPortalPasscodeAsync("secret", "scrypt$16$8$1$aa$bb"), false);
    assert.equal(await verifyPortalPasscodeAsync("secret", "scrypt$16384$8$1$zz$bb"), false);
  });
});

describe("portal brand colors & embed snippets", () => {
  it("accepts strict 6-digit hex colors and defaults safely to #4198CE", () => {
    assert.equal(DEFAULT_PORTAL_BRAND_COLOR, "#4198CE");
    assert.equal(isSafeHexColor("#4198ce"), true);
    assert.equal(isSafeHexColor("#152232"), true);
    assert.equal(isSafeHexColor("#419"), false);
    assert.equal(isSafeHexColor("4198CE"), false);
    assert.equal(isSafeHexColor("red"), false);
    assert.equal(isSafeHexColor("#4198CE;background:url(x)"), false);
    assert.equal(resolvePortalBrandColor("#4198ce"), "#4198CE");
    assert.equal(resolvePortalBrandColor("invalid"), "#4198CE");
    assert.equal(resolvePortalBrandColor(null), "#4198CE");
  });

  it("builds safe iframe embed snippets and rejects non-http(s) origins or invalid slugs", () => {
    const moatSnippet = buildMoatPortalEmbedSnippet("https://hoabud.com/some/path?x=1", "Oak Ridge HOA");
    assert.equal(
      moatSnippet,
      '<iframe src="https://hoabud.com/c/oak-ridge-hoa?embed=1" title="Resident Q&A Portal" style="width:100%;min-height:640px;border:0;border-radius:16px;" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>'
    );
    assert.throws(() => buildMoatPortalEmbedSnippet("javascript:alert(1)", "oak-ridge"));
    assert.throws(() => buildMoatPortalEmbedSnippet("not-a-url", "oak-ridge"));
    assert.throws(() => buildMoatPortalEmbedSnippet("https://hoabud.com", "ab"));

    assert.equal(buildPortalUrl("oak-ridge", "https://hoabud.com/ignored?a=1"), "https://hoabud.com/c/oak-ridge");
    const helperSnippet = buildPortalEmbedSnippet(
      "oak-ridge",
      'Oak "Ridge" <HOA>',
      "https://hoabud.com/ignored?a=1"
    );
    assert.match(helperSnippet, /^<iframe src="https:\/\/hoabud\.com\/c\/oak-ridge\?embed=1"/);
    assert.match(helperSnippet, /title="Oak &quot;Ridge&quot; &lt;HOA&gt; Resident Q&amp;A"/);
    assert.throws(() => buildPortalEmbedSnippet("oak-ridge", "Oak Ridge", "javascript:alert(1)"));
    assert.throws(() => buildPortalEmbedSnippet("oak-ridge", "Oak Ridge", "data:text/html,boom"));
    assert.throws(() => buildPortalEmbedSnippet("oak-ridge", "Oak Ridge", "not-a-url"));
    assert.throws(() => buildPortalEmbedSnippet("ab", "Oak Ridge", "https://hoabud.com"));
  });
});

describe("portal request helpers", () => {
  it("prefers platform-verified IP headers before x-forwarded-for", () => {
    const allHeaders = new Request("https://hoabud.com/api/portal/oak/ask", {
      headers: {
        "x-vercel-forwarded-for": "198.51.100.1, 10.0.0.1",
        "cf-connecting-ip": "203.0.113.2",
        "x-real-ip": "192.0.2.3",
        "x-forwarded-for": "10.9.9.9, 10.8.8.8"
      }
    });
    assert.equal(extractClientIp(allHeaders), "198.51.100.1");

    const cfOnly = new Request("https://hoabud.com/api/portal/oak/ask", {
      headers: {
        "cf-connecting-ip": "203.0.113.2",
        "x-real-ip": "192.0.2.3",
        "x-forwarded-for": "10.9.9.9"
      }
    });
    assert.equal(extractClientIp(cfOnly), "203.0.113.2");

    const realOnly = new Request("https://hoabud.com/api/portal/oak/ask", {
      headers: {
        "x-real-ip": "192.0.2.3",
        "x-forwarded-for": "10.9.9.9"
      }
    });
    assert.equal(extractClientIp(realOnly), "192.0.2.3");

    const xffOnly = new Request("https://hoabud.com/api/portal/oak/ask", {
      headers: {
        "x-forwarded-for": "198.51.100.42, 10.0.0.1"
      }
    });
    assert.equal(extractClientIp(xffOnly), "198.51.100.42");

    assert.equal(extractClientIp(new Request("https://hoabud.com/api/portal/oak/ask")), "unknown");
  });

  it("bounds JSON request bodies by both content-length and actual streamed bytes", async () => {
    const valid = await readBoundedJson(
      new Request("https://hoabud.com", {
        method: "POST",
        body: JSON.stringify({ question: "Can I have a dog?" })
      }),
      128
    );
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.deepEqual(valid.data, { question: "Can I have a dog?" });
    }

    const declaredTooBig = await readBoundedJson(
      new Request("https://hoabud.com", {
        method: "POST",
        headers: { "content-length": "999" },
        body: "{}"
      }),
      128
    );
    assert.equal(declaredTooBig.ok, false);
    if (!declaredTooBig.ok) {
      assert.equal(declaredTooBig.status, 413);
    }

    const streamTooBig = new Request("https://hoabud.com", {
      method: "POST",
      body: JSON.stringify({ question: "x".repeat(200) })
    });
    const streamResult = await readBoundedJson(streamTooBig, 64);
    assert.equal(streamResult.ok, false);
    if (!streamResult.ok) {
      assert.equal(streamResult.status, 413);
    }

    const malformed = await readBoundedJson(
      new Request("https://hoabud.com", {
        method: "POST",
        body: "{not-json"
      }),
      64
    );
    assert.equal(malformed.ok, false);
    if (!malformed.ok) {
      assert.equal(malformed.status, 400);
    }
  });

  it("supports non-mutating peek on rate limiter for lockout checks", () => {
    const limiter = createRateLimiter();
    assert.equal(
      limiter.peek({ scope: "portal:passcode-fail", key: "oak", limit: 2, windowMs: 60_000, now: 1000 }).allowed,
      true
    );
    assert.equal(
      limiter.check({ scope: "portal:passcode-fail", key: "oak", limit: 2, windowMs: 60_000, now: 1000 }).remaining,
      1
    );
    assert.equal(
      limiter.peek({ scope: "portal:passcode-fail", key: "oak", limit: 2, windowMs: 60_000, now: 1000 }).remaining,
      1
    );
    limiter.check({ scope: "portal:passcode-fail", key: "oak", limit: 2, windowMs: 60_000, now: 1000 });
    assert.equal(
      limiter.peek({ scope: "portal:passcode-fail", key: "oak", limit: 2, windowMs: 60_000, now: 1000 }).allowed,
      false
    );
  });
});

describe("portal Zod schemas", () => {
  it("validates portal settings updates and normalizes slug/color/welcome", () => {
    const parsed = portalSettingsUpdateSchema.safeParse({
      enabled: true,
      slug: "Oak Ridge Estates",
      passcode: "4829",
      brandColor: "#4198ce",
      welcome: "  Welcome home!  ",
      showBranding: false
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.slug, "oak-ridge-estates");
      assert.equal(parsed.data.passcode, "4829");
      assert.equal(parsed.data.brandColor, "#4198CE");
      assert.equal(parsed.data.welcome, "Welcome home!");
      assert.equal(parsed.data.showBranding, false);
    }

    const patch = portalSettingsPatchSchema.safeParse({
      enabled: true,
      slug: "Oak-Ridge",
      clearPasscode: true,
      brandColor: "#152232"
    });
    assert.equal(patch.success, true);
    assert.equal(
      portalSettingsPatchSchema.safeParse({ passcode: "1234", clearPasscode: true }).success,
      false
    );
    assert.equal(portalSettingsUpdateSchema.safeParse({ slug: "!!!" }).success, false);
    assert.equal(portalSettingsUpdateSchema.safeParse({ passcode: "12" }).success, false);
    assert.equal(portalSettingsUpdateSchema.safeParse({ brandColor: "blue" }).success, false);
  });

  it("validates resident ask and escalate payloads", () => {
    assert.equal(residentAskSchema.safeParse({ question: "Can I paint my door?" }).success, true);
    assert.equal(residentAskSchema.safeParse({ question: "hi" }).success, false);
    assert.equal(portalAskSchema.safeParse({ question: "Pool hours?" }).success, true);
    assert.equal(portalEscalateSchema.safeParse({ question: "Parking?" }).success, true);

    const escalated = residentEscalateSchema.safeParse({
      question: "Where do I request a guest parking pass?",
      senderName: "  ",
      senderContact: "resident@example.com"
    });
    assert.equal(escalated.success, true);
    if (escalated.success) {
      assert.equal(escalated.data.senderName, null);
      assert.equal(escalated.data.senderContact, "resident@example.com");
    }
    assert.equal(
      residentEscalateSchema.safeParse({ question: "Parking?", senderContact: "" }).success,
      false
    );
  });
});

describe("inbox types, citations, and row mappers", () => {
  it("validates channels, statuses, internal hrefs, and email addresses", () => {
    assert.equal(isInquiryChannel("email"), true);
    assert.equal(isInquiryChannel("carrier-pigeon"), false);
    assert.equal(isInquiryStatus("draft_ready"), true);
    assert.equal(isInquiryStatus("pending"), false);

    assert.equal(sanitizeInternalHref("/api/documents/123/view#page=4"), "/api/documents/123/view#page=4");
    assert.equal(sanitizeInternalHref("//evil.example/x"), null);
    assert.equal(sanitizeInternalHref("javascript:alert(1)"), null);

    assert.equal(extractEmailAddress("Jordan Patel <Jordan@Example.com>"), "jordan@example.com");
    assert.equal(extractEmailAddress("resident@hoa.org"), "resident@hoa.org");
    assert.equal(extractEmailAddress("+15555550100"), null);
  });

  it("parses citations with publishedForResidents and maps inquiry rows safely", () => {
    const citations = parseInboxCitations([
      {
        label: "S1",
        documentId: VALID_UUID,
        documentName: "Pool Rules.pdf",
        docType: "rules",
        effectiveDate: "2025-05-01",
        pageStart: 3,
        pageEnd: 4,
        chunkIndex: 4,
        publishedForResidents: false
      },
      {
        document_name: "CC&Rs.pdf",
        published_for_residents: true,
        page_start: 12,
        href: "https://evil.example/phish"
      },
      { bad: true }
    ]);

    assert.equal(citations.length, 2);
    assert.equal(citations[0].label, "S1");
    assert.equal(citations[0].publishedForResidents, false);
    assert.equal(formatCitationChipLabel(citations[0]), "Pool Rules.pdf, pp. 3–4");
    assert.equal(citations[1].publishedForResidents, true);
    assert.equal(citations[1].href, null);

    const inquiry = rowToResidentInquiry({
      id: VALID_UUID,
      org_id: VALID_UUID,
      property_id: VALID_UUID,
      channel: "portal",
      sender_name: "Alex",
      sender_contact: "alex@example.com",
      subject: null,
      question: "Are kayaks allowed on the patio?",
      status: "draft_ready",
      ai_draft_subject: "Re: Patio storage rules",
      ai_draft_body: "Per Pool Rules, pp. 3–4...",
      ai_citations: citations,
      reviewed_by: null,
      sent_at: null,
      created_at: "2026-12-18T00:00:00.000Z",
      updated_at: "2026-12-18T00:00:00.000Z"
    });
    assert.equal(inquiry.status, "draft_ready");
    assert.equal(inquiry.aiCitations.length, 2);
    assert.equal(inquiry.aiCitations[0].publishedForResidents, false);
  });
});
