import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  BLOG_LEGAL_DISCLAIMER,
  BLOG_POSTS,
  BLOG_SLUGS,
  countWords,
  getBlogPost,
  getRelatedBlogPosts
} from "../lib/blog/posts.ts";
import { articleJsonLd, faqPageJsonLd, serializeJsonLd } from "../lib/seo/site.ts";

const EXPECTED_SLUGS = [
  "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy",
  "why-ctrl-f-fails-on-scanned-hoa-ccrs",
  "texas-hoa-governing-documents-chapter-209-guide",
  "florida-hb-1203-hb-1021-hoa-condo-records-checklist",
  "california-davis-stirling-hoa-document-requests-guide",
  "how-hoa-boards-avoid-unauthorized-practice-of-law"
] as const;

test("BLOG_SLUGS and BLOG_POSTS match the 6 cornerstone guides with unique slugs and metadata", () => {
  assert.deepEqual([...BLOG_SLUGS], [...EXPECTED_SLUGS]);
  assert.equal(BLOG_POSTS.length, 6);

  const slugSet = new Set(BLOG_POSTS.map((post) => post.slug));
  const titleSet = new Set(BLOG_POSTS.map((post) => post.title));
  const descriptionSet = new Set(BLOG_POSTS.map((post) => post.description));

  assert.equal(slugSet.size, 6, "All blog slugs must be unique");
  assert.equal(titleSet.size, 6, "All blog titles must be unique");
  assert.equal(descriptionSet.size, 6, "All blog descriptions must be unique");

  for (const slug of EXPECTED_SLUGS) {
    const post = getBlogPost(slug);
    assert.ok(post, `Expected getBlogPost("${slug}") to return a post`);
    assert.equal(post.slug, slug);
  }

  assert.equal(getBlogPost("does-not-exist"), undefined);
  assert.equal(getBlogPost(""), undefined);
});

test("every guide has a 45-60 word GEO quick answer, board/CAM focus, and legal disclaimer", () => {
  assert.match(BLOG_LEGAL_DISCLAIMER, /Informational only — not legal advice/);

  for (const post of BLOG_POSTS) {
    assert.ok(post.description.length >= 60, `${post.slug} description is too short`);
    assert.ok(post.readingTimeMinutes >= 5 && post.readingTimeMinutes <= 15);
    assert.match(post.publishedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(post.updatedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(post.audience, /board|CAM|manager/i, `${post.slug} should target boards/CAMs`);
    assert.match(
      post.disclaimer,
      /Informational only — not legal advice/,
      `${post.slug} missing legal disclaimer`
    );

    const words = countWords(post.quickAnswer);
    assert.ok(
      words >= 45 && words <= 60,
      `${post.slug} quickAnswer has ${words} words (expected 45-60)`
    );
  }
});

test("every guide has non-empty structured sections, tables/checklists, verified sources, and 3-4 FAQs", () => {
  for (const post of BLOG_POSTS) {
    assert.ok(post.sections.length >= 3, `${post.slug} needs at least 3 sections`);

    const sectionIds = new Set<string>();
    let hasStructuredTableOrChecklist = false;
    let hasCta = false;

    for (const section of post.sections) {
      assert.ok(section.id.trim().length > 0);
      assert.ok(!sectionIds.has(section.id), `Duplicate section id ${section.id} in ${post.slug}`);
      sectionIds.add(section.id);
      assert.ok(section.heading.trim().length > 0);
      assert.ok(section.blocks.length > 0, `Section ${section.id} in ${post.slug} is empty`);

      for (const block of section.blocks) {
        if (block.type === "table") {
          assert.ok(block.headers.length >= 2);
          assert.ok(block.rows.length >= 2);
          hasStructuredTableOrChecklist = true;
        }
        if (block.type === "list") {
          assert.ok(block.items.length >= 2);
          if (block.style === "checklist") {
            hasStructuredTableOrChecklist = true;
          }
        }
        if (block.type === "callout" && block.cta) {
          hasCta = true;
        }
      }
    }

    assert.ok(
      hasStructuredTableOrChecklist,
      `${post.slug} must include at least one table or checklist`
    );
    assert.ok(hasCta, `${post.slug} must include at least one natural CTA`);

    assert.ok(post.sources.length >= 3, `${post.slug} should cite at least 3 verified sources`);
    for (const source of post.sources) {
      assert.ok(source.title.trim().length > 0);
      assert.ok(source.citation.trim().length > 0);
      const parsed = new URL(source.url);
      assert.equal(parsed.protocol, "https:", `Source ${source.url} must use HTTPS`);
      assert.ok(
        !parsed.hostname.includes("vertexaisearch.cloud.google.com"),
        `Source ${source.url} must be a direct canonical URL, not a redirect`
      );
      assert.ok(!parsed.hostname.includes("example.com"));
    }

    assert.ok(
      post.faqs.length >= 3 && post.faqs.length <= 4,
      `${post.slug} has ${post.faqs.length} FAQs (expected 3-4)`
    );
    for (const faq of post.faqs) {
      assert.ok(faq.q.trim().endsWith("?"));
      assert.ok(faq.a.trim().length >= 40);
    }

    const related = getRelatedBlogPosts(post.slug, 3);
    assert.equal(related.length, 3);
    assert.ok(related.every((item) => item.slug !== post.slug));
    assert.equal(new Set(related.map((item) => item.slug)).size, 3);
  }
});

test("Article and FAQPage JSON-LD serialize cleanly and escape closing script tags", () => {
  for (const post of BLOG_POSTS) {
    const articleLd = articleJsonLd({
      title: post.title,
      description: post.description,
      path: `/blog/${post.slug}`,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      section: post.category,
      keywords: post.keyCitations
    });
    const faqLd = faqPageJsonLd(post.faqs);

    assert.equal(articleLd["@type"], "Article");
    assert.equal(faqLd["@type"], "FAQPage");
    assert.equal(faqLd.mainEntity.length, post.faqs.length);
  }

  const unsafeJson = serializeJsonLd({ html: "</script><script>alert(1)</script>" });
  assert.ok(!unsafeJson.includes("</script>"));
  assert.ok(unsafeJson.includes("<\\/script>"));
});

test("blog UI files follow Bold Buddy palette without red classes or hex values", () => {
  const root = process.cwd();
  const files = [
    "lib/blog/posts.ts",
    "components/blog/blog-hub.tsx",
    "app/blog/page.tsx",
    "app/blog/[slug]/page.tsx"
  ];

  for (const relPath of files) {
    const source = fs.readFileSync(path.join(root, relPath), "utf8");
    assert.doesNotMatch(
      source,
      /\b(?:bg|text|border)-red-\d+\b|#(?:ef4444|dc2626|b91c1c|f87171)\b/i,
      `${relPath} must not use red styling`
    );
  }
});
