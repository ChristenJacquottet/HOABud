"use client";

import { ArrowRight, Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

// React Bits Pro hero-1, adapted for HOA Bud: real product screenshot in the
// media slot, honest plan facts instead of a social-proof avatar strip.

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950";

const primary = `inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground no-underline transition-[background-color,transform] duration-200 hover:bg-primary/90 active:scale-[0.98] sm:w-auto ${focusRing}`;

const secondary = `group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-5 text-sm font-medium text-neutral-900 no-underline transition-[background-color,transform] duration-200 hover:bg-neutral-50 active:scale-[0.98] sm:w-auto dark:border-neutral-800 dark:bg-neutral-950 dark:text-white dark:hover:bg-neutral-900 ${focusRing}`;

const facts = ["Free for up to 5 documents", "No credit card", "Scanned PDFs supported"];

export function Hero1() {
  const reduce = useReducedMotion();

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: EASE, delay }
  });

  return (
    <section className="relative w-full overflow-hidden bg-white pb-16 pt-10 sm:pb-20 sm:pt-14 lg:pb-24 dark:bg-neutral-950">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col items-start">
            <motion.a
              href="#how-it-works"
              {...rise(0.05)}
              className={`group inline-flex max-w-full items-center gap-3 rounded-full border border-neutral-200 py-1 pl-1 pr-4 text-sm text-neutral-900 no-underline transition-colors duration-200 hover:border-neutral-300 dark:border-neutral-800 dark:text-white dark:hover:border-neutral-700 ${focusRing}`}
            >
              <span className="shrink-0 rounded-full bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white dark:bg-white dark:text-neutral-900">
                New
              </span>
              <span className="truncate">Reads scanned CC&amp;Rs with OCR</span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5 dark:text-neutral-400"
                strokeWidth={1.75}
              />
            </motion.a>

            <motion.h1
              {...rise(0.1)}
              className="mt-8 max-w-2xl text-balance text-4xl font-medium leading-[1.06] tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl dark:text-white"
            >
              Answers from your HOA documents, cited to the page
            </motion.h1>

            <motion.p
              {...rise(0.16)}
              className="mt-6 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400"
            >
              Upload a community&apos;s CC&amp;Rs, bylaws, rules and amendments. Ask in plain English and
              get an answer drawn only from those documents, with a link to the exact page behind every
              claim.
            </motion.p>

            <motion.div {...rise(0.22)} className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <a href="/login" className={primary}>
                Start free
              </a>
              <a href="#how-it-works" className={secondary}>
                See how it works
                <ArrowRight
                  className="h-4 w-4 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5 dark:text-neutral-400"
                  strokeWidth={1.75}
                />
              </a>
            </motion.div>

            <motion.ul
              {...rise(0.28)}
              className="mt-10 flex flex-col gap-2 text-sm text-neutral-600 sm:flex-row sm:flex-wrap sm:gap-x-6 dark:text-neutral-400"
            >
              {facts.map((fact) => (
                <li key={fact} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" strokeWidth={2} aria-hidden="true" />
                  {fact}
                </li>
              ))}
            </motion.ul>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: reduce ? 1 : 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.2 }}
            className="relative w-full"
          >
            <figure className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_48px_-24px_rgba(20,33,61,0.25)] dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-center gap-1.5 border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
                <span className="h-2.5 w-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                <span className="ml-3 text-xs text-neutral-500">HOA Bud · Magnolia Creek HOA</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- static screenshot, sized explicitly */}
              <img
                src="/assets/product-chat.png"
                alt="HOA Bud answering how long a boat trailer may stay in a driveway, citing the rules and regulations PDF"
                width={1516}
                height={798}
                loading="eager"
                decoding="async"
                className="block h-auto w-full"
              />
              <figcaption className="sr-only">
                A real HOA Bud answer with a citation chip linking to the source page.
              </figcaption>
            </figure>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default Hero1;
