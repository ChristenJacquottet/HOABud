"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { ArrowRight } from "lucide-react";

// React Bits Pro cta-1, adapted for HOA Bud: the floating photo cards, mouse
// parallax and username form are replaced by a single "Start 14-day free trial" link.

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-50 dark:focus-visible:ring-offset-neutral-900";

const reveal = (index: number) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" as const, delay: Math.min(index, 5) * 0.06 },
});

export default function CTA1() {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="relative w-full bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <div>
            <motion.p
              {...reveal(0)}
              className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400"
            >
              Get started
            </motion.p>
            <motion.h2
              id={id}
              {...reveal(1)}
              className="mt-3 max-w-3xl text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
            >
              Upload your first community&apos;s documents today
            </motion.h2>
            <motion.p
              {...reveal(2)}
              className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400"
            >
              Create a workspace, add a community and upload its CC&amp;Rs,
              bylaws and rules as PDFs. Then ask your first question and check
              the cited page yourself.
            </motion.p>
            <motion.p
              {...reveal(3)}
              className="mt-4 text-sm tabular-nums text-neutral-500 dark:text-neutral-400"
            >
              14-day free trial · plans from $49 / month · no credit
              card
            </motion.p>
          </div>

          <motion.div
            {...reveal(4)}
            className="flex shrink-0 flex-col items-start gap-4"
          >
            <a
              href="/signup"
              className={`group inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground no-underline transition-colors duration-200 hover:bg-primary/90 ${focusRing}`}
            >
              Start 14-day free trial
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </a>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Already have an account?{" "}
              <a
                href="/login"
                className={`rounded-sm font-medium text-neutral-900 underline-offset-4 transition-colors duration-200 hover:underline dark:text-white ${focusRing}`}
              >
                Sign in
              </a>
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
