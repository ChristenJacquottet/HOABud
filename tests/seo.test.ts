import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import robots from "../app/robots.ts";
import { DEFAULT_TRIAL_DAYS, MAX_OCR_PAGES_PER_DOCUMENT, PLANS, TRIAL_LIMITS, TRIAL_OCR_PAGE_LIMIT } from "../lib/billing/plans.ts";
import {
  absoluteUrl,
  articleJsonLd,
  breadcrumbJsonLd,
  faqPageJsonLd,
  JsonLd,
  organizationJsonLd,
  serializeJsonLd,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  softwareApplicationJsonLd
} from "../lib/seo/site.ts";

describe("lib/seo/site constants and absoluteUrl", () => {
  it("exports canonical site constants", () => {
    assert.equal(SITE_URL, "https://hoabud.com");
    assert.equal(SITE_NAME, "HOA Bud");
    assert.ok(SITE_DESCRIPTION.length > 40);
  });

  it("resolves relative paths, root paths, full URLs, and protocol-relative inputs safely", () => {
    assert.equal(absoluteUrl("/"), "https://hoabud.com/");
    assert.equal(absoluteUrl(""), "https://hoabud.com/");
    assert.equal(absoluteUrl("   "), "https://hoabud.com/");
    assert.equal(absoluteUrl("/demo"), "https://hoabud.com/demo");
    assert.equal(absoluteUrl("tools/ccr-ocr-checker"), "https://hoabud.com/tools/ccr-ocr-checker");
    assert.equal(absoluteUrl("/blog/ccrs-guide#section-2"), "https://hoabud.com/blog/ccrs-guide#section-2");
    assert.equal(absoluteUrl("https://hoabud.com/compare"), "https://hoabud.com/compare");
    assert.equal(absoluteUrl("//evil.example/phish"), "https://hoabud.com/evil.example/phish");
  });
});

describe("JSON-LD builders", () => {
  it("builds valid Organization JSON-LD", () => {
    const org = organizationJsonLd();
    assert.equal(org["@context"], "https://schema.org");
    assert.equal(org["@type"], "Organization");
    assert.equal(org.name, "HOA Bud");
    assert.equal(org.url, "https://hoabud.com");
    assert.equal(org.email, "hello@hoabud.com");
    assert.ok(org.logo.url.startsWith("https://hoabud.com/"));
  });

  it("builds SoftwareApplication JSON-LD matching lib/billing/plans.ts", () => {
    const app = softwareApplicationJsonLd();
    assert.equal(app["@context"], "https://schema.org");
    assert.equal(app["@type"], "SoftwareApplication");
    assert.equal(app.name, "HOA Bud");
    assert.equal(app.applicationCategory, "BusinessApplication");
    assert.equal(app.offers["@type"], "AggregateOffer");
    assert.equal(app.offers.priceCurrency, "USD");
    assert.equal(app.offers.lowPrice, PLANS.board.monthlyPrice);
    assert.equal(app.offers.highPrice, PLANS.scale.monthlyPrice);
    assert.equal(app.offers.offerCount, 4);
    assert.deepEqual(
      app.offers.offers.map((offer) => [offer.name, offer.price]),
      [
        ["Board Plan", PLANS.board.monthlyPrice],
        ["Portfolio Plan", PLANS.portfolio.monthlyPrice],
        ["Firm Plan", PLANS.firm.monthlyPrice],
        ["Scale Plan", PLANS.scale.monthlyPrice]
      ]
    );
  });

  it("builds FAQPage JSON-LD from both { question, answer } and { q, a } shapes", () => {
    const faq = faqPageJsonLd([
      { question: "Do you make things up?", answer: "No, only cited answers." },
      { q: "Is this legal advice?", a: "No, informational only." }
    ]);
    assert.equal(faq["@context"], "https://schema.org");
    assert.equal(faq["@type"], "FAQPage");
    assert.equal(faq.mainEntity.length, 2);
    assert.equal(faq.mainEntity[0]?.name, "Do you make things up?");
    assert.equal(faq.mainEntity[0]?.acceptedAnswer.text, "No, only cited answers.");
    assert.equal(faq.mainEntity[1]?.name, "Is this legal advice?");
    assert.equal(faq.mainEntity[1]?.acceptedAnswer.text, "No, informational only.");
  });

  it("builds Article JSON-LD with resolved URLs and publisher", () => {
    const article = articleJsonLd({
      title: "How to Search Scanned 1987 HOA CC&Rs",
      description: "OCR and page-locked citations for legacy PDFs.",
      path: "/blog/scanned-ccrs-ocr",
      publishedTime: "2026-12-01T00:00:00Z",
      type: "BlogPosting",
      section: "Guides",
      keywords: ["HOA", "OCR", "CC&Rs"]
    });
    assert.equal(article["@context"], "https://schema.org");
    assert.equal(article["@type"], "BlogPosting");
    assert.equal(article.headline, "How to Search Scanned 1987 HOA CC&Rs");
    assert.equal(article.url, "https://hoabud.com/blog/scanned-ccrs-ocr");
    assert.equal(article.dateModified, "2026-12-01T00:00:00Z");
    assert.equal(article.author["@type"], "Organization");
    assert.equal(article.publisher.name, "HOA Bud");
    assert.deepEqual(article.keywords, ["HOA", "OCR", "CC&Rs"]);
  });

  it("builds BreadcrumbList JSON-LD with 1-based positions and absolute URLs", () => {
    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Tools", path: "/tools/ccr-ocr-checker" }
    ]);
    assert.equal(crumbs["@context"], "https://schema.org");
    assert.equal(crumbs["@type"], "BreadcrumbList");
    assert.deepEqual(crumbs.itemListElement, [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://hoabud.com/" },
      {
        "@type": "ListItem",
        position: 2,
        name: "Tools",
        item: "https://hoabud.com/tools/ccr-ocr-checker"
      }
    ]);
  });
});

