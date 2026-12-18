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
  PMS_COMPANION_LIST,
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

const HUB_FAQS: FaqItem[] = [
  {
    q: "Do we have to migrate accounting or lockbox workflows off our current PMS to use HOA Bud?",
    a: "No. HOA Bud never touches assessments, general ledgers, payables, or banking. You keep CINC, Buildium, AppFolio, Enumerate/TOPS, TownSq, or QuickBooks + Drive exactly as they run today and mirror only your governing PDFs into HOA Bud."
  },
  {
    q: "How long does it take to set up a community beside our existing system?",
    a: "About five minutes per community. Download your Declaration/CC&Rs, Bylaws, Rules, and Amendments from your PMS or shared drive, drop the PDFs into an isolated HOA Bud community workspace, and start asking questions."
  },
  {
    q: "How is HOA Bud priced compared to per-door software?",
    a: "HOA Bud charges flat workspace bundles regardless of door count: Board is $49/month (1 community), Portfolio is $149/month (15 communities), Firm is $399/month (50 communities), and Scale starts at $699/month (51+ communities), backed by a 14-day no-card trial."
  },
  {
    q: "Can we test how searchable our PMS governing PDFs are right now?",
    a: "Yes. Run any local PDF through our free browser CC&R OCR Checker to see how many pages fail Ctrl+F, or open our ungated Magnolia Creek live demo to click real PDF citations."
  }
];

export const metadata: Metadata = {
  title: "PMS Companions — Use HOA Bud Alongside Your Current Software | HOA Bud",
  description:
    "Keep CINC Systems, Buildium, AppFolio, Enumerate/TOPS, TownSq, or SharePoint & Google Drive as your system of record. Add a fast, isolated governing-document desk in 5 minutes.",
  alternates: { canonical: `${SITE_URL}/for` },
  openGraph: {
    title: "PMS Companions — HOA Bud Alongside Your Current Software",
    description:
      "Zero accounting migration. Explore 5-minute side-by-side guides for CINC Systems, Buildium, AppFolio, Enumerate/TOPS, TownSq, and SharePoint/Google Drive.",
    url: `${SITE_URL}/for`,
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "PMS Companions — HOA Bud Alongside Your Current Software",
    description:
      "Keep your current HOA accounting and portal software. Add scanned CC&R OCR and exact-page citations in five minutes."
  }
};

export default function ForPmsHubPage() {
  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "PMS Companions", path: "/for" }
  ]);
  const faqSchema = faqPageJsonLd(HUB_FAQS);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <JsonLd data={breadcrumbs} />
      <JsonLd data={faqSchema} />

      <PublicHeader compact />
      <BofuBreadcrumbs
        activeSection="for"
        items={[
          { name: "Home", path: "/" },
          { name: "PMS Companions", path: "/for" }
        ]}
      />

      <main>
        <section className="py-12 sm:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-8 px-4 sm:px-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
            <div>
              <span className="inline-block rounded-[6px] border-2 border-border bg-[var(--bb-blue)] px-3 py-1 text-xs font-black tracking-[0.06em] uppercase text-[#152232] bb-shadow-sm">
                PMS Companions · Zero Migration
              </span>
              <h1 className="mt-4 text-[clamp(2.25rem,4.8vw,3.9rem)] leading-[0.96] font-black tracking-[-0.04em]">
                Keep your PMS. Upgrade how staff read CC&amp;Rs.
              </h1>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed sm:text-[19px]">
                Switching HOA accounting or portals takes months. Adding HOA Bud takes five minutes: keep your
                existing software for ledgers, violations, and portals, and give your team an isolated, page-cited
                governing-document desk beside it.
              </p>
              <BofuActionRow className="mt-7" />
            </div>

            <div className="space-y-5">
              <DirectAnswerBox
                label="Quick answer"
                rightBadge="Works alongside any PMS"
                answer="HOA Bud sits alongside CINC Systems, Buildium, AppFolio, Enumerate/TOPS, TownSq, and SharePoint or Google Drive with zero accounting migration. Upload each community's CC&Rs, bylaws, rules, and scanned amendments into isolated workspaces to get plain-English answers with exact highlighted PDF pages starting at $49/month."
              />
              <div className="flex items-center gap-4 rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow">
                <div className="w-16 shrink-0 rounded-lg border-2 border-border bg-[var(--bb-paper-fixed)] p-2">
                  <Bud mood="idle" className="w-full" />
                </div>
                <p className="text-sm leading-snug font-bold">
                  Already evaluating alternatives to enterprise ERP add-ons or generic AI?{" "}
                  <Link href="/compare" className="underline decoration-2 underline-offset-4">
                    See our honest comparisons →
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y-[4px] border-border bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 max-w-[64ch]">
              <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                6 platform playbooks
              </p>
              <h2 className="mt-1 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
                Pick your current software stack
              </h2>
              <p className="mt-2 text-base text-muted-foreground sm:text-lg">
                Each guide breaks down what your current platform already handles natively, where HOA Bud adds speed,
                and the 5-minute side-by-side workflow.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {PMS_COMPANION_LIST.map((item) => (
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
                    <span className="text-xs font-extrabold text-muted-foreground">5-min setup</span>
                  </div>

                  <h3 className="mt-4 text-2xl leading-tight font-black tracking-[-0.025em]">
                    HOA Bud for {item.pmsName}
                  </h3>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-foreground/90">{item.geoDirectAnswer}</p>

                  <div className="mt-5 border-t-[2px] border-border/30 pt-4">
                    <Link
                      href={`/for/${item.slug}`}
                      className="inline-flex items-center gap-2 text-sm font-black tracking-[0.02em] uppercase underline decoration-2 underline-offset-4"
                    >
                      Read {item.shortName} companion guide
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
          title="PMS companion FAQs"
          subtitle="What CAM principals and operations directors ask before pairing HOA Bud with existing software."
          faqs={HUB_FAQS}
        />
        <BofuCtaBand
          headline="Test your messiest scan beside your current PMS."
          copy="Open the Magnolia Creek live demo, run any local CC&R PDF through our free OCR searchability checker, or start a 14-day free trial with zero migration."
        />
      </main>

      <PublicFooter />
    </div>
  );
}
