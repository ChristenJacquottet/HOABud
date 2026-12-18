import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Bud } from "@/components/bud";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";
import {
  BofuActionRow,
  BofuBreadcrumbs,
  BofuCtaBand,
  BofuFaqSection,
  DirectAnswerBox,
  PublishedPricingStrip
} from "@/components/marketing/bofu-shared";
import {
  COMPARE_LIST,
  SITE_URL,
  type CardAccent,
  type FaqItem
} from "@/lib/marketing/pms-and-compare";
import { JsonLd, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo/site";
import { cn } from "@/lib/utils";

const ACCENT_SURFACE: Record<CardAccent, string> = {
  blue: "bg-[var(--bb-blue)] text-[#152232]",
  yellow: "bg-[var(--bb-yellow)] text-[#152232]",
  green: "bg-[var(--bb-green)] text-[#152232]"
};

const COMPARE_HUB_FAQS: FaqItem[] = [
  {
    q: "How do these comparisons treat competitor features and pricing?",
    a: "Every comparison sticks strictly to publicly documented product details and pricing reviewed in December 2026, calling out where quotes, minimums, or capabilities vary. When a general AI tool or enterprise suite is the better fit for your firm, we say so plainly."
  },
  {
    q: "What makes HOA Bud different from general AI chat tools?",
    a: "Scope, isolation, and page verification. HOA Bud is built exclusively for HOA governing documents—giving every association an isolated library, automatic OCR on old scans, split-pane PDF page highlighting, and effective-date amendment conflict callouts."
  },
  {
    q: "Do we need to switch our property management software to use HOA Bud?",
    a: "No. HOA Bud sits beside CINC Systems, Buildium, AppFolio, Enumerate/TOPS, TownSq, or SharePoint/Google Drive with zero accounting or portal migration."
  },
  {
    q: "How can we verify HOA Bud's citations before starting a trial?",
    a: "Open our ungated Magnolia Creek live demo to click real [S1] citation badges and inspect highlighted PDF pages, or run your own local PDF through the free browser CC&R OCR Checker."
  }
];

export const metadata: Metadata = {
  title: "Compare HOA Bud — Honest Alternatives to Generic AI, ERP Suites & Ctrl+F",
  description:
    "Compare HOA Bud honestly against ChatGPT Projects, Google NotebookLM, Vantaca + HOAi, and manual Ctrl+F in shared drives. See scope, multi-community isolation, OCR verification, and published pricing.",
  alternates: { canonical: `${SITE_URL}/compare` },
  openGraph: {
    title: "Compare HOA Bud — Honest Side-by-Side Guides",
    description:
      "Clear, unhyped comparisons across ChatGPT Projects, Google NotebookLM, Vantaca + HOAi, and Ctrl+F across shared drives.",
    url: `${SITE_URL}/compare`,
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Compare HOA Bud — Honest Side-by-Side Guides",
    description:
      "Evaluate scope, per-community isolation, split-pane PDF highlighting, and published $49–$399/mo community pricing."
  }
};

export default function CompareHubPage() {
  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Comparisons", path: "/compare" }
  ]);
  const faqSchema = faqPageJsonLd(COMPARE_HUB_FAQS);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <JsonLd data={breadcrumbs} />
      <JsonLd data={faqSchema} />

      <PublicHeader compact />
      <BofuBreadcrumbs
        activeSection="compare"
        items={[
          { name: "Home", path: "/" },
          { name: "Comparisons", path: "/compare" }
        ]}
      />

      <main>
        <section className="py-12 sm:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-8 px-4 sm:px-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
            <div>
              <span className="inline-block rounded-[6px] border-2 border-border bg-[var(--bb-green)] px-3 py-1 text-xs font-black tracking-[0.06em] uppercase text-[#152232] bb-shadow-sm">
                Honest Comparisons
              </span>
              <h1 className="mt-4 text-[clamp(2.25rem,4.8vw,3.9rem)] leading-[0.96] font-black tracking-[-0.04em]">
                Compare HOA Bud without the hype.
              </h1>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed sm:text-[19px]">
                Every buyer asks how a narrow HOA governing-document desk compares against ChatGPT Projects, Google
                NotebookLM, enterprise ERP fleets like Vantaca + HOAi, or plain Ctrl+F in Google Drive. Here is the
                honest breakdown—including when to pick the alternative.
              </p>
              <BofuActionRow className="mt-7" />
            </div>

            <div className="space-y-5">
              <DirectAnswerBox
                label="Quick comparison verdict"
                accent="yellow"
                rightBadge="Published $49–$699+ plans"
                answer="Use ChatGPT Projects or NotebookLM for solo one-association exploration, Vantaca + HOAi if you want a full-platform ERP and finance agent suite, or Ctrl+F for occasional clean PDFs. Choose HOA Bud when a CAM team or board needs isolated multi-community workspaces, OCR + exact-page PDF highlighting, and flat community pricing."
              />
              <div className="flex items-center gap-4 rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow">
                <div className="w-16 shrink-0 rounded-lg border-2 border-border bg-[var(--bb-paper-fixed)] p-2">
                  <Bud mood="wink" className="w-full" />
                </div>
                <p className="text-sm leading-snug font-bold">
                  Already running CINC, Buildium, AppFolio, Enumerate, or TownSq?{" "}
                  <Link href="/for" className="underline decoration-2 underline-offset-4">
                    View our PMS companion guides →
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y-[4px] border-border bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 max-w-[66ch]">
              <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                4 detailed buyer guides
              </p>
              <h2 className="mt-1 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
                Pick the option you are weighing today
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {COMPARE_LIST.map((item) => (
                <article
                  key={item.slug}
                  className="flex flex-col rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "rounded-[6px] border-2 border-border px-2.5 py-0.5 text-xs font-black tracking-[0.04em] uppercase",
                        ACCENT_SURFACE[item.cardAccent]
                      )}
                    >
                      {item.categoryBadge}
                    </span>
                    <span className="text-xs font-extrabold text-muted-foreground">Includes honest fit guide</span>
                  </div>

                  <h3 className="mt-4 text-2xl leading-tight font-black tracking-[-0.025em]">
                    {item.competitorName} vs. HOA Bud
                  </h3>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-foreground/90">{item.geoDirectAnswer}</p>

                  <div className="mt-5 border-t-[2px] border-border/30 pt-4">
                    <Link
                      href={`/compare/${item.slug}`}
                      className="inline-flex items-center gap-2 text-sm font-black tracking-[0.02em] uppercase underline decoration-2 underline-offset-4"
                    >
                      Read full comparison
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <PublishedPricingStrip />
        <BofuFaqSection
          title="Evaluation & switching FAQs"
          subtitle="Straight answers about how we benchmark scope, citations, and transparent pricing."
          faqs={COMPARE_HUB_FAQS}
        />
        <BofuCtaBand
          headline="Compare citations side by side on real PDFs."
          copy="Open the Magnolia Creek live demo, audit how many pages of your worst CC&R fail Ctrl+F with our free OCR checker, or start a 14-day no-card trial."
        />
      </main>

      <PublicFooter />
    </div>
  );
}
