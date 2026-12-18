import Link from "next/link";
import { ArrowRight, Check, FileSearch, ShieldCheck } from "lucide-react";
import { Bud } from "@/components/bud";
import { Button } from "@/components/ui/button";
import {
  MAX_OCR_DOC_LIMIT_LABEL,
  PUBLISHED_PRICING_SUMMARY,
  TRIAL_SUMMARY_LABEL,
  type CardAccent,
  type FaqItem
} from "@/lib/marketing/pms-and-compare";
import type { BreadcrumbItem } from "@/lib/seo/site";
import { cn } from "@/lib/utils";

const ACCENT_BG: Record<CardAccent, string> = {
  blue: "bg-[var(--bb-blue)] text-[#152232]",
  yellow: "bg-[var(--bb-yellow)] text-[#152232]",
  green: "bg-[var(--bb-green)] text-[#152232]"
};

export function BofuBreadcrumbs({
  items,
  activeSection
}: {
  items: ReadonlyArray<Extract<BreadcrumbItem, { path: string }>>;
  activeSection: "for" | "compare";
}) {
  return (
    <div className="border-b-[3px] border-border bg-secondary">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm font-bold">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <span key={item.path} className="inline-flex items-center gap-2">
                {idx > 0 ? <span aria-hidden="true">/</span> : null}
                {isLast ? (
                  <span aria-current="page" className="font-extrabold text-foreground">
                    {item.name}
                  </span>
                ) : (
                  <Link href={item.path} className="underline-offset-4 hover:underline">
                    {item.name}
                  </Link>
                )}
              </span>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold tracking-[0.04em] uppercase">
          <Link
            href="/for"
            className={cn(
              "rounded-[6px] border-2 border-border px-2.5 py-1 transition-colors",
              activeSection === "for" ? "bg-[var(--bb-blue)] text-[#152232]" : "bg-card text-card-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
            )}
          >
            PMS companions
          </Link>
          <Link
            href="/compare"
            className={cn(
              "rounded-[6px] border-2 border-border px-2.5 py-1 transition-colors",
              activeSection === "compare" ? "bg-[var(--bb-green)] text-[#152232]" : "bg-card text-card-foreground hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
            )}
          >
            Comparisons
          </Link>
          <Link
            href="/tools/ccr-ocr-checker"
            className="rounded-[6px] border-2 border-border bg-card px-2.5 py-1 text-card-foreground transition-colors hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
          >
            OCR checker
          </Link>
          <Link
            href="/demo"
            className="rounded-[6px] border-2 border-border bg-card px-2.5 py-1 text-card-foreground transition-colors hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
          >
            Live demo
          </Link>
        </div>
      </div>
    </div>
  );
}

export function BofuActionRow({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:flex-wrap", className)}>
      <Button asChild size="lg" className="w-full sm:w-auto">
        <Link href="/signup">
          Start 14 days free
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Button>
      <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
        <Link href="/demo">Try live demo</Link>
      </Button>
      <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
        <Link href="/tools/ccr-ocr-checker">
          <FileSearch className="size-4" aria-hidden="true" />
          Check your PDF for free
        </Link>
      </Button>
    </div>
  );
}

