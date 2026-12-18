import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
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
  PMS_COMPANION_LIST,
  PMS_SLUGS,
  SITE_URL,
  getComparePage,
  getPmsCompanion
} from "@/lib/marketing/pms-and-compare";
import { JsonLd, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo/site";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return PMS_SLUGS.map((pms) => ({ pms }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ pms: string }>;
}): Promise<Metadata> {
  const { pms } = await params;
  const page = getPmsCompanion(pms);
  if (!page) {
    return { title: "PMS Companion Not Found | HOA Bud" };
  }

  const canonical = `${SITE_URL}/for/${page.slug}`;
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

export default async function PmsCompanionDetailPage({
  params
}: {
  params: Promise<{ pms: string }>;
}) {
  const { pms } = await params;
  const page = getPmsCompanion(pms);
  if (!page) notFound();

  const relatedCompare = getComparePage(page.relatedCompareSlug);
  const siblingPages = PMS_COMPANION_LIST.filter((item) => item.slug !== page.slug);

  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "PMS Companions", path: "/for" },
    { name: page.pmsName, path: `/for/${page.slug}` }
  ]);
  const faqSchema = faqPageJsonLd(page.faqs);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <JsonLd data={breadcrumbs} />
      <JsonLd data={faqSchema} />

      <PublicHeader compact />
      <BofuBreadcrumbs
        activeSection="for"
        items={[
          { name: "Home", path: "/" },
          { name: "PMS Companions", path: "/for" },
          { name: page.pmsName, path: `/for/${page.slug}` }
        ]}
      />

      <main>
        {/* Hero + GEO Direct Answer */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-8 px-4 sm:px-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-[6px] border-2 border-border bg-[var(--bb-blue)] px-3 py-1 text-xs font-black tracking-[0.06em] uppercase text-[#152232] bb-shadow-sm">
                  For {page.pmsName}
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
                14-day free trial (5 communities, 5 seats, 50 PDFs, 150 questions) · No card required · Updated{" "}
                {page.updatedAt}
              </p>
            </div>

            <div className="space-y-5">
              <DirectAnswerBox
                label={`HOA Bud + ${page.shortName}`}
                accent={page.cardAccent}
                rightBadge="Zero accounting migration"
                answer={page.geoDirectAnswer}
              />
              <div className="flex items-center gap-4 rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow">
                <div className="w-16 shrink-0 rounded-lg border-2 border-border bg-[var(--bb-paper-fixed)] p-2">
                  <Bud mood="logo" className="w-full" />
                </div>
                <div className="text-sm leading-snug">
                  <p className="font-black">Want to see split-pane PDF proof first?</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Click citations in our{" "}
                    <Link href="/demo" className="font-extrabold text-foreground underline underline-offset-4">
                      ungated Magnolia Creek demo
                    </Link>{" "}
                    or score your own PDF in the{" "}
                    <Link
                      href="/tools/ccr-ocr-checker"
                      className="font-extrabold text-foreground underline underline-offset-4"
                    >
                      OCR checker
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PMS-Specific Scope & Reality Table */}
        <section className="border-y-[4px] border-border bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 max-w-[70ch]">
              <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                Scope &amp; reality check
              </p>
              <h2 className="mt-1 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
                What {page.shortName} handles vs. where HOA Bud sits alongside
              </h2>
              <p className="mt-2 text-base text-muted-foreground sm:text-lg">
                HOA Bud is intentionally narrow. Keep your core operations in {page.pmsName} and add dedicated
                governing-document verification without migrating a single ledger.
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg border-[3px] border-border bg-card text-card-foreground bb-shadow-lg">
              <table className="w-full min-w-[720px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b-[3px] border-border bg-[#152232] text-[#FAF8F4]">
                    <th scope="col" className="px-5 py-4 font-black tracking-[0.03em] uppercase">
                      Workflow area
                    </th>
                    <th scope="col" className="px-5 py-4 font-black tracking-[0.03em] uppercase">
                      What {page.shortName} handles
                    </th>
                    <th scope="col" className="px-5 py-4 font-black tracking-[0.03em] uppercase">
                      Where HOA Bud sits alongside
                    </th>
                    <th scope="col" className="px-5 py-4 font-black tracking-[0.03em] uppercase">
                      Migration needed
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.realityRows.map((row, index) => (
                    <tr
                      key={row.workflow}
                      className={cn(
                        "border-b-[2px] border-border/30 last:border-b-0",
                        index % 2 === 1 ? "bg-secondary/50" : "bg-card"
                      )}
                    >
                      <th scope="row" className="align-top px-5 py-4 font-black text-foreground">
                        {row.workflow}
                      </th>
                      <td className="align-top px-5 py-4 leading-relaxed">{row.pmsHandles}</td>
                      <td className="align-top px-5 py-4 leading-relaxed font-semibold">{row.hoaBudHandles}</td>
                      <td className="align-top px-5 py-4">
                        <span className="inline-flex items-start gap-1.5 rounded-[6px] border-2 border-border bg-[var(--bb-green)] px-2.5 py-1 text-xs font-black text-[#152232]">
                          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          {row.migrationNeeded}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-5 rounded-lg border-[3px] border-border bg-card px-5 py-4 text-sm leading-relaxed text-card-foreground bb-shadow-sm">
              <strong className="font-black">Factual sourcing note:</strong> {page.verifiedContextNote}
            </p>
          </div>
        </section>

        {/* 5-Minute Side-by-Side Workflow + Real Handoff Sample */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-[66ch]">
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                  5-minute setup
                </p>
                <h2 className="mt-1 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
                  {page.workflowTitle}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] px-3 py-1 text-xs font-black uppercase text-[#152232] bb-shadow-sm">
                <Clock className="size-3.5" aria-hidden="true" />~5 minutes per association
              </span>
            </div>

            <ol className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {page.workflowSteps.map((step) => (
                <li
                  key={step.stepNumber}
                  className="flex flex-col rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-[6px] border-[3px] border-border bg-[var(--bb-yellow)] text-base font-black text-[#152232]">
                      0{step.stepNumber}
                    </span>
                    <span className="rounded-[6px] border-2 border-border bg-secondary px-2.5 py-0.5 text-xs font-extrabold uppercase">
                      {step.timeEstimate}
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-black tracking-[-0.02em]">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-foreground/90">{step.detail}</p>
                </li>
              ))}
            </ol>

            {/* Sample Side-by-Side Query Proof */}
            <div className="mt-10 grid grid-cols-1 gap-6 rounded-lg border-[3px] border-border bg-[var(--bb-blue)] p-6 text-[#152232] bb-shadow-lg lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:p-8">
              <div className="flex flex-col justify-between gap-4">
                <div>
                  <span className="inline-block rounded-[6px] border-2 border-[#152232] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-black uppercase">
                    {page.sampleQuery.pmsContext}
                  </span>
                  <h3 className="mt-3 text-2xl leading-tight font-black tracking-[-0.025em]">
                    &ldquo;{page.sampleQuery.question}&rdquo;
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed font-bold">{page.sampleQuery.handoffNote}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/demo"
                    className="inline-flex items-center gap-1.5 rounded-[6px] border-[3px] border-[#152232] bg-[var(--bb-yellow)] px-4 py-2 text-sm font-black text-[#152232] bb-shadow-sm bb-press-sm"
                  >
                    Try interactive demo
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/tools/ccr-ocr-checker"
                    className="inline-flex items-center gap-1.5 rounded-[6px] border-[3px] border-[#152232] bg-[#FFFDF9] px-4 py-2 text-sm font-black text-[#152232] bb-shadow-sm bb-press-sm"
                  >
                    Audit your PDF first
                  </Link>
                </div>
              </div>

              <div className="rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] p-5 text-[#152232] bb-shadow">
                <div className="flex items-center gap-3">
                  <Bud mood="found" className="w-12 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold tracking-[0.04em] uppercase opacity-75">
                      Bud&apos;s cited check
                    </p>
                    <p className="text-lg leading-tight font-black">{page.sampleQuery.budHeadline}</p>
                  </div>
                </div>
                <blockquote className="font-doc mt-4 rounded-[6px] border-[3px] border-[#152232] bg-background p-4 text-[14px] leading-relaxed sm:text-[15px]">
                  <mark className="bg-[var(--bb-yellow)] px-1 text-[#152232]">
                    {page.sampleQuery.excerptQuote}
                  </mark>
                </blockquote>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-[6px] border-2 border-[#152232] bg-[var(--bb-yellow)] px-2.5 py-1 text-xs font-black uppercase">
                    {page.sampleQuery.budCitation}
                  </span>
                  <span className="text-xs font-bold opacity-80">
                    Click citation in-app to inspect highlighted PDF page
                  </span>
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
              {relatedCompare ? (
                <div className="rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] p-6 text-[#152232] bb-shadow lg:col-span-5">
                  <p className="text-xs font-black tracking-[0.06em] uppercase">Related comparison</p>
                  <h2 className="mt-2 text-2xl font-black tracking-[-0.025em]">
                    Evaluating {relatedCompare.competitorName}?
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed font-semibold">{relatedCompare.subheadline}</p>
                  <Link
                    href={`/compare/${relatedCompare.slug}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-black underline decoration-2 underline-offset-4"
                  >
                    Read {relatedCompare.shortName} vs. HOA Bud
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}

              <div
                className={cn(
                  "rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow",
                  relatedCompare ? "lg:col-span-7" : "lg:col-span-12"
                )}
              >
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                  Other software companions
                </p>
                <h2 className="mt-1 text-xl font-black tracking-[-0.02em]">
                  Manage mixed software stacks across your firm?
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {siblingPages.map((sibling) => (
                    <Link
                      key={sibling.slug}
                      href={`/for/${sibling.slug}`}
                      className="flex items-center justify-between gap-2 rounded-[6px] border-2 border-border bg-background px-3.5 py-2.5 text-sm font-extrabold transition-colors hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
                    >
                      <span>HOA Bud for {sibling.pmsName}</span>
                      <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <BofuFaqSection
          title={`Questions from ${page.shortName} teams`}
          subtitle={`Everything ${page.pmsName} managers ask before running a 14-day side-by-side trial.`}
          faqs={page.faqs}
        />

        <BofuCtaBand
          headline={`Run HOA Bud beside ${page.shortName} today.`}
          copy="Start a 14-day no-card trial with up to 5 communities and 50 PDFs, test our Magnolia Creek interactive demo, or check your local PDFs with our free browser OCR checker."
        />
      </main>

      <PublicFooter />
    </div>
  );
}