describe("JSON-LD XSS escaping and <JsonLd /> component", () => {
  it("escapes </ to <\\/ so </script> injection cannot break out of script tags", () => {
    const malicious = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      payload: "</script><script>alert('xss')</script>",
      upper: "</SCRIPT>",
      comment: "<!-- <script> -->"
    };

    const serialized = serializeJsonLd(malicious);
    assert.equal(/<\/script/i.test(serialized), false);
    assert.equal(serialized.includes("</"), false);
    assert.equal(serialized.includes("<!--"), false);
    assert.ok(serialized.includes("<\\/script>"));
    assert.deepEqual(JSON.parse(serialized), malicious);

    const html = renderToStaticMarkup(createElement(JsonLd, { data: malicious }));
    assert.ok(html.startsWith('<script type="application/ld+json">'));
    assert.ok(html.endsWith("</script>"));
    const inner = html.slice('<script type="application/ld+json">'.length, -"</script>".length);
    assert.equal(/<\/script/i.test(inner), false);
    assert.equal(inner.includes("</"), false);
    assert.deepEqual(JSON.parse(inner), malicious);
  });
});

describe("app/robots.ts", () => {
  it("welcomes search and AI bots on public routes, disallows private app routes, and points to sitemap.xml", () => {
    const config = robots();
    assert.equal(config.sitemap, "https://hoabud.com/sitemap.xml");
    assert.ok(Array.isArray(config.rules));
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];

    const expectedBots = [
      "*",
      "Googlebot",
      "OAI-SearchBot",
      "GPTBot",
      "ClaudeBot",
      "PerplexityBot",
      "Applebot-Extended"
    ];
    const expectedDisallow = [
      "/api/",
      "/chat",
      "/dashboard",
      "/documents",
      "/settings",
      "/welcome",
      "/invite"
    ];

    for (const bot of expectedBots) {
      const rule = rules.find((entry) =>
        Array.isArray(entry.userAgent) ? entry.userAgent.includes(bot) : entry.userAgent === bot
      );
      assert.ok(rule, `Missing robots rule for ${bot}`);
      assert.equal(rule.allow, "/");
      for (const path of expectedDisallow) {
        const disallowed = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
        assert.ok(disallowed.includes(path), `Bot ${bot} must disallow ${path}`);
      }
    }
  });
});

describe("public/llms.txt and public/llms-full.txt", () => {
  const root = process.cwd();
  const llmsPath = join(root, "public", "llms.txt");
  const llmsFullPath = join(root, "public", "llms-full.txt");

  it("both files exist and cover core product facts, truthful pricing, RLS, OCR, disclaimer, and links", () => {
    assert.equal(existsSync(llmsPath), true, "public/llms.txt must exist");
    assert.equal(existsSync(llmsFullPath), true, "public/llms-full.txt must exist");

    const requiredLinks = [
      "/demo",
      "/tools/ccr-ocr-checker",
      "/tools/cam-roi-calculator",
      "/for",
      "/compare",
      "/blog",
      "/privacy",
      "/terms",
      "/data-deletion"
    ];

    for (const [label, filePath] of [
      ["llms.txt", llmsPath],
      ["llms-full.txt", llmsFullPath]
    ] as const) {
      const content = readFileSync(filePath, "utf8");
      assert.ok(content.includes("# HOA Bud"), `${label} must start with HOA Bud heading`);
      assert.ok(content.includes("https://hoabud.com"), `${label} must reference https://hoabud.com`);
      assert.ok(content.includes("Row-Level Security") || content.includes("RLS"), `${label} must document RLS`);
      assert.ok(content.includes("OCR"), `${label} must document OCR`);
      assert.ok(content.toLowerCase().includes("not legal advice") || content.toLowerCase().includes("does not provide legal advice"), `${label} must include non-legal-advice disclaimer`);

      // Truthful pricing & trial caps from lib/billing/plans.ts
      assert.ok(content.includes(`${DEFAULT_TRIAL_DAYS}-Day Free Trial`), `${label} must mention ${DEFAULT_TRIAL_DAYS}-day free trial`);
      assert.ok(content.includes(`${TRIAL_LIMITS.communities} communities`), `${label} must mention trial communities limit`);
      assert.ok(content.includes(`${TRIAL_LIMITS.documents} PDFs`), `${label} must mention trial PDF limit`);
      assert.ok(content.includes(`${TRIAL_LIMITS.questions} questions`), `${label} must mention trial questions limit`);
      assert.ok(content.includes(`${TRIAL_OCR_PAGE_LIMIT}`), `${label} must mention trial OCR page cap`);
      assert.ok(content.includes(`${MAX_OCR_PAGES_PER_DOCUMENT}`), `${label} must mention per-doc OCR cap`);
      assert.ok(content.includes(`$${PLANS.board.monthlyPrice}`), `${label} must include Board price`);
      assert.ok(content.includes(`$${PLANS.portfolio.monthlyPrice}`), `${label} must include Portfolio price`);
      assert.ok(content.includes(`$${PLANS.firm.monthlyPrice}`), `${label} must include Firm price`);
      assert.ok(content.includes(`$${PLANS.scale.monthlyPrice}`), `${label} must include Scale price`);

      for (const link of requiredLinks) {
        assert.ok(
          content.includes(`https://hoabud.com${link}`),
          `${label} must link to https://hoabud.com${link}`
        );
      }
    }
  });
});
