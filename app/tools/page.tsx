import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calculator, Lock, ScanSearch, Sparkles } from "lucide-react";
import { Bud } from "@/components/bud";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Free HOA Tools for Boards & Community Managers | HOA Bud",
  description:
    "Free utilities from HOA Bud: audit any CC&R PDF for unsearchable scanned pages 100% in your browser, estimate your CAM portfolio ROI, or explore the Magnolia Creek live demo.",
  alternates: { canonical: "/tools" },
  openGraph: {
    title: "Free HOA Tools for Boards & Community Managers | HOA Bud",
    description:
      "Browser-based CC&R OCR searchability checker, CAM portfolio ROI calculator, and live HOA document demo.",
    url: "/tools",
    type: "website"
  }
};

const TOOL_CARDS = [
  {
    href: "/tools/ccr-ocr-checker",
    badge: "100% in your browser",
    icon: ScanSearch,
    title: "CC&R Searchability & OCR Checker",
    description:
      "Drop any local CC&R, bylaw, or rules PDF to audit up to 300 pages privately on your device. See a visual page-by-page heatmap of where Ctrl+F works and where scanned images fail.",
    highlights: [
      "Your PDF never leaves your device",
      "1-click Magnolia Creek sample test",
      "Flags pure scans vs. partial broken text"
    ],
    cta: "Check your PDF free",
    cardClass: "bg-[var(--bb-yellow)] text-[#152232]",
    badgeClass: "bg-[#FAF8F4] text-[#152232]"
  },
  {
    href: "/tools/cam-roi-calculator",
    badge: "Portfolio & board sizing",
    icon: Calculator,
    title: "CAM Portfolio ROI Calculator",
    description:
      "Plug in your communities, staff size, weekly rule questions, and manual lookup minutes to calculate monthly PDF search cost, hours reclaimed with Bud, and the right plan.",
    highlights: [
      "Real Board, Portfolio, Firm & Scale pricing",
      "Quick presets for 1 to 75+ communities",
      "Monthly & annual net labor ROI breakdown"
    ],
    cta: "Calculate your ROI",
    cardClass: "bg-[var(--bb-blue)] text-[#152232]",
    badgeClass: "bg-[#FAF8F4] text-[#152232]"
  },
  {
    href: "/demo",
    badge: "No sign-up needed",
    icon: Sparkles,
    title: "Magnolia Creek Live Demo",
    description:
      "Test HOA Bud directly against a sample community's 1998 CC&Rs, 2024 Amendment, and Pool & Amenity Rules. Ask a question and click any citation to highlight the exact PDF line.",
    highlights: [
      "Interactive multi-document Q&A sandbox",
      "Side-by-side PDF viewer with rule highlights",
      "Honest 'not in your documents' guardrails"
    ],
    cta: "Try live demo",
    cardClass: "bg-[var(--bb-green)] text-[#152232]",
    badgeClass: "bg-[#FAF8F4] text-[#152232]"
  }
] as const;

export default function ToolsIndexPage() {
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      <PublicHeader compact />

      <main className="flex-1">
        {/* Hero */}
        <section className="py-10 sm:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-8 px-4 sm:px-7 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-[6px] border-2 border-[#152232] bg-[var(--bb-green)] px-3 py-1 text-xs font-extrabold tracking-[0.05em] uppercase text-[#152232] bb-shadow-sm">
                <Lock className="size-3.5" aria-hidden="true" />
                Free · No account required
              </span>
              <h1 className="mt-5 text-[clamp(2.4rem,5vw,4.35rem)] leading-[0.94] font-black tracking-[-0.045em]">
                Free tools for HOA boards &amp; managers.
              </h1>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-muted-foreground sm:text-xl">
                Check whether an old CC&amp;R PDF is hiding unsearchable scans, calculate how many hours your team
                loses digging through rules each month, or take Bud for a spin in a live sample community.
              </p>
            </div>

            <div className="mx-auto flex w-full max-w-[300px] items-center justify-center">
              <div className="relative w-48 -rotate-2 rounded-lg border-[3px] border-border bg-[var(--bb-paper-fixed)] px-6 pt-6 pb-4 bb-shadow-lg sm:w-56 motion-reduce:rotate-0">
                <Bud mood="wave" className="w-full" />
              </div>
            </div>
          </div>
        </section>

        {/* 3 Tools Grid */}
        <section className="border-y-[4px] border-border bg-secondary py-14 sm:py-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {TOOL_CARDS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <article
                    key={tool.href}
                    className={`flex flex-col rounded-lg border-[3px] border-[#152232] p-6 bb-shadow-lg sm:p-7 ${tool.cardClass}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex items-center rounded-[6px] border-2 border-[#152232] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase ${tool.badgeClass}`}
                      >
                        {tool.badge}
                      </span>
                      <span className="grid size-10 place-items-center rounded-[8px] border-[3px] border-[#152232] bg-[#FFFDF9] text-[#152232]">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                    </div>

                    <h2 className="mt-5 text-[clamp(1.45rem,2.3vw,1.9rem)] leading-[1.06] font-black tracking-[-0.03em]">
                      {tool.title}
                    </h2>

                    <p className="mt-3 text-[15px] leading-relaxed font-bold opacity-95">
                      {tool.description}
                    </p>

                    <ul className="mt-5 space-y-2 border-t-[3px] border-[#152232] pt-4 text-sm font-extrabold">
                      {tool.highlights.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 inline-block size-2 shrink-0 rotate-45 bg-[#152232]"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7 pt-2">
                      <Button
                        asChild
                        variant="outline"
                        size="lg"
                        className="w-full border-[#152232] bg-[#FFFDF9] text-[#152232]"
                      >
                        <Link href={tool.href}>
                          {tool.cta}
                          <ArrowRight aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA Band */}
        <section className="bg-[var(--bb-blue)] py-14 text-[#152232] sm:py-18">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-7 px-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:px-7 lg:grid-cols-[160px_minmax(0,1fr)_auto] lg:gap-10">
            <div className="w-[105px] -rotate-5 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-4 pt-4 pb-2.5 shadow-[7px_7px_0_#152232] sm:w-full motion-reduce:rotate-0">
              <Bud mood="idle" className="w-full" />
            </div>
            <h2 className="text-[clamp(2.2rem,5.4vw,4.5rem)] leading-[0.95] font-black tracking-[-0.04em]">
              Bring your worst scan.
            </h2>
            <Button asChild size="lg" className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto">
              <Link href="/signup">Start 14 days free</Link>
            </Button>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
