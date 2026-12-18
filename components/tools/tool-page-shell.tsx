import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Bud } from "@/components/bud";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";
import { Button } from "@/components/ui/button";

export type ToolFaqItem = {
  q: string;
  a: string;
};

export type SiblingToolLink = {
  href: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  accentClass: string;
};

export function ToolPageShell({
  eyebrow,
  title,
  geoSummary,
  geoLabel = "Quick answer",
  faqTitle = "Fair questions.",
  faqSubtitle,
  faqs,
  siblingLinks,
  jsonLd,
  children
}: {
  eyebrow: string;
  title: string;
  geoSummary: string;
  geoLabel?: string;
  faqTitle?: string;
  faqSubtitle: string;
  faqs: ToolFaqItem[];
  siblingLinks: SiblingToolLink[];
  jsonLd?: Record<string, unknown>;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      <PublicHeader compact />

      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c")
          }}
        />
      ) : null}

      <main className="flex-1">
        {/* Hero & 50-word GEO direct-answer summary */}
        <section className="pt-8 pb-8 sm:pt-12 sm:pb-10">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/tools"
                className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-border bg-card px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase bb-shadow-sm bb-press-sm"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Free HOA tools
              </Link>
              <span className="inline-flex items-center rounded-[6px] border-2 border-[#152232] bg-[var(--bb-blue)] px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase text-[#152232]">
                {eyebrow}
              </span>
            </div>

            <h1 className="mt-5 max-w-[18ch] text-[clamp(2.2rem,4.8vw,4rem)] leading-[0.96] font-black tracking-[-0.04em]">
              {title}
            </h1>

            <div className="mt-6 max-w-[78ch] rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] p-5 text-[#152232] bb-shadow sm:p-6">
              <p className="text-xs font-extrabold tracking-[0.06em] uppercase">{geoLabel}</p>
              <p className="mt-1.5 text-base leading-relaxed font-bold sm:text-lg">{geoSummary}</p>
            </div>
          </div>
        </section>

        {/* Interactive tool body */}
        <section className="pb-14 sm:pb-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">{children}</div>
        </section>

        {/* Sibling tools cross-link band */}
        <section className="border-y-[4px] border-border bg-secondary py-12 sm:py-16">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <h2 className="text-[clamp(1.6rem,3vw,2.5rem)] leading-tight font-black tracking-[-0.03em]">
              More free HOA tools from Bud
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              {siblingLinks.map((item) => (
                <div
                  key={item.href}
                  className={`flex flex-col justify-between rounded-lg border-[3px] border-[#152232] p-6 text-[#152232] bb-shadow-lg ${item.accentClass}`}
                >
                  <div>
                    <span className="inline-block rounded-[6px] border-2 border-[#152232] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.05em] uppercase">
                      {item.eyebrow}
                    </span>
                    <h3 className="mt-3 text-2xl leading-tight font-black tracking-[-0.025em]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed font-bold opacity-95">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-5">
                    <Button asChild variant="outline" size="sm" className="border-[#152232] bg-[#FFFDF9] text-[#152232]">
                      <Link href={item.href}>
                        {item.ctaLabel}
                        <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 py-14 sm:py-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-8 grid grid-cols-1 items-end gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
              <h2 className="text-[clamp(2rem,4vw,3.25rem)] leading-[0.98] font-black tracking-[-0.035em]">
                {faqTitle}
              </h2>
              <p className="text-base sm:text-lg">{faqSubtitle}</p>
            </div>

            <div className="flex max-w-[860px] flex-col gap-3.5">
              {faqs.map((item, idx) => (
                <details
                  key={item.q}
                  open={idx === 0}
                  className="group rounded-lg border-[3px] border-border bg-card text-card-foreground bb-shadow"
                >
                  <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-lg font-black tracking-[-0.015em] [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] text-xl leading-none font-black text-[#152232] group-open:bg-[var(--bb-blue)]"
                    >
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">–</span>
                    </span>
                  </summary>
                  <p className="max-w-[66ch] px-5 pb-5 text-base leading-relaxed sm:text-[17px]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Band */}
        <section className="border-t-[4px] border-border bg-[var(--bb-blue)] py-14 text-[#152232] sm:py-18">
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
