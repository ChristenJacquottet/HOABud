"use client";

import { motion } from "motion/react";
import { Logo } from "@/components/logo";

// React Bits Pro footer-1, adapted for HOA Bud: brand column plus bordered link
// columns (real destinations only) and an oversized wordmark.

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950";

const reveal = (index: number) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" as const, delay: Math.min(index, 5) * 0.06 },
});

const footerCards = [
  {
    title: "Product",
    links: [
      { text: "Features", href: "/#features" },
      { text: "How it works", href: "/#how-it-works" },
      { text: "Pricing", href: "/#pricing" },
      { text: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Account",
    links: [
      { text: "Sign in", href: "/login" },
      { text: "Start free trial", href: "/signup" },
    ],
  },
  {
    title: "Legal",
    links: [
      { text: "Terms of Service", href: "/terms" },
      { text: "Privacy Policy", href: "/privacy" },
      { text: "Data Deletion", href: "/data-deletion" },
      { text: "Contact", href: "mailto:hello@hoabud.com" },
    ],
  },
];

export default function Footer1() {
  return (
    <footer className="relative w-full overflow-hidden bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
            <motion.div
              {...reveal(0)}
              className="mb-6 flex flex-col justify-between space-y-6 md:col-span-3 lg:col-span-1 lg:mb-0 lg:pr-8"
            >
              <Logo />

              <p className="max-w-md text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
                Answers from your governing documents, with the page they came
                from.
              </p>

              <p className="mt-auto text-sm text-neutral-500 dark:text-neutral-400">
                Answers are informational and not legal advice.
              </p>
            </motion.div>

            {footerCards.map((card, index) => (
              <motion.nav
                key={card.title}
                aria-label={card.title}
                {...reveal(index + 1)}
                className={`relative border border-neutral-200 p-6 transition-colors duration-200 hover:bg-neutral-50 sm:p-8 md:min-h-[240px] dark:border-neutral-800 dark:hover:bg-neutral-900 ${
                  index > 0 ? "-mt-px md:mt-0 md:-ml-px" : ""
                }`}
              >
                <p className="mb-6 text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                  {card.title}
                </p>
                <ul className="space-y-3">
                  {card.links.map((link) => (
                    <li key={link.text}>
                      <a
                        href={link.href}
                        className={`inline-flex items-center gap-1 rounded-sm text-sm text-neutral-600 no-underline transition-colors duration-200 hover:text-neutral-900 sm:text-base dark:text-neutral-400 dark:hover:text-white ${focusRing}`}
                      >
                        {link.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.nav>
            ))}
          </div>

          <motion.div
            {...reveal(3)}
            className="flex flex-col gap-2 border-t border-neutral-200 pt-6 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800 dark:text-neutral-400"
          >
            <p className="tabular-nums">© 2026 HOA Bud</p>
          </motion.div>

          <motion.div
            {...reveal(4)}
            className="relative flex items-center justify-center overflow-hidden pt-4 sm:pt-8"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 1000 200"
              xmlns="http://www.w3.org/2000/svg"
              className="h-auto w-full"
            >
              <text
                x="0"
                y="168"
                textLength="1000"
                lengthAdjust="spacingAndGlyphs"
                fontSize="210"
                fontWeight="500"
                className="fill-neutral-100 dark:fill-neutral-900"
              >
                HOA Bud
              </text>
            </svg>
          </motion.div>
        </div>
      </div>
    </footer>
  );
}
