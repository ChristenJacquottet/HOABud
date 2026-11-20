"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import {
  Building2,
  FileText,
  UploadCloud,
  Plus,
} from "lucide-react";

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

const panel =
  "rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950";

const label =
  "text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400";

function Pill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "ok" | "neutral" | "muted";
}) {
  const tones = {
    ok: "border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-400",
    neutral:
      "border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300",
    muted:
      "border-neutral-200 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/* Step 1: a workspace with its communities, plus the Free plan terms. */
function WorkspaceVignette() {
  return (
    <>
      <div className={`${panel} absolute inset-x-0 top-0 h-[72%] p-4 sm:p-5`}>
        <p className={label}>Workspace</p>
        <p className="mt-1 text-sm font-medium text-neutral-900 sm:text-base dark:text-white">
          Your management company
        </p>
        <ul className="mt-3 space-y-2">
          {["Magnolia Creek HOA", "Magnolia Terrace"].map((name) => (
            <li
              key={name}
              className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400"
            >
              <Building2
                aria-hidden="true"
                className="h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              {name}
            </li>
          ))}
        </ul>
      </div>
      <div
        className={`${panel} absolute bottom-0 left-1/2 w-[82%] -translate-x-1/2 p-4 shadow-sm sm:p-5`}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-neutral-900 dark:text-white">
            Add a community
          </p>
          <Plus
            aria-hidden="true"
            className="h-4 w-4 text-neutral-500 dark:text-neutral-400"
            strokeWidth={1.75}
          />
        </div>
        <div className="mt-3 rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          Community name
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Pill>Free plan</Pill>
          <Pill tone="muted">No credit card</Pill>
        </div>
      </div>
    </>
  );
}

/* Step 2: document list with indexing status pills, plus an upload drop zone. */
function DocumentsVignette() {
  const docs: {
    name: string;
    status: string;
    tone: "ok" | "neutral" | "muted";
  }[] = [
    { name: "CC&Rs.pdf", status: "Ready", tone: "ok" },
    { name: "Bylaws.pdf", status: "Ready", tone: "ok" },
    { name: "Rules (scanned).pdf", status: "Indexing", tone: "neutral" },
  ];
  return (
    <>
      <div className={`${panel} absolute inset-x-0 top-0 h-[72%] p-4 sm:p-5`}>
        <p className={label}>Documents</p>
        <ul className="mt-3 space-y-2">
          {docs.map((doc) => (
            <li key={doc.name} className="flex items-center gap-2">
              <FileText
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400"
                strokeWidth={1.75}
              />
              <span className="min-w-0 flex-1 truncate text-sm text-neutral-900 dark:text-white">
                {doc.name}
              </span>
              <Pill tone={doc.tone}>{doc.status}</Pill>
            </li>
          ))}
        </ul>
      </div>
      <div
        className={`${panel} absolute bottom-0 left-1/2 w-[82%] -translate-x-1/2 p-4 shadow-sm sm:p-5`}
      >
        <div className="flex flex-col items-center rounded-lg border border-dashed border-neutral-300 px-4 py-5 text-center dark:border-neutral-700">
          <UploadCloud
            aria-hidden="true"
            className="h-5 w-5 text-neutral-500 dark:text-neutral-400"
            strokeWidth={1.75}
          />
          <p className="mt-2 text-sm font-medium text-neutral-900 dark:text-white">
            Drop PDFs here
          </p>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Up to 20 MB each · scanned is fine
          </p>
        </div>
      </div>
    </>
  );
}

/* Step 3: a cited answer, then a follow-up that keeps context. */
function AskVignette() {
  return (
    <>
      <div className={`${panel} absolute inset-x-0 top-0 h-[72%] p-4 sm:p-5`}>
        <div className="flex justify-end">
          <p className="max-w-[90%] rounded-xl bg-neutral-100 px-3 py-2 text-sm text-neutral-900 dark:bg-neutral-800 dark:text-white">
            Can residents park trailers in driveways?
          </p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-neutral-900 dark:text-white">
          No, except briefly for loading and unloading.{" "}
          <Pill>[S1] CC&amp;Rs, p. 14</Pill>
        </p>
      </div>
      <div
        className={`${panel} absolute bottom-0 left-1/2 w-[82%] -translate-x-1/2 p-4 shadow-sm sm:p-5`}
      >
        <div className="flex justify-end">
          <p className="rounded-xl bg-neutral-100 px-3 py-2 text-sm text-neutral-900 dark:bg-neutral-800 dark:text-white">
            And what is the fine?
          </p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-neutral-900 dark:text-white">
          The fine schedule lists the amount for a first violation.{" "}
          <Pill>[S2] Rules &amp; Regulations, p. 6</Pill>
        </p>
      </div>
    </>
  );
}

const items = [
  {
    index: 1,
    title: "Create a workspace",
    description:
      "Sign up free, with no credit card, and add the first community you manage.",
    vignette: <WorkspaceVignette />,
  },
  {
    index: 2,
    title: "Upload governing documents",
    description:
      "Add CC&Rs, bylaws, rules and amendments as PDFs up to 20 MB. Scanned is fine, and you’ll see each document’s indexing status.",
    vignette: <DocumentsVignette />,
  },
  {
    index: 3,
    title: "Ask in plain English",
    description:
      "Get answers with page citations. Follow-up questions keep the context of the conversation.",
    vignette: <AskVignette />,
  },
];

export function HowItWorks1() {
  return (
    <section
      id="how-it-works"
      className="relative w-full overflow-hidden bg-neutral-50 py-16 sm:py-20 lg:py-24 dark:bg-neutral-900"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div
          {...reveal(0)}
          className="flex max-w-3xl flex-col items-start"
        >
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
            How it works
          </p>
          <h2
            id="how-it-works-heading"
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
            className="mt-8 inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-50 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-900"
          >
            Start free
          </a>
        </motion.div>

        {/* Three steps fit on every desktop width, so a static grid replaces the
            original carousel (no clipped cards, no layout measured in JS). */}
        <ol className="mt-12 grid grid-cols-1 gap-10 sm:mt-16 md:grid-cols-3 md:gap-8" aria-label="Steps">
          {items.map((item, idx) => (
            <motion.li key={item.index} {...reveal(idx)} className="flex flex-col">
              <h3 className="flex items-center gap-3 text-lg font-medium leading-tight text-neutral-900 sm:text-xl dark:text-white">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-sm tabular-nums text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                  {item.index}
                </span>
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base md:min-h-[4.875em] dark:text-neutral-400">
                {item.description}
              </p>

              <div
                aria-hidden="true"
                className="relative mt-6 h-[320px] rounded-xl bg-neutral-100 sm:h-[340px] dark:bg-neutral-800"
              >
                <div className="absolute inset-4 sm:inset-5">{item.vignette}</div>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorks1;
