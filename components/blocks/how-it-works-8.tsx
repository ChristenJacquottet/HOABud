"use client";

import type { ReactNode } from "react";
import { Building2, Check, FileText, Loader2, Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

// React Bits Pro how-it-works-8, adapted for HOA Bud: three steps, each with a
// small UI-primitive vignette, joined by a connector that draws once on scroll.

const reveal = (index: number) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: {
    duration: 0.5,
    ease: "easeOut" as const,
    delay: Math.min(index, 5) * 0.06,
  },
});

const card =
  "rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950";

const eyebrow =
  "text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400";

type Tone = "ok" | "neutral" | "muted";

function Chip({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  const tones: Record<Tone, string> = {
    ok: "border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-400",
    neutral:
      "border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300",
    muted:
      "border-neutral-200 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/* Step 1: a workspace with its communities, on the Free plan. */
function WorkspaceVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5">
      <div className={`${card} px-3.5 py-3`}>
        <div className="flex items-center justify-between gap-3">
          <p className={eyebrow}>Workspace</p>
          <Chip tone="muted">Free plan · no card</Chip>
        </div>
        <ul className="mt-2.5 space-y-2">
          {["Magnolia Creek HOA", "Magnolia Terrace"].map((name) => (
            <li
              key={name}
              className="flex items-center gap-2 text-sm text-neutral-900 dark:text-white"
            >
              <Building2
                className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400"
                strokeWidth={1.75}
              />
              <span className="truncate">{name}</span>
            </li>
          ))}
        </ul>
      </div>
      <div
        className={`${card} flex items-center justify-between gap-3 border-dashed px-3.5 py-2.5`}
      >
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          Add a community
        </span>
        <Plus
          className="h-4 w-4 text-neutral-500 dark:text-neutral-400"
          strokeWidth={1.75}
        />
      </div>
    </div>
  );
}

/* Step 2: uploaded PDFs with their indexing status. */
function DocumentsVisual() {
  const docs: { name: string; meta: string; status: string; tone: Tone }[] = [
    { name: "CC&Rs.pdf", meta: "4.2 MB", status: "Indexed", tone: "ok" },
    { name: "Bylaws.pdf", meta: "1.1 MB", status: "Indexed", tone: "ok" },
    {
      name: "Rules & Regulations.pdf",
      meta: "Scanned · OCR",
      status: "Indexing",
      tone: "neutral",
    },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2.5">
      {docs.map((doc) => (
        <div key={doc.name} className={`${card} flex items-center gap-3 px-3.5 py-2.5`}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
            <FileText className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <span className="min-w-0 flex-1 text-sm">
            <span className="block truncate font-medium text-neutral-900 dark:text-white">
              {doc.name}
            </span>
            <span className="block truncate text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
              {doc.meta}
            </span>
          </span>
          <Chip tone={doc.tone}>
            {doc.tone === "ok" ? (
              <Check className="h-3 w-3" strokeWidth={2} />
            ) : (
              <Loader2 className="h-3 w-3" strokeWidth={2} />
            )}
            {doc.status}
          </Chip>
        </div>
      ))}
    </div>
  );
}

/* Step 3: a cited answer, then a follow-up that keeps context. */
function AskVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-2">
      <p className="ml-auto max-w-[88%] rounded-xl rounded-br-sm bg-neutral-900 px-3 py-2 text-sm text-white dark:bg-white dark:text-neutral-950">
        Can residents park trailers in driveways?
      </p>
      <div className={`${card} max-w-[94%] px-3 py-2.5`}>
        <p className="text-sm leading-relaxed text-neutral-900 dark:text-white">
          Only for up to 48 consecutive hours.
        </p>
        <div className="mt-1.5">
          <Chip>[S1] CC&amp;Rs, p. 14</Chip>
        </div>
      </div>
      <p className="ml-auto max-w-[88%] rounded-xl rounded-br-sm bg-neutral-900 px-3 py-2 text-sm text-white dark:bg-white dark:text-neutral-950">
        And what&rsquo;s the fine?
      </p>
      <div className={`${card} max-w-[94%] px-3 py-2.5`}>
        <p className="text-sm leading-relaxed tabular-nums text-neutral-900 dark:text-white">
          $50 first, $100 for a repeat within 12 months.
        </p>
        <div className="mt-1.5">
          <Chip>[S2] Rules &amp; Regulations, p. 6</Chip>
        </div>
      </div>
    </div>
  );
}

const steps = [
  {
    title: "Create a workspace",
    copy: "Sign up free, with no credit card, and add the first community you manage. Each community keeps its own documents and conversations.",
    visual: WorkspaceVisual,
  },
  {
    title: "Upload governing documents",
    copy: "Add CC&Rs, bylaws, rules and amendments as PDFs up to 20 MB each. Scanned is fine, and you’ll see each document’s indexing status.",
    visual: DocumentsVisual,
  },
  {
    title: "Ask in plain English",
    copy: "Get answers with page citations. Follow-up questions keep the context of the conversation.",
    visual: AskVisual,
  },
];

export function HowItWorks8() {
  const reduce = useReducedMotion();

  return (
    <section
      id="how-it-works"
      aria-labelledby="hiw8-heading"
      className="relative w-full overflow-hidden bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal(0)} className="flex max-w-3xl flex-col items-start">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
            How it works
          </p>
          <h2
            id="hiw8-heading"
            className="mt-3 max-w-xl text-balance text-3xl font-medium leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
          >
            From PDFs to cited answers in three steps
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
            Set up a community in a few minutes, then ask about its documents
            whenever a question comes in.
          </p>
          <a
            href="/login"
            className="mt-8 inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950"
          >
            Start free
          </a>
        </motion.div>

        <ol className="mt-12 grid list-none grid-cols-1 gap-14 sm:mt-16 lg:grid-cols-3 lg:gap-x-12">
          {steps.map((step, index) => {
            const Visual = step.visual;
            const segment =
              index === 0
                ? "left-0 -right-6"
                : index === steps.length - 1
                  ? "-left-6 w-11"
                  : "-left-6 -right-6";
            return (
              <motion.li key={step.title} {...reveal(index + 1)} className="min-w-0">
                <div
                  aria-hidden="true"
                  className="rounded-xl bg-neutral-100 p-4 lg:h-72 dark:bg-neutral-800"
                >
                  <Visual />
                </div>
                <div className="relative mt-8 flex h-10 items-center">
                  <div
                    aria-hidden="true"
                    className={`absolute top-1/2 hidden h-px -translate-y-1/2 bg-neutral-200 lg:block dark:bg-neutral-800 ${segment}`}
                  />
                  <motion.div
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{
                      duration: reduce ? 0 : 0.35,
                      delay: reduce ? 0 : 0.3 + index * 0.35,
                      ease: "linear",
                    }}
                    className={`absolute top-1/2 hidden h-px origin-left -translate-y-1/2 bg-neutral-900 lg:block dark:bg-white ${segment}`}
                  />
                  <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-900 text-sm font-medium tabular-nums text-white dark:bg-white dark:text-neutral-950">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-balance text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
                  {step.copy}
                </p>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorks8;
