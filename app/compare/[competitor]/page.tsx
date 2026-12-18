import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Scale } from "lucide-react";
import { Bud } from "@/components/bud";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";
import {
  BofuActionRow,
  BofuBreadcrumbs,
  BofuCtaBand,
  BofuFaqSection,
  DirectAnswerBox,
  GuardrailBanner,
  PublishedPricingStrip
} from "@/components/marketing/bofu-shared";
import {
  COMPARE_LIST,
  COMPARE_SLUGS,
  SITE_URL,
  getComparePage,
  getPmsCompanion
} from "@/lib/marketing/pms-and-compare";
import { JsonLd, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo/site";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return COMPARE_SLUGS.map((competitor) => ({ competitor }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ competitor: string }>;
}): Promise<Metadata> {
  const { competitor } = await params;
  const page = getComparePage(competitor);
  if (!page) {
    return { title: "Comparison Not Found | HOA Bud" };
  }

  const canonical = `${SITE_URL}/compare/${page.slug}`;
  return {
    title: page.seoTitle,
    description: page.seoDescription,
    alternates: { canonical },
    openGraph: {
      title: page.seoTitle,
      description: page.seoDescription,
      url: canonical,
      type: "article"
    },
    twitter: {
      card: "summary_large_image",
      title: page.seoTitle,
      description: page.seoDescription
    }
  };
}

