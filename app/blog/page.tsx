import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Scale, ScanSearch, Sparkles } from "lucide-react";
import { BlogHub } from "@/components/blog/blog-hub";
import { Bud } from "@/components/bud";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";
import { Button } from "@/components/ui/button";
import { BLOG_LEGAL_DISCLAIMER, BLOG_POSTS } from "@/lib/blog/posts";
import { JsonLd, absoluteUrl, breadcrumbJsonLd } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "HOA Board & CAM Compliance Guides | HOA Bud Blog",
  description:
    "Statute-cited playbooks for HOA boards and community association managers covering CC&R hierarchy, scanned PDF OCR fixes, Texas Chapter 209, Florida HB 1203 & HB 1021, California Davis-Stirling, and UPL risk.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "HOA Board & CAM Compliance Guides | HOA Bud Blog",
    description:
      "Cornerstone guides on HOA governing documents, OCR searchability, and state compliance for boards and managers.",
    url: "/blog",
    type: "website"
  }
};

export default function BlogIndexPage() {
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "HOA Bud Guides for Boards & Community Managers",
    url: absoluteUrl("/blog"),
    description:
      "Statute-cited operational guides for HOA boards and community association managers.",
    blogPost: BLOG_POSTS.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      url: absoluteUrl(`/blog/${post.slug}`),
      datePublished: post.publishedAt,
      dateModified: post.updatedAt
    }))
  };

  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Guides", path: "/blog" }
  ]);

  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      <PublicHeader compact />

      <JsonLd data={collectionJsonLd} />
      <JsonLd data={breadcrumbs} />

      <main className="flex-1">
        {/* Hero */}
        <section className="py-10 sm:py-14 lg:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-8 px-4 sm:px-7 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-[6px] border-2 border-[#152232] bg-[var(--bb-green)] px-3 py-1 text-xs font-extrabold tracking-[0.05em] uppercase text-[#152232] bb-shadow-sm">
                  HOA Boards &amp; CAM Playbooks
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-border bg-secondary px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase text-foreground">
                  <Scale className="size-3.5" aria-hidden="true" />
                  Informational only — not legal advice
                </span>
              </div>

              <h1 className="mt-5 text-[clamp(2.35rem,5vw,4.35rem)] leading-[0.95] font-black tracking-[-0.045em]">
                Statute-cited guides for{" "}
                <span className="inline-block -rotate-[0.8deg] rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] px-3 pt-0.5 pb-1 text-[#152232] bb-shadow-sm motion-reduce:rotate-0">
                  boards &amp; CAMs.
                </span>
              </h1>

              <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-muted-foreground sm:text-xl">
                Plain-English operational briefings on governing document hierarchy, unsearchable
                1980s CC&amp;R scans, Texas Chapter 209, Florida HB 1203 &amp; HB 1021, California
                Davis-Stirling requests, and UPL guardrails.
              </p>

              <p className="mt-4 max-w-[66ch] rounded-lg border-[3px] border-border bg-secondary px-4 py-3 text-sm leading-relaxed font-medium text-foreground">
                <strong className="font-black">Informational only — not legal advice:</strong>{" "}
                {BLOG_LEGAL_DISCLAIMER.replace(/^Informational only — not legal advice\.\s*/, "")}
              </p>
            </div>

            <div className="mx-auto flex w-full max-w-[290px] items-center justify-center">
              <div className="w-48 -rotate-2 rounded-lg border-[3px] border-border bg-[var(--bb-paper-fixed)] px-6 pt-6 pb-4 bb-shadow-lg sm:w-56 motion-reduce:rotate-0">
                <Bud mood="found" className="w-full" />
              </div>
            </div>
          </div>
        </section>

        {/* Callout card for /tools/ccr-ocr-checker and /demo */}
        <section className="pb-12 sm:pb-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="flex flex-col justify-between rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] p-6 text-[#152232] bb-shadow-lg sm:p-7">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-[#152232] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase">
                    <ScanSearch className="size-3.5" aria-hidden="true" />
                    Free browser PDF audit
                  </span>
                  <h2 className="mt-3 text-2xl leading-tight font-black tracking-[-0.025em] sm:text-3xl">
                    CC&amp;R Searchability &amp; OCR Checker
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed font-bold sm:text-base">
                    Drop any HOA PDF to inspect up to 300 pages 100% locally in your browser. Spot
                    image-only pages and recorder-stamp traps where Ctrl+F silently fails.
                  </p>
                </div>
                <div className="mt-5">
                  <Button
                    asChild
                    variant="outline"
                    size="default"
                    className="border-[#152232] bg-[#FFFDF9] text-[#152232]"
                  >
                    <Link href="/tools/ccr-ocr-checker">
                      Audit a PDF free
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-lg border-[3px] border-[#152232] bg-[var(--bb-blue)] p-6 text-[#152232] bb-shadow-lg sm:p-7">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-[#152232] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    No sign-up needed
                  </span>
                  <h2 className="mt-3 text-2xl leading-tight font-black tracking-[-0.025em] sm:text-3xl">
                    Try Magnolia Creek Live Demo
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed font-bold sm:text-base">
                    Ask plain-English questions across sample CC&amp;Rs, a 2024 Amendment, and Pool
                    Rules—then click any citation to jump straight to the highlighted PDF page.
                  </p>
                </div>
                <div className="mt-5">
                  <Button
                    asChild
                    size="default"
                    className="border-[#152232] bg-[var(--bb-yellow)] text-[#152232]"
                  >
                    <Link href="/demo">
                      Open live demo
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filterable Cornerstone Guides */}
        <section className="border-y-[4px] border-border bg-secondary py-14 sm:py-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-[clamp(1.85rem,3.6vw,3rem)] leading-[1.02] font-black tracking-[-0.035em]">
                  Cornerstone HOA Guides
                </h2>
                <p className="mt-2 max-w-[58ch] text-base text-muted-foreground sm:text-lg">
                  Every guide includes a quick-answer summary, structured checklists or tables, and
                  direct links to official statutes.
                </p>
              </div>
            </div>

            <BlogHub posts={BLOG_POSTS} />
          </div>
        </section>

        {/* Bottom CTA Band */}
        <section className="bg-[var(--bb-green)] py-14 text-[#152232] sm:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-7 px-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:px-7 lg:grid-cols-[160px_minmax(0,1fr)_auto] lg:gap-10">
            <div className="w-[110px] -rotate-3 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-4 pt-4 pb-2.5 shadow-[7px_7px_0_#152232] sm:w-full motion-reduce:rotate-0">
              <Bud mood="idle" className="w-full" />
            </div>
            <div>
              <h2 className="text-[clamp(1.9rem,4vw,3.4rem)] leading-[0.98] font-black tracking-[-0.035em]">
                Bring your worst 1987 scan.
              </h2>
              <p className="mt-2.5 max-w-[46ch] text-base font-bold sm:text-lg">
                Upload your community&apos;s governing documents, ask in plain English, and verify
                every answer on the cited PDF page.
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