export function DirectAnswerBox({
  label,
  answer,
  accent = "yellow",
  rightBadge = "Zero migration"
}: {
  label: string;
  answer: string;
  accent?: CardAccent;
  rightBadge?: string;
}) {
  return (
    <aside
      aria-label={label}
      className={cn(
        "rounded-lg border-[3px] border-border p-5 bb-shadow-lg sm:p-6",
        ACCENT_BG[accent]
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <span className="inline-block rounded-[6px] border-2 border-[#152232] bg-[#FFFDF9] px-2.5 py-0.5 text-xs font-black tracking-[0.06em] uppercase text-[#152232]">
          {label}
        </span>
        <span className="text-xs font-extrabold tracking-[0.04em] uppercase text-[#152232]/85">
          {rightBadge}
        </span>
      </div>
      <p className="text-base leading-relaxed font-bold text-[#152232] sm:text-[17px]">{answer}</p>
    </aside>
  );
}

export function GuardrailBanner() {
  const rules = [
    {
      title: "Never guesses",
      detail: "If your uploaded CC&Rs, bylaws, or rules don't cover a topic, Bud says \"not in your documents.\""
    },
    {
      title: "Never plays lawyer",
      detail: "Shows verbatim clauses, PDF page numbers, and amendment dates—never replaces association counsel."
    },
    {
      title: "Never trains AI on your PDFs",
      detail: "Every community's files stay isolated to your workspace and are never used to train AI models."
    }
  ];

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
              Built-in operational boundaries
            </p>
            <h2 className="mt-1 text-[clamp(1.65rem,3.2vw,2.5rem)] leading-[1.04] font-black tracking-[-0.03em]">
              Three things HOA Bud refuses to do
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-border bg-[var(--bb-green)] px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase text-[#152232]">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Verification first
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {rules.map((rule, index) => (
            <div
              key={rule.title}
              className={cn(
                "rounded-lg border-[3px] border-border p-5 bb-shadow",
                index === 0
                  ? "bg-[var(--bb-yellow)] text-[#152232]"
                  : index === 1
                    ? "bg-card text-card-foreground"
                    : "bg-[var(--bb-blue)] text-[#152232]"
              )}
            >
              <h3 className="text-xl font-black tracking-[-0.02em]">{rule.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed font-medium">{rule.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PublishedPricingStrip() {
  return (
    <section className="border-y-[4px] border-border bg-secondary py-12 sm:py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
        <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
              Transparent published pricing
            </p>
            <h2 className="mt-1 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
              Flat community bundles—no per-door surprises
            </h2>
          </div>
          <p className="max-w-[44ch] rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] px-3.5 py-2 text-sm font-extrabold text-[#152232] bb-shadow-sm">
            Starts with a {TRIAL_SUMMARY_LABEL}.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PUBLISHED_PRICING_SUMMARY.map((tier) => {
            const popular = tier.id === "portfolio";
            return (
              <div
                key={tier.id}
                className={cn(
                  "flex flex-col rounded-lg border-[3px] border-border p-5 bb-shadow",
                  popular ? "bg-[var(--bb-yellow)] text-[#152232]" : "bg-card text-card-foreground"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-black tracking-[-0.02em]">{tier.name}</h3>
                  {popular ? (
                    <span className="rounded-[6px] border-2 border-[#152232] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-black tracking-[0.05em] uppercase text-[#152232]">
                      Most popular
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-4xl leading-none font-black tracking-[-0.04em]">{tier.priceLabel}</p>
                <p className="mt-1 text-xs font-bold opacity-80">or {tier.annualLabel} billed annually</p>
                <p className="mt-4 border-t-[2px] border-current pt-3 text-sm leading-snug font-bold">
                  {tier.scopeLabel}
                </p>
                <div className="mt-4 pt-1">
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-1.5 text-sm font-black underline decoration-2 underline-offset-4"
                  >
                    Start 14 days free
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function BofuFaqSection({
  title = "Common questions",
  subtitle,
  faqs
}: {
  title?: string;
  subtitle?: string;
  faqs: FaqItem[];
}) {
  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
        <div className="mb-8 max-w-[68ch]">
          <h2 className="text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] font-black tracking-[-0.03em]">
            {title}
          </h2>
          {subtitle ? <p className="mt-2 text-base text-muted-foreground sm:text-lg">{subtitle}</p> : null}
        </div>

        <div className="flex max-w-[880px] flex-col gap-3.5">
          {faqs.map((item, idx) => (
            <details
              key={item.q}
              open={idx === 0}
              className="group rounded-lg border-[3px] border-border bg-card text-card-foreground bb-shadow"
            >
              <summary className="flex min-h-[58px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-base font-black tracking-[-0.015em] sm:text-lg [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] text-xl leading-none font-black text-[#152232] group-open:bg-[var(--bb-blue)]"
                >
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">–</span>
                </span>
              </summary>
              <p className="max-w-[70ch] px-5 pb-5 text-[15px] leading-relaxed sm:text-base">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BofuCtaBand({
  headline,
  copy
}: {
  headline: string;
  copy: string;
}) {
  return (
    <section className="border-t-[4px] border-border bg-[var(--bb-blue)] py-12 text-[#152232] sm:py-16">
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-7 px-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:px-7 lg:grid-cols-[150px_minmax(0,1fr)_auto] lg:gap-10">
        <div className="w-[110px] -rotate-3 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-4 pt-4 pb-2.5 bb-shadow-lg sm:w-full motion-reduce:rotate-0">
          <Bud mood="found" className="w-full" />
        </div>
        <div>
          <h2 className="text-[clamp(1.85rem,4vw,3.15rem)] leading-[0.98] font-black tracking-[-0.035em]">
            {headline}
          </h2>
          <p className="mt-3 max-w-[56ch] text-base leading-relaxed font-bold sm:text-lg">{copy}</p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-extrabold">
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-4" aria-hidden="true" />
              14 days free, no card
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-4" aria-hidden="true" />
              Zero PMS migration
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Check className="size-4" aria-hidden="true" />
              {MAX_OCR_DOC_LIMIT_LABEL}
            </li>
          </ul>
        </div>
        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:flex-wrap lg:col-span-1 lg:flex-col">
          <Button asChild size="lg">
            <Link href="/signup">Start 14 days free</Link>
          </Button>
          <Button asChild variant="outline" size="default">
            <Link href="/demo">Try live demo</Link>
          </Button>
          <Button asChild variant="outline" size="default">
            <Link href="/tools/ccr-ocr-checker">Free CC&amp;R OCR checker</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
