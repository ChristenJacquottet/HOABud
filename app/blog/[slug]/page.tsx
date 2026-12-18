import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  Scale,
  ScanSearch,
  Sparkles
} from "lucide-react";
import { Bud } from "@/components/bud";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";
import { Button } from "@/components/ui/button";
import {
  BLOG_SLUGS,
  getBlogPost,
  getRelatedBlogPosts,
  type BlogAccentColor,
  type BlogContentBlock
} from "@/lib/blog/posts";
import {
  JsonLd,
  articleJsonLd,
  breadcrumbJsonLd,
  faqPageJsonLd
} from "@/lib/seo/site";
import { cn } from "@/lib/utils";

const ACCENT_BG: Record<BlogAccentColor, string> = {
  yellow: "bg-[var(--bb-yellow)] text-[#152232]",
  blue: "bg-[var(--bb-blue)] text-[#152232]",
  green: "bg-[var(--bb-green)] text-[#152232]"
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC"
});

function formatIsoDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

export function generateStaticParams() {
  return BLOG_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) {
    return {
      title: "Guide Not Found | HOA Bud"
    };
  }

  return {
    title: `${post.title} | HOA Bud`,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `/blog/${post.slug}`,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt
    }
  };
}

function renderContentBlock(block: BlogContentBlock, idx: number) {
  switch (block.type) {
    case "paragraph":
      return (
        <p key={idx} className="mt-4 text-base leading-[1.7] text-foreground sm:text-[17px]">
          {block.text}
        </p>
      );

    case "list":
      if (block.style === "checklist") {
        return (
          <ul key={idx} className="mt-5 flex flex-col gap-3">
            {block.items.map((item, itemIdx) => (
              <li
                key={itemIdx}
                className="flex items-start gap-3 rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow-sm"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-[6px] border-2 border-[#152232] bg-[var(--bb-green)] text-[#152232]"
                >
                  <Check className="size-3.5 stroke-[3]" />
                </span>
                <div className="text-[15px] leading-relaxed sm:text-base">
                  {item.title ? (
                    <strong className="block font-black text-foreground">{item.title}</strong>
                  ) : null}
                  <span className="text-muted-foreground">{item.text}</span>
                </div>
              </li>
            ))}
          </ul>
        );
      }

      if (block.style === "numbered") {
        return (
          <ol key={idx} className="mt-5 flex flex-col gap-3">
            {block.items.map((item, itemIdx) => (
              <li
                key={itemIdx}
                className="flex items-start gap-3 rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow-sm"
              >
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-[6px] border-2 border-[#152232] bg-[var(--bb-yellow)] text-xs font-black text-[#152232]"
                >
                  {itemIdx + 1}
                </span>
                <div className="text-[15px] leading-relaxed sm:text-base">
                  {item.title ? (
                    <strong className="block font-black text-foreground">{item.title}</strong>
                  ) : null}
                  <span className="text-muted-foreground">{item.text}</span>
                </div>
              </li>
            ))}
          </ol>
        );
      }

      return (
        <ul key={idx} className="mt-5 flex flex-col gap-3">
          {block.items.map((item, itemIdx) => (
            <li
              key={itemIdx}
              className="flex items-start gap-3 rounded-lg border-[3px] border-border bg-secondary p-4 text-foreground"
            >
              <span
                aria-hidden="true"
                className="mt-2 size-2.5 shrink-0 rotate-45 border border-[#152232] bg-[var(--bb-blue)]"
              />
              <div className="text-[15px] leading-relaxed sm:text-base">
                {item.title ? <strong className="font-black">{item.title}: </strong> : null}
                <span>{item.text}</span>
              </div>
            </li>
          ))}
        </ul>
      );

    case "table":
      return (
        <div
          key={idx}
          className="mt-6 overflow-hidden rounded-lg border-[3px] border-border bg-card bb-shadow"
        >
          {block.caption ? (
            <div className="border-b-[3px] border-border bg-secondary px-4 py-2.5 text-xs font-extrabold tracking-[0.04em] uppercase text-foreground">
              {block.caption}
            </div>
          ) : null}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm leading-relaxed sm:text-[15px]">
              <thead>
                <tr className="border-b-[3px] border-border bg-[#152232] text-[#FAF8F4]">
                  {block.headers.map((header) => (
                    <th
                      key={header}
                      scope="col"
                      className="px-4 py-3 text-xs font-extrabold tracking-[0.05em] uppercase"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className={cn(
                      "border-b border-border/20 last:border-b-0",
                      rowIdx % 2 === 1 ? "bg-secondary/60" : "bg-card"
                    )}
                  >
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className={cn(
                          "px-4 py-3 align-top",
                          cellIdx === 0 ? "font-extrabold text-foreground" : "text-foreground/90"
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

    case "quote":
      return (
        <figure
          key={idx}
          className="mt-5 rounded-lg border-[3px] border-[#152232] bg-[var(--bb-paper-fixed)] p-5 text-[#152232] bb-shadow"
        >
          <figcaption className="inline-block rounded-[6px] border-2 border-[#152232] bg-[var(--bb-yellow)] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase">
            {block.citation}
          </figcaption>
          <blockquote className="font-doc mt-3 text-[15px] leading-relaxed whitespace-pre-line sm:text-base">
            {block.text}
          </blockquote>
        </figure>
      );

    case "callout":
      return (
        <div
          key={idx}
          className={cn(
            "mt-6 rounded-lg border-[3px] border-[#152232] p-5 bb-shadow sm:p-6",
            ACCENT_BG[block.tone]
          )}
        >
          <p className="text-xs font-extrabold tracking-[0.05em] uppercase">{block.label}</p>
          <p className="mt-1.5 text-[15px] leading-relaxed font-bold sm:text-base">{block.text}</p>
          {block.cta || block.secondaryCta ? (
            <div className="mt-4 flex flex-wrap gap-3">
              {block.cta ? (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="border-[#152232] bg-[#FFFDF9] text-[#152232]"
                >
                  <Link href={block.cta.href}>
                    {block.cta.label}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
              {block.secondaryCta ? (
                <Button
                  asChild
                  size="sm"
                  className="border-[#152232] bg-[var(--bb-yellow)] text-[#152232]"
                >
                  <Link href={block.secondaryCta.href}>{block.secondaryCta.label}</Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      );
  }
}

export default async function BlogArticlePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = getRelatedBlogPosts(post.slug, 3);

  const articleLd = articleJsonLd({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    section: post.category,
    keywords: post.keyCitations,
    type: "Article"
  });

  const faqLd = faqPageJsonLd(post.faqs);

  const breadcrumbsLd = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Guides", path: "/blog" },
    { name: post.title, path: `/blog/${post.slug}` }
  ]);

  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      <PublicHeader compact />

      <JsonLd data={articleLd} />
      <JsonLd data={faqLd} />
      <JsonLd data={breadcrumbsLd} />

      <main className="flex-1">
        {/* Article Hero */}
        <section className="border-b-[4px] border-border bg-background pt-8 pb-10 sm:pt-12 sm:pb-12">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-border bg-card px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase bb-shadow-sm bb-press-sm"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                All HOA guides
              </Link>
              <span
                className={cn(
                  "inline-flex items-center rounded-[6px] border-2 border-[#152232] px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase",
                  ACCENT_BG[post.accentColor]
                )}
              >
                {post.topicBadge}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-border bg-secondary px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase">
                <Clock className="size-3.5" aria-hidden="true" />
                {post.readingTimeMinutes} min read
              </span>
              <span className="text-xs font-bold text-muted-foreground sm:ml-auto">
                Updated {formatIsoDate(post.updatedAt)}
              </span>
            </div>

            <h1 className="mt-5 max-w-[24ch] text-[clamp(2rem,4.4vw,3.65rem)] leading-[0.98] font-black tracking-[-0.04em]">
              {post.title}
            </h1>

            <p className="mt-4 max-w-[66ch] text-lg leading-relaxed text-muted-foreground sm:text-xl">
              {post.description}
            </p>

            <p className="mt-3 text-sm font-extrabold tracking-[0.03em] text-foreground uppercase">
              Audience: {post.audience}
            </p>

            {/* Informational-only disclaimer banner */}
            <div
              role="note"
              aria-label="Legal disclaimer"
              className="mt-6 flex max-w-[82ch] items-start gap-3 rounded-lg border-[3px] border-border bg-secondary p-4 text-foreground bb-shadow-sm"
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-[6px] border-2 border-[#152232] bg-[var(--bb-yellow)] text-[#152232]"
              >
                <Scale className="size-4" />
              </span>
              <p className="text-sm leading-relaxed font-medium">
                <strong className="font-black">Informational only — not legal advice.</strong>{" "}
                {post.disclaimer.replace(/^Informational only — not legal advice\.\s*/, "")}
              </p>
            </div>

            {/* Yellow GEO Quick-Answer Box */}
            <div className="mt-5 max-w-[82ch] rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] p-5 text-[#152232] bb-shadow sm:p-6">
              <p className="text-xs font-extrabold tracking-[0.06em] uppercase">
                Quick answer for HOA boards &amp; CAMs
              </p>
              <p className="mt-1.5 text-base leading-relaxed font-bold sm:text-lg">
                {post.quickAnswer}
              </p>
            </div>
          </div>
        </section>

        {/* Article Body + Sticky Sidebar */}
        <section className="py-10 sm:py-14">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-10 px-4 sm:px-7 lg:grid-cols-[minmax(0,1fr)_320px]">
            <article className="min-w-0 max-w-[760px]">
              <div className="flex flex-col gap-12">
                {post.sections.map((section, idx) => (
                  <section
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-24 border-t-[3px] border-border pt-7 first:border-t-0 first:pt-0"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        aria-hidden="true"
                        className="grid size-9 shrink-0 place-items-center rounded-[6px] border-2 border-[#152232] bg-[var(--bb-blue)] text-sm font-black text-[#152232]"
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h2 className="text-[clamp(1.45rem,2.7vw,2rem)] leading-[1.1] font-black tracking-[-0.025em]">
                        {section.heading}
                      </h2>
                    </div>

                    <div className="mt-2">{section.blocks.map(renderContentBlock)}</div>
                  </section>
                ))}

                {/* Verifiable Statutory & Primary Sources */}
                <section
                  id="sources"
                  className="scroll-mt-24 rounded-lg border-[3px] border-border bg-secondary p-6 bb-shadow"
                >
                  <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
                    Verified primary sources
                  </p>
                  <h2 className="mt-1 text-2xl leading-tight font-black tracking-[-0.025em]">
                    Statutes, Regulations &amp; Case Citations
                  </h2>
                  <ul className="mt-4 flex flex-col gap-3">
                    {post.sources.map((source) => (
                      <li
                        key={source.url}
                        className="rounded-lg border-2 border-border bg-card p-4 text-card-foreground"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-doc rounded-[6px] border-2 border-[#152232] bg-[var(--bb-yellow)] px-2.5 py-0.5 text-xs font-bold text-[#152232]">
                            {source.citation}
                          </span>
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.03em] uppercase underline decoration-2 underline-offset-4 hover:text-[var(--bb-deep)]"
                          >
                            Primary source
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        </div>
                        <p className="mt-2 text-base font-extrabold">{source.title}</p>
                        {source.note ? (
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {source.note}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>

                {/* FAQ Section */}
                <section id="faq" className="scroll-mt-24 border-t-[3px] border-border pt-8">
                  <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
                    Board &amp; manager Q&amp;A
                  </p>
                  <h2 className="mt-1 text-[clamp(1.6rem,3vw,2.25rem)] leading-tight font-black tracking-[-0.03em]">
                    Frequently asked questions
                  </h2>

                  <div className="mt-5 flex flex-col gap-3.5">
                    {post.faqs.map((faq, faqIdx) => (
                      <details
                        key={faq.q}
                        open={faqIdx === 0}
                        className="group rounded-lg border-[3px] border-border bg-card text-card-foreground bb-shadow"
                      >
                        <summary className="flex min-h-[58px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-base font-black tracking-[-0.015em] sm:text-lg [&::-webkit-details-marker]:hidden">
                          <span>{faq.q}</span>
                          <span
                            aria-hidden="true"
                            className="grid size-8 shrink-0 place-items-center rounded-[6px] border-2 border-[#152232] bg-[var(--bb-yellow)] text-xl leading-none font-black text-[#152232] group-open:bg-[var(--bb-blue)]"
                          >
                            <span className="group-open:hidden">+</span>
                            <span className="hidden group-open:inline">–</span>
                          </span>
                        </summary>
                        <p className="px-5 pb-5 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                          {faq.a}
                        </p>
                      </details>
                    ))}
                  </div>
                </section>
              </div>
            </article>

            {/* Sticky Sidebar */}
            <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
              <div className="rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow">
                <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
                  On this page
                </p>
                <nav aria-label="Table of contents" className="mt-3 flex flex-col gap-2">
                  {post.sections.map((section, idx) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="flex items-start gap-2.5 rounded-[6px] px-2 py-1 text-sm font-bold text-foreground underline-offset-4 hover:bg-secondary hover:underline"
                    >
                      <span className="font-doc text-xs font-bold text-muted-foreground">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{section.heading}</span>
                    </a>
                  ))}
                  <a
                    href="#sources"
                    className="flex items-start gap-2.5 rounded-[6px] px-2 py-1 text-sm font-bold text-foreground underline-offset-4 hover:bg-secondary hover:underline"
                  >
                    <span className="font-doc text-xs font-bold text-muted-foreground">SRC</span>
                    <span>Verified statutory sources</span>
                  </a>
                  <a
                    href="#faq"
                    className="flex items-start gap-2.5 rounded-[6px] px-2 py-1 text-sm font-bold text-foreground underline-offset-4 hover:bg-secondary hover:underline"
                  >
                    <span className="font-doc text-xs font-bold text-muted-foreground">FAQ</span>
                    <span>Frequently asked questions</span>
                  </a>
                </nav>
              </div>

              <div className="rounded-lg border-[3px] border-border bg-secondary p-5 bb-shadow">
                <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
                  Key citations covered
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {post.keyCitations.map((citation) => (
                    <span
                      key={citation}
                      className="font-doc rounded-[6px] border-2 border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground"
                    >
                      {citation}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border-[3px] border-[#152232] bg-[var(--bb-green)] p-5 text-[#152232] bb-shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-12 shrink-0 rounded-[6px] border-2 border-[#152232] bg-[#FFFDF9] p-1.5">
                    <Bud mood="found" className="w-full" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold tracking-[0.05em] uppercase">
                      Put this into practice
                    </p>
                    <p className="text-lg leading-tight font-black">Audit PDFs or test Bud live</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed font-bold">
                  Spot unsearchable scanned CC&amp;R pages locally or see page-highlighted rule
                  answers with zero signup.
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="w-full justify-between border-[#152232] bg-[#FFFDF9] text-[#152232]"
                  >
                    <Link href="/tools/ccr-ocr-checker">
                      <span className="inline-flex items-center gap-2">
                        <ScanSearch className="size-4" aria-hidden="true" />
                        CC&amp;R OCR Checker
                      </span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    className="w-full justify-between border-[#152232] bg-[var(--bb-yellow)] text-[#152232]"
                  >
                    <Link href="/demo">
                      <span className="inline-flex items-center gap-2">
                        <Sparkles className="size-4" aria-hidden="true" />
                        Try live demo
                      </span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Related Articles */}
        <section className="border-y-[4px] border-border bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
                  Keep reading
                </p>
                <h2 className="mt-1 text-[clamp(1.6rem,3vw,2.4rem)] leading-tight font-black tracking-[-0.03em]">
                  Related HOA board &amp; CAM guides
                </h2>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/blog">View all guides</Link>
              </Button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedPosts.map((related) => (
                <article
                  key={related.slug}
                  className="flex flex-col rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-block rounded-[6px] border-2 border-[#152232] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase",
                        ACCENT_BG[related.accentColor]
                      )}
                    >
                      {related.topicBadge}
                    </span>
                    <span className="text-xs font-extrabold text-muted-foreground uppercase">
                      {related.readingTimeMinutes} min read
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg leading-snug font-black tracking-[-0.02em]">
                    <Link
                      href={`/blog/${related.slug}`}
                      className="underline-offset-4 hover:underline hover:decoration-2"
                    >
                      {related.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {related.description}
                  </p>
                  <div className="mt-auto pt-4">
                    <Button asChild variant="outline" size="sm" className="w-full justify-between">
                      <Link href={`/blog/${related.slug}`}>
                        <span className="inline-flex items-center gap-2">
                          <BookOpen className="size-4" aria-hidden="true" />
                          Read guide
                        </span>
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA Band (/demo + /signup) */}
        <section className="bg-[var(--bb-blue)] py-14 text-[#152232] sm:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-7 px-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:px-7 lg:grid-cols-[160px_minmax(0,1fr)_auto] lg:gap-10">
            <div className="w-[110px] -rotate-3 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-4 pt-4 pb-2.5 shadow-[7px_7px_0_#152232] sm:w-full motion-reduce:rotate-0">
              <Bud mood="idle" className="w-full" />
            </div>
            <div>
              <h2 className="text-[clamp(1.9rem,4vw,3.4rem)] leading-[0.98] font-black tracking-[-0.035em]">
                Every answer shows the page.
              </h2>
              <p className="mt-2.5 max-w-[46ch] text-base font-bold sm:text-lg">
                Upload your CC&amp;Rs, bylaws, and scanned amendments—or test Bud right now inside
                Magnolia Creek HOA.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-1">
              <Button asChild size="lg" className="border-[#152232] bg-[var(--bb-yellow)] text-[#152232]">
                <Link href="/signup">Start 14 days free</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-[#152232] bg-[#FFFDF9] text-[#152232]"
              >
                <Link href="/demo">Try live demo</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