export default async function CompareDetailPage({
  params
}: {
  params: Promise<{ competitor: string }>;
}) {
  const { competitor } = await params;
  const page = getComparePage(competitor);
  if (!page) notFound();

  const relatedPms = getPmsCompanion(page.relatedPmsSlug);
  const siblingCompares = COMPARE_LIST.filter((item) => item.slug !== page.slug);

  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Comparisons", path: "/compare" },
    { name: `${page.shortName} vs. HOA Bud`, path: `/compare/${page.slug}` }
  ]);
  const faqSchema = faqPageJsonLd(page.faqs);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <JsonLd data={breadcrumbs} />
      <JsonLd data={faqSchema} />

      <PublicHeader compact />
      <BofuBreadcrumbs
        activeSection="compare"
        items={[
          { name: "Home", path: "/" },
          { name: "Comparisons", path: "/compare" },
          { name: `${page.shortName} vs. HOA Bud`, path: `/compare/${page.slug}` }
        ]}
      />

      <main>
        {/* Hero + Direct Answer */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-8 px-4 sm:px-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-[6px] border-2 border-border bg-[var(--bb-green)] px-3 py-1 text-xs font-black tracking-[0.06em] uppercase text-[#152232] bb-shadow-sm">
                  {page.shortName} vs. HOA Bud
                </span>
                <span className="rounded-[6px] border-2 border-border bg-card px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase text-card-foreground">
                  {page.categoryBadge}
                </span>
              </div>
              <h1 className="mt-4 text-[clamp(2.15rem,4.6vw,3.7rem)] leading-[0.98] font-black tracking-[-0.04em]">
                {page.headline}
              </h1>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed sm:text-[19px]">{page.subheadline}</p>
              <BofuActionRow className="mt-7" />
              <p className="mt-4 text-sm font-bold text-muted-foreground">
                14-day free trial (5 communities, 5 seats, 50 PDFs, 150 questions) · No card required · Reviewed{" "}
                {page.updatedAt}
              </p>
            </div>

            <div className="space-y-5">
              <DirectAnswerBox
                label="Side-by-side summary"
                accent={page.cardAccent}
                rightBadge="Transparent $49–$699+"
                answer={page.geoDirectAnswer}
              />
              <div className="flex items-center gap-4 rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow">
                <div className="w-16 shrink-0 rounded-lg border-2 border-border bg-[var(--bb-paper-fixed)] p-2">
                  <Bud mood="found" className="w-full" />
                </div>
                <div className="text-sm leading-snug">
                  <p className="font-black">See passage-level highlighting right now</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Click any citation in our{" "}
                    <Link href="/demo" className="font-extrabold text-foreground underline underline-offset-4">
                      live Magnolia Creek demo
                    </Link>{" "}
                    or audit your own scan with our{" "}
                    <Link
                      href="/tools/ccr-ocr-checker"
                      className="font-extrabold text-foreground underline underline-offset-4"
                    >
                      free OCR checker
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Honest Side-by-Side Comparison Matrix */}
        <section className="border-y-[4px] border-border bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 max-w-[70ch]">
              <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                Honest comparison matrix
              </p>
              <h2 className="mt-1 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
                {page.competitorName} vs. HOA Bud across 7 operational dimensions
              </h2>
            </div>

            <div className="overflow-x-auto rounded-lg border-[3px] border-border bg-card text-card-foreground bb-shadow-lg">
              <table className="w-full min-w-[760px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b-[3px] border-border bg-[#152232] text-[#FAF8F4]">
                    <th scope="col" className="px-5 py-4 font-black tracking-[0.03em] uppercase">
                      Dimension
                    </th>
                    <th scope="col" className="px-5 py-4 font-black tracking-[0.03em] uppercase">
                      {page.shortName}
                    </th>
                    <th
                      scope="col"
                      className="border-x-[3px] border-border bg-[#4198CE] px-5 py-4 font-black tracking-[0.03em] uppercase text-[#152232]"
                    >
                      HOA Bud
                    </th>
                    <th scope="col" className="px-5 py-4 font-black tracking-[0.03em] uppercase">
                      Buyer takeaway
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.matrix.map((row, index) => (
                    <tr
                      key={row.dimension}
                      className={cn(
                        "border-b-[2px] border-border/30 last:border-b-0",
                        index % 2 === 1 ? "bg-secondary/50" : "bg-card"
                      )}
                    >
                      <th scope="row" className="align-top px-5 py-4 font-black text-foreground">
                        {row.dimension}
                      </th>
                      <td className="align-top px-5 py-4 leading-relaxed">{row.alternativeValue}</td>
                      <td className="align-top border-x-[3px] border-border/40 px-5 py-4 leading-relaxed font-bold">
                        {row.hoaBudValue}
                      </td>
                      <td className="align-top px-5 py-4 text-sm leading-relaxed font-bold text-foreground/85">
                        {row.buyerTakeaway}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-5 rounded-lg border-[3px] border-border bg-card px-5 py-4 text-sm leading-relaxed text-card-foreground bb-shadow-sm">
              <strong className="font-black">Evidence &amp; fairness note:</strong> {page.fairDisclosureNote}
            </p>
          </div>
        </section>

        {/* When to choose Alternative vs. HOA Bud */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-[66ch]">
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                  Fit decision guide
                </p>
                <h2 className="mt-1 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
                  Which tool fits your team best?
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-border bg-secondary px-3 py-1 text-xs font-black uppercase">
                <Scale className="size-3.5" aria-hidden="true" />
                Straight buyer guidance
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow-lg sm:p-7">
                <span className="inline-block rounded-[6px] border-2 border-border bg-secondary px-2.5 py-0.5 text-xs font-black tracking-[0.05em] uppercase">
                  Pick the alternative when…
                </span>
                <h3 className="mt-3 text-2xl leading-tight font-black tracking-[-0.025em]">
                  {page.whenToChooseAlternative.heading}
                </h3>
                <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
                  {page.whenToChooseAlternative.intro}
                </p>
                <ul className="mt-4 space-y-3">
                  {page.whenToChooseAlternative.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-[15px] leading-relaxed font-medium">
                      <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-[4px] border-2 border-border bg-secondary text-xs font-black">
                        →
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border-[3px] border-border bg-[var(--bb-green)] p-6 text-[#152232] bb-shadow-lg sm:p-7">
                <span className="inline-block rounded-[6px] border-2 border-[#152232] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-black tracking-[0.05em] uppercase text-[#152232]">
                  Pick HOA Bud when…
                </span>
                <h3 className="mt-3 text-2xl leading-tight font-black tracking-[-0.025em]">
                  {page.whenToChooseHoaBud.heading}
                </h3>
                <p className="mt-2.5 text-base leading-relaxed font-bold">{page.whenToChooseHoaBud.intro}</p>
                <ul className="mt-4 space-y-3">
                  {page.whenToChooseHoaBud.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-[15px] leading-relaxed font-bold">
                      <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-[4px] border-2 border-[#152232] bg-[var(--bb-yellow)] text-[#152232]">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 5-Minute Evaluation Checklist */}
            <div className="mt-8 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] p-6 text-[#152232] bb-shadow">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-[68ch]">
                  <p className="text-xs font-black tracking-[0.06em] uppercase">5-minute evaluation test</p>
                  <h3 className="mt-1 text-xl font-black tracking-[-0.02em]">
                    How to benchmark HOA Bud on your own PDFs today
                  </h3>
                  <ol className="mt-3 space-y-2 text-[15px] font-bold">
                    {page.switchingChecklist.map((step, index) => (
                      <li key={step} className="flex items-start gap-2.5">
                        <span className="grid size-6 shrink-0 place-items-center rounded-[4px] border-2 border-[#152232] bg-[#FFFDF9] text-xs font-black">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                  <Link
                    href="/tools/ccr-ocr-checker"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-4 py-2.5 text-sm font-black text-[#152232] bb-shadow-sm bb-press-sm"
                  >
                    Run free OCR checker
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/demo"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border-[3px] border-[#152232] bg-[var(--bb-blue)] px-4 py-2.5 text-sm font-black text-[#152232] bb-shadow-sm bb-press-sm"
                  >
                    Explore Magnolia Creek demo
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <PublishedPricingStrip />
        <GuardrailBanner />

        {/* Cross-linking mesh */}
        <section className="border-t-[4px] border-border bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {relatedPms ? (
                <div className="rounded-lg border-[3px] border-border bg-[var(--bb-blue)] p-6 text-[#152232] bb-shadow lg:col-span-5">
                  <p className="text-xs font-black tracking-[0.06em] uppercase">Related PMS workflow</p>
                  <h2 className="mt-2 text-2xl font-black tracking-[-0.025em]">
                    Using {relatedPms.pmsName}?
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed font-semibold">{relatedPms.subheadline}</p>
                  <Link
                    href={`/for/${relatedPms.slug}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-black underline decoration-2 underline-offset-4"
                  >
                    Read the {relatedPms.shortName} companion guide
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}

              <div
                className={cn(
                  "rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow",
                  relatedPms ? "lg:col-span-7" : "lg:col-span-12"
                )}
              >
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                  More honest comparisons
                </p>
                <h2 className="mt-1 text-xl font-black tracking-[-0.02em]">Compare other tools &amp; workflows</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {siblingCompares.map((sibling) => (
                    <Link
                      key={sibling.slug}
                      href={`/compare/${sibling.slug}`}
                      className="flex items-center justify-between gap-2 rounded-[6px] border-2 border-border bg-background px-3.5 py-2.5 text-sm font-extrabold transition-colors hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                    >
                      <span>{sibling.shortName} vs. HOA Bud</span>
                      <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <BofuFaqSection
          title={`${page.shortName} vs. HOA Bud FAQs`}
          subtitle={`Common questions from managers and boards evaluating ${page.competitorName} alongside HOA Bud.`}
          faqs={page.faqs}
        />

        <BofuCtaBand
          headline="Test the highlighted PDF proof yourself."
          copy="Try Magnolia Creek in our ungated live demo, check any local PDF for unsearchable pages in your browser, or spin up a 14-day no-card trial in five minutes."
        />
      </main>

      <PublicFooter />
    </div>
  );
}
