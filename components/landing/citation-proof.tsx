"use client";

import { FileText } from "lucide-react";
import { motion } from "motion/react";
import { BlurHighlight } from "@/components/react-bits/blur-highlight";

// Shows the core promise: every answer is traceable to a highlighted passage on
// a specific page. Uses the React Bits Pro starter component BlurHighlight.

const reveal = (index: number) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" as const, delay: Math.min(index, 5) * 0.06 }
});

const PASSAGE =
  "1.1 Trailers, boats, and recreational vehicles may not be parked in driveways or on streets for more than 48 consecutive hours. Owners may request a 7-day exception from the Board in writing. 1.2 Commercial vehicles over 10,000 lbs are prohibited at all times.";

export default function CitationProof() {
  return (
    <section
      id="citations"
      aria-labelledby="citations-heading"
      className="w-full bg-neutral-50 py-16 sm:py-20 lg:py-24 dark:bg-neutral-900"
    >
      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <motion.div {...reveal(0)}>
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
            Citations
          </p>
          <h2
            id="citations-heading"
            className="mt-3 max-w-xl text-balance text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
          >
            Check any answer in one click
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
            Every claim carries a citation like [S1]. Open it and the PDF lands on the cited page, so you can
            read the clause yourself before you quote it to a resident or the board.
          </p>
          <ul className="mt-8 space-y-3 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
            <li>Answers come only from that community&apos;s uploaded documents.</li>
            <li>If the documents don&apos;t cover it, HOA Bud says so instead of guessing.</li>
            <li>Where an amendment and an older rule disagree, both are cited.</li>
          </ul>
        </motion.div>

        <motion.div {...reveal(1)} className="relative">
          <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6 dark:border-neutral-800 dark:bg-neutral-950">
            <p className="text-sm text-neutral-500 dark:text-neutral-400">Answer</p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-900 sm:text-base dark:text-white">
              Trailers can stay in a driveway for up to 48 consecutive hours. Owners can ask the Board in writing
              for a 7-day exception.{" "}
              <span className="whitespace-nowrap rounded-md border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                [S1] Rules &amp; Regulations, p. 3
              </span>
            </p>
          </div>

          <div className="ml-6 mt-4 rounded-xl border border-neutral-200 bg-white p-5 sm:ml-10 sm:p-6 dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between gap-3 border-b border-neutral-200 pb-3 dark:border-neutral-800">
              <span className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-white">
                <FileText className="h-4 w-4 text-neutral-500" strokeWidth={1.75} aria-hidden="true" />
                Rules &amp; Regulations.pdf
              </span>
              <span className="text-xs tabular-nums text-neutral-500 dark:text-neutral-400">Page 3 of 12</span>
            </div>
            <p className="mt-3 text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
              Article 1. Parking
            </p>
            <BlurHighlight
              className="mt-2 font-serif text-sm leading-relaxed text-neutral-800 dark:text-neutral-200"
              highlightedBits={["48 consecutive hours", "7-day exception from the Board in writing"]}
              highlightColor="rgba(29, 121, 167, 0.18)"
              blurAmount={4}
              inactiveOpacity={0.5}
              highlightDelay={0.5}
              highlightDuration={0.8}
              viewportOptions={{ once: true, amount: 0.6 }}
            >
              {PASSAGE}
            </BlurHighlight>
            <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
              Sample community documents, shown for illustration.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
