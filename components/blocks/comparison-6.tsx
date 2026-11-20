"use client";

import { motion } from "motion/react";
import { Ban, Check, Minus } from "lucide-react";

// React Bits Pro comparison-6, adapted for HOA Bud: the manual way vs HOA Bud,
// line by line, with ban / partial / check chips. One row is honest about
// where the manual way wins (no setup).

type Level = "yes" | "partial" | "no";

type Row = {
  key: string;
  byHand: { level: Level; text: string };
  hoaBud: { level: Level; text: string };
};

const rows: Row[] = [
  {
    key: "scanned",
    byHand: { level: "no", text: "Ctrl+F can’t read scanned pages" },
    hoaBud: { level: "yes", text: "Searches scanned pages with OCR" },
  },
  {
    key: "cites",
    byHand: { level: "partial", text: "You note the page yourself" },
    hoaBud: { level: "yes", text: "Cites the exact page for every claim" },
  },
  {
    key: "plain",
    byHand: { level: "no", text: "You read and interpret the clause" },
    hoaBud: { level: "yes", text: "Answers in plain language" },
  },
  {
    key: "all-docs",
    byHand: { level: "no", text: "One PDF at a time" },
    hoaBud: {
      level: "yes",
      text: "Searches all of a community’s documents at once",
    },
  },
  {
    key: "conflicts",
    byHand: { level: "no", text: "Conflicts are up to you to spot" },
    hoaBud: {
      level: "yes",
      text: "Flags conflicts between documents and cites both",
    },
  },
  {
    key: "history",
    byHand: { level: "no", text: "Nothing is saved" },
    hoaBud: { level: "yes", text: "Saves question history per user" },
  },
  {
    key: "setup",
    byHand: { level: "yes", text: "No setup: the PDFs are already on the drive" },
    hoaBud: { level: "partial", text: "A few minutes to upload documents" },
  },
];

const BY_HAND = "Searching PDFs by hand";
const HOA_BUD = "HOA Bud";

const levelLabel: Record<Level, string> = {
  yes: "yes",
  partial: "partly",
  no: "no",
};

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

function Chip({ level }: { level: Level }) {
  const styles: Record<Level, string> = {
    yes: "border-emerald-200 bg-white text-emerald-700 dark:border-emerald-900 dark:bg-neutral-950 dark:text-emerald-400",
    partial:
      "border-neutral-300 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400",
    no: "border-neutral-300 text-neutral-400 dark:border-neutral-700 dark:text-neutral-500",
  };
  const Icon = level === "yes" ? Check : level === "partial" ? Minus : Ban;
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${styles[level]}`}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={level === "yes" ? 2.5 : 1.75} />
    </span>
  );
}

function Cell({
  column,
  level,
  text,
  muted,
}: {
  column: string;
  level: Level;
  text: string;
  muted: boolean;
}) {
  return (
    <div
      className={`px-5 py-5 sm:px-6 md:py-6 lg:px-8 ${
        muted
          ? "border-b border-neutral-200 bg-neutral-50 md:border-b-0 md:border-r dark:border-neutral-800 dark:bg-neutral-900"
          : ""
      }`}
    >
      <span
        aria-hidden="true"
        className="mb-2 block text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 md:hidden dark:text-neutral-400"
      >
        {column}
      </span>
      <div className="flex items-start gap-3.5">
        <Chip level={level} />
        <p
          className={`text-sm leading-relaxed sm:text-base ${
            level === "no"
              ? "text-neutral-500 dark:text-neutral-400"
              : "font-medium text-neutral-900 dark:text-white"
          }`}
        >
          <span className="sr-only">
            {column}, {levelLabel[level]}:{" "}
          </span>
          {text}
        </p>
      </div>
    </div>
  );
}

export default function Comparison6() {
  return (
    <section
      id="compare"
      aria-labelledby="compare-heading"
      className="relative w-full overflow-hidden bg-neutral-50 py-16 sm:py-20 lg:py-24 dark:bg-neutral-900"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div
          {...reveal(0)}
          className="mb-12 flex max-w-3xl flex-col items-start sm:mb-16"
        >
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
            Compare
          </p>
          <h2
            id="compare-heading"
            className="mt-3 text-balance text-3xl font-medium leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
          >
            HOA Bud vs. searching PDFs by hand
          </h2>
          <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
            Today most answers come from Ctrl+F on a shared drive, or from
            asking whoever remembers the rules. Here is the trade, line by line.
          </p>
        </motion.div>

        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
          <div className="hidden border-b border-neutral-200 md:grid md:grid-cols-2 dark:border-neutral-800">
            <div className="flex items-center gap-2.5 border-r border-neutral-200 bg-neutral-50 px-6 py-5 lg:px-8 dark:border-neutral-800 dark:bg-neutral-900">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-neutral-400 dark:border-neutral-700 dark:text-neutral-500"
              >
                <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <h3 className="text-lg font-medium text-neutral-600 sm:text-xl dark:text-neutral-400">
                {BY_HAND}
              </h3>
            </div>
            <div className="flex items-center gap-2.5 px-6 py-5 lg:px-8">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-400"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <h3 className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
                {HOA_BUD}
              </h3>
            </div>
          </div>

          <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {rows.map((row, index) => (
              <motion.li
                key={row.key}
                {...reveal(index)}
                className="grid md:grid-cols-2"
              >
                <Cell column={BY_HAND} muted {...row.byHand} />
                <Cell column={HOA_BUD} muted={false} {...row.hoaBud} />
              </motion.li>
            ))}
          </ul>

          <div className="flex flex-col gap-4 border-t border-neutral-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:border-neutral-800">
            <p className="text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
              Free for up to 5 documents and 50 questions a month. No credit
              card.
            </p>
            <a
              href="/login"
              className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:w-auto dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950"
            >
              Start free
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
