"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUp, Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

// React Bits Pro hero-15 (centered headline with a chat-style input), adapted
// for HOA Bud. The input is real: the question is carried through sign-in and
// pre-filled in the dashboard chat. Below it, a real product screenshot shows
// an actual cited answer (the "real output above the fold" principle).

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950";

const examples = [
  "Can residents park trailers in driveways?",
  "What notice is required before a fine?",
  "Do fences need architectural approval?"
];

const facts = ["Free for up to 5 documents", "No credit card", "Scanned PDFs supported"];

export function Hero15() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const reduce = useReducedMotion();

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: EASE, delay }
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = query.trim();
    const next = question ? `/dashboard?q=${encodeURIComponent(question.slice(0, 300))}` : "/dashboard";
    router.push(`/login?next=${encodeURIComponent(next)}`);
  };

  return (
    <section className="relative w-full overflow-hidden bg-white pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20 dark:bg-neutral-950">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <motion.div {...rise(0.05)}>
            <a
              href="#how-it-works"
              className={`group inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-700 no-underline transition-colors duration-200 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 ${focusRing}`}
            >
              Now reads scanned CC&amp;Rs with OCR
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </a>
          </motion.div>

          <motion.h1
            {...rise(0.12)}
            className="mt-8 max-w-4xl text-balance text-4xl font-medium leading-[1.05] tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl dark:text-white"
          >
            Answers from your HOA documents, cited to the page
          </motion.h1>

          <motion.p
            {...rise(0.2)}
            className="mt-6 max-w-2xl text-balance text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400"
          >
            Upload a community&apos;s CC&amp;Rs, bylaws, rules and amendments. Ask in plain English and get an
            answer drawn only from those documents, with a link to the exact page behind every claim.
          </motion.p>

          <motion.form {...rise(0.28)} onSubmit={onSubmit} className="mt-10 w-full max-w-2xl">
            <label htmlFor="hero-ask" className="sr-only">
              Ask a question about your community&apos;s documents
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white p-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow duration-200 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:ring-offset-white dark:border-neutral-800 dark:bg-neutral-900 dark:focus-within:ring-offset-neutral-950">
              <input
                id="hero-ask"
                type="text"
                value={query}
                maxLength={300}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ask about your community's rules..."
                className="h-11 min-w-0 flex-1 bg-transparent px-3 text-left text-sm text-neutral-900 placeholder:text-neutral-500 focus:outline-none sm:text-base dark:text-white dark:placeholder:text-neutral-400"
              />
              <button
                type="submit"
                aria-label="Ask HOA Bud"
                className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-neutral-900 text-white transition-[background-color,transform] duration-200 hover:bg-neutral-700 active:scale-[0.96] dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 ${focusRing}`}
              >
                <ArrowUp className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setQuery(example)}
                  className={`cursor-pointer rounded-full border border-neutral-200 px-3 py-1.5 text-xs text-neutral-600 transition-colors duration-200 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:text-white ${focusRing}`}
                >
                  {example}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
              You&apos;ll create a free workspace and upload your documents first; your question will be waiting.
            </p>
          </motion.form>

          <motion.div {...rise(0.36)} className="mt-8 flex flex-col items-center gap-5">
            <a
              href="/login"
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground no-underline transition-[background-color,transform] duration-200 hover:bg-primary/90 active:scale-[0.98] ${focusRing}`}
            >
              Start free
            </a>
            <ul className="flex flex-col gap-2 text-sm text-neutral-600 sm:flex-row sm:gap-6 dark:text-neutral-400">
              {facts.map((fact) => (
                <li key={fact} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" strokeWidth={2} aria-hidden="true" />
                  {fact}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.figure
            initial={{ opacity: 0, y: reduce ? 0 : 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.45 }}
            className="mt-14 w-full max-w-4xl overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_48px_-24px_rgba(20,33,61,0.25)] sm:mt-16 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex items-center gap-1.5 border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <span className="ml-3 text-xs text-neutral-500">HOA Bud · Magnolia Creek HOA (sample community)</span>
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
            <figcaption className="sr-only">A real HOA Bud answer with a citation linking to the source page.</figcaption>
          </motion.figure>
        </div>
      </div>
    </section>
  );
}

export default Hero15;
