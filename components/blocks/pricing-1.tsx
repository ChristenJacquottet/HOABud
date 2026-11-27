"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { useId } from "react";

// React Bits Pro pricing-1, adapted for HOA Bud: two plans (Free and Starter),
// no billing toggle, no enterprise tier, no animated border.

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950";

const primary = `inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground no-underline transition-colors duration-200 hover:bg-primary/90 ${focusRing}`;

// Free plan uses the secondary style so the highlighted plan carries the one accent.
const secondary = `inline-flex h-11 w-full items-center justify-center rounded-lg border border-neutral-200 bg-white px-5 text-sm font-medium text-neutral-900 no-underline transition-colors duration-200 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white dark:hover:bg-neutral-800 ${focusRing}`;

const reveal = (index: number) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" as const, delay: Math.min(index, 5) * 0.06 },
});

function Feature({ children }: { children: string }) {
  return (
    <li className="flex items-start gap-3">
      <Check
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900 dark:text-white"
        strokeWidth={2}
      />
      <span className="text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
        {children}
      </span>
    </li>
  );
}

export default function Pricing1() {
  const id = useId();

  return (
    <section
      id="pricing"
      aria-labelledby={id}
      className="relative w-full bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal(0)}>
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
            Pricing
          </p>
          <h2
            id={id}
            className="mt-3 text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
          >
            Start free. Upgrade when you need more.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
            Both plans give you answers from your governing documents, with the
            page they came from. Starter raises the document and question
            limits.
          </p>
        </motion.div>

        <div className="mt-10 grid max-w-4xl grid-cols-1 gap-4 sm:mt-12 md:grid-cols-2 lg:gap-6">
          <motion.div
            {...reveal(1)}
            className="flex flex-col rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-neutral-800 dark:bg-neutral-950"
          >
            <h3 className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
              Free
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
              Try HOA Bud on a few of your documents.
            </p>
            <div className="mt-6 flex items-baseline gap-1.5">
              <span className="text-3xl font-medium tracking-tight tabular-nums text-neutral-900 sm:text-4xl dark:text-white">
                $0
              </span>
              <span className="text-sm text-neutral-500 dark:text-neutral-400">
                per month
              </span>
            </div>

            <ul className="mb-8 mt-8 space-y-3">
              <Feature>Up to 5 documents</Feature>
              <Feature>50 questions per month</Feature>
              <Feature>No credit card required</Feature>
            </ul>

            <div className="flex-1" />

            <a href="/login" className={secondary}>
              Start free
            </a>
          </motion.div>

          <motion.div
            {...reveal(2)}
            className="flex flex-col rounded-xl border border-primary bg-white p-6 ring-1 ring-primary sm:p-8 dark:border-primary dark:bg-neutral-950"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
                Starter
              </h3>
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                Recommended
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
              For managers who need more documents and questions.
            </p>
            <div className="mt-6 flex items-baseline gap-1.5">
              {/* TODO(pricing): set the real Starter price */}
              <span className="text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl dark:text-white">
                Set at launch
              </span>
            </div>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Monthly subscription
            </p>

            <ul className="mb-8 mt-8 space-y-3">
              <Feature>Up to 500 documents</Feature>
              <Feature>5,000 questions per month</Feature>
              <Feature>Upgrade from your dashboard</Feature>
              <Feature>Cancel from the billing portal</Feature>
            </ul>

            <div className="flex-1" />

            <a href="/login" className={primary}>
              Start free
            </a>
            <p className="mt-3 text-center text-sm text-neutral-500 dark:text-neutral-400">
              Everyone starts on Free, then upgrades from the dashboard.
            </p>
          </motion.div>
        </div>

        <motion.p
          {...reveal(3)}
          className="mt-8 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400"
        >
          No credit card for the Free plan. Upgrade or cancel any time from the
          billing portal.
        </motion.p>
      </div>
    </section>
  );
}
