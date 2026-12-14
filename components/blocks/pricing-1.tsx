"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { useId, useState } from "react";
import { formatUsd, PLAN_ORDER, PLANS, SALES_EMAIL, type BillingInterval, type PlanDefinition } from "@/lib/billing/plans";

// React Bits Pro pricing-1, adapted for HOA Bud: Board / Portfolio / Firm with a
// monthly/annual toggle, plus Scale (contact us). Every plan starts with a
// 14-day trial, no card. Prices and limits come from lib/billing/plans.ts.

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950";

const primary = `inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground no-underline transition-colors duration-200 hover:bg-primary/90 ${focusRing}`;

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
      <span className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">{children}</span>
    </li>
  );
}

function IntervalToggle({
  interval,
  onChange,
}: {
  interval: BillingInterval;
  onChange: (interval: BillingInterval) => void;
}) {
  const options: { value: BillingInterval; label: string }[] = [
    { value: "month", label: "Monthly" },
    { value: "year", label: "Annual" },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Billing interval"
      className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-800 dark:bg-neutral-900"
    >
      {options.map((option) => {
        const checked = interval === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${focusRing} ${
              checked
                ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            {option.label}
            {option.value === "year" ? (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                2 months free
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function PlanPrice({ plan, interval }: { plan: PlanDefinition; interval: BillingInterval }) {
  const isScale = !plan.selfServe;
  const amount = interval === "year" ? plan.annualPrice : plan.monthlyPrice;
  return (
    <div className="mt-6">
      <div className="flex items-baseline gap-1.5">
        {isScale ? <span className="text-sm text-neutral-500 dark:text-neutral-400">from</span> : null}
        <span className="text-3xl font-medium tracking-tight tabular-nums text-neutral-900 sm:text-4xl dark:text-white">
          {formatUsd(amount)}
        </span>
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          {interval === "year" ? "per year" : "per month"}
        </span>
      </div>
      <p className="mt-1 h-5 text-sm text-neutral-500 dark:text-neutral-400">
        {interval === "year" ? `${formatUsd(Math.round(plan.annualPrice / 12))} / month, billed yearly` : "Billed monthly"}
      </p>
    </div>
  );
}

export default function Pricing1() {
  const id = useId();
  const [interval, setBillingInterval] = useState<BillingInterval>("month");

  return (
    <section
      id="pricing"
      aria-labelledby={id}
      className="relative w-full bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal(0)} className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
              Pricing
            </p>
            <h2
              id={id}
              className="mt-3 text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
            >
              Priced per portfolio, not per door.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
              Every plan answers from your governing documents and links to the
              exact page. Try any plan free for 14 days — no credit card.
            </p>
          </div>
          <IntervalToggle interval={interval} onChange={setBillingInterval} />
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 md:grid-cols-2 xl:grid-cols-4 lg:gap-5">
          {PLAN_ORDER.map((planId, index) => {
            const plan = PLANS[planId];
            const isScale = !plan.selfServe;
            return (
              <motion.div
                key={plan.id}
                {...reveal(index + 1)}
                className={`flex flex-col rounded-xl border bg-white p-6 dark:bg-neutral-950 ${
                  plan.popular
                    ? "border-primary ring-1 ring-primary dark:border-primary"
                    : "border-neutral-200 dark:border-neutral-800"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">{plan.name}</h3>
                  {plan.popular ? (
                    <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                      Most popular
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 min-h-[2lh] text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">{plan.tagline}</p>

                <PlanPrice plan={plan} interval={interval} />

                <ul className="mb-8 mt-6 space-y-3">
                  {plan.features.map((feature) => (
                    <Feature key={feature}>{feature}</Feature>
                  ))}
                </ul>

                <div className="flex-1" />

                {isScale ? (
                  <a href={`mailto:${SALES_EMAIL}?subject=HOA%20Bud%20Scale%20plan`} className={secondary}>
                    Contact us
                  </a>
                ) : (
                  <a href="/signup" className={plan.popular ? primary : secondary}>
                    Start 14-day free trial
                  </a>
                )}
              </motion.div>
            );
          })}
        </div>

        <motion.p
          {...reveal(5)}
          className="mt-8 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400"
        >
          The trial includes 5 communities, 50 PDFs and 150 questions. Pick a plan
          any time; change or cancel from the billing portal. Prices in USD.
        </motion.p>
      </div>
    </section>
  );
}
