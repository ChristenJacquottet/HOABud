"use client";

import { motion } from "motion/react";
import { Check, Minus, X } from "lucide-react";

type Level = "yes" | "partial" | "no";

type Row = {
  key: string;
  hoaBud: { level: Level; text: string };
  byHand: { level: Level; text: string };
};

const rows: Row[] = [
  {
    key: "scanned",
    hoaBud: { level: "yes", text: "Searches scanned pages with OCR" },
    byHand: { level: "no", text: "Ctrl+F can’t read scanned pages" },
  },
  {
    key: "cites",
    hoaBud: { level: "yes", text: "Cites the exact page for every claim" },
    byHand: { level: "partial", text: "You note the page yourself" },
  },
  {
    key: "plain",
    hoaBud: { level: "yes", text: "Answers in plain language" },
    byHand: { level: "no", text: "You read and interpret the clause" },
  },
  {
    key: "all-docs",
    hoaBud: {
      level: "yes",
      text: "Searches all of a community’s documents at once",
    },
    byHand: { level: "no", text: "One PDF at a time" },
  },
  {
    key: "conflicts",
    hoaBud: { level: "yes", text: "Flags conflicts between documents" },
    byHand: { level: "no", text: "Conflicts are up to you to spot" },
  },
  {
    key: "history",
    hoaBud: { level: "yes", text: "Saves your question history" },
    byHand: { level: "no", text: "Nothing is saved" },
  },
  {
    key: "setup",
    hoaBud: { level: "partial", text: "A few minutes to upload documents" },
    byHand: { level: "yes", text: "No setup needed" },
  },
];

const levelLabel: Record<Level, string> = {
  yes: "Yes",
  partial: "Partly",
  no: "No",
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

function Mark({ level }: { level: Level }) {
  const styles: Record<Level, string> = {
    yes: "border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-400",
    partial:
      "border-neutral-300 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400",
    no: "border-neutral-200 text-neutral-400 dark:border-neutral-800 dark:text-neutral-500",
  };
  const Icon = level === "yes" ? Check : level === "partial" ? Minus : X;
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${styles[level]}`}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
    </span>
  );
}

function Cell({
  column,
  level,
  text,
}: {
  column: string;
  level: Level;
  text: string;
}) {
  return (
    <div className="flex items-start gap-3 py-4">
      <Mark level={level} />
      <span
        className={`text-sm font-medium leading-relaxed sm:text-base ${
          level === "no"
            ? "text-neutral-500 dark:text-neutral-400"
            : "text-neutral-900 dark:text-white"
        }`}
      >
        <span className="sr-only">
          {column}, {levelLabel[level].toLowerCase()}:{" "}
        </span>
        {text}
      </span>
    </div>
  );
}

export default function Comparison1() {
  return (
    <section
      id="compare"
      className="relative w-full overflow-hidden bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-start lg:gap-16">
          <motion.div {...reveal(0)} className="flex flex-col items-start">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
              Compare
            </p>
            <h2 className="mt-3 text-balance text-3xl font-medium leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white">
              HOA Bud vs. searching PDFs by hand
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
              Today most answers come from Ctrl+F on a shared drive, or from
              asking whoever remembers the rules. Here is how that compares.
            </p>
            <a
              href="/login"
              className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:w-auto dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950"
            >
              Start free
            </a>
          </motion.div>

          <div className="w-full">
            <div className="grid grid-cols-2 gap-4 border-b border-neutral-200 pb-4 md:gap-6 dark:border-neutral-800">
              <motion.h3
                {...reveal(1)}
                className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white"
              >
                HOA Bud
              </motion.h3>
              <motion.h3
                {...reveal(2)}
                className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white"
              >
                Searching by hand
              </motion.h3>
            </div>

            <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {rows.map((row, index) => (
                <motion.li
                  key={row.key}
                  {...reveal(index)}
                  className="grid grid-cols-2 gap-4 md:gap-6"
                >
                  <Cell column="HOA Bud" {...row.hoaBud} />
                  <Cell column="Searching by hand" {...row.byHand} />
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
