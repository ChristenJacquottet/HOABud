"use client";

import { useId, useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

// React Bits Pro faq-2, adapted for HOA Bud: each question is a chat bubble
// that opens its answer as a reply bubble. Revealed on scroll, single-open.

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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

const faqs = [
  {
    question: "Do I need a credit card?",
    answer:
      "No. The Free plan includes up to 5 documents and 50 questions per month with no credit card. You only add payment details if you upgrade to Starter from the dashboard.",
  },
  {
    question: "What documents can I upload?",
    answer:
      "PDFs of your governing documents: CC&Rs, bylaws, rules and regulations, amendments and policies, up to 20 MB each. Scanned documents work too: pages without a text layer are read with OCR. You can see each document's indexing status and retry any that fail.",
  },
  {
    question: "Does it make things up?",
    answer:
      "Answers come only from the documents uploaded for that community, and every claim cites the document and page so you can open the PDF and check. If the documents don't answer the question, HOA Bud says so instead of guessing. When documents conflict, it points out the conflict and cites both.",
  },
  {
    question: "Is this legal advice?",
    answer:
      "No. HOA Bud is not a lawyer. It shows you what your documents say and where. For disputes, enforcement decisions or legal interpretation, confirm with the association's attorney.",
  },
  {
    question: "Who can see our documents?",
    answer:
      "Only members of your workspace. Each workspace's data is isolated with row-level security in Postgres, and PDFs are stored in a private bucket and opened through short-lived links.",
  },
  {
    question: "Can we delete documents?",
    answer:
      "Yes. Owners and admins can delete a document at any time. Deleting removes both the file and its index.",
  },
  {
    question: "We manage many communities. Does that work?",
    answer:
      "Yes. Your management company gets one workspace, and each community is its own property with its own documents and conversations. Invite teammates by email as admins or members.",
  },
];

export default function FAQ2() {
  const id = useId();
  const reduce = useReducedMotion();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section
      id="faq"
      aria-labelledby={id}
      className="relative w-full overflow-x-clip bg-neutral-50 py-16 sm:py-20 lg:py-24 dark:bg-neutral-900"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16 xl:gap-20">
          <motion.div
            {...reveal(0)}
            className="flex flex-col items-start lg:sticky lg:top-24 lg:self-start"
          >
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
              FAQ
            </p>
            <h2
              id={id}
              className="mt-3 text-balance text-3xl font-medium leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
            >
              Questions managers ask
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
              Plans, documents, accuracy and privacy.
            </p>

            <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row">
              <a
                href="/login"
                className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-50 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-900"
              >
                Start free
              </a>
              <a
                href="#how-it-works"
                className="group inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-6 text-sm font-medium text-neutral-900 transition-colors duration-200 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white dark:hover:bg-neutral-800 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-900"
              >
                See how it works
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                />
              </a>
            </div>
          </motion.div>

          <div className="flex flex-col gap-5">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              const panelId = `${id}-answer-${index}`;
              const buttonId = `${id}-question-${index}`;
              return (
                <motion.div
                  key={faq.question}
                  {...reveal(index + 1)}
                  className="flex flex-col"
                >
                  <h3 className="text-lg font-medium sm:text-xl">
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleFAQ(index)}
                      className="group flex w-full cursor-pointer items-start gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-4 focus-visible:ring-offset-neutral-50 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-900"
                    >
                      <span
                        className={`max-w-[85%] flex-1 rounded-xl rounded-tl-sm border px-5 py-3 leading-snug text-neutral-900 transition-colors duration-200 sm:max-w-[75%] dark:text-white ${
                          isOpen
                            ? "border-neutral-300 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800"
                            : "border-neutral-200 bg-white group-hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-950 dark:group-hover:bg-neutral-800"
                        }`}
                      >
                        {faq.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`mt-2.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                          isOpen
                            ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                            : "border-neutral-300 text-neutral-600 group-hover:border-neutral-500 dark:border-neutral-700 dark:text-neutral-400 dark:group-hover:border-neutral-500"
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                        ) : (
                          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                        )}
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          height: { duration: reduce ? 0 : 0.35, ease: EASE },
                          opacity: { duration: reduce ? 0 : 0.25, ease: EASE },
                        }}
                        className="overflow-hidden"
                      >
                        <div className="ml-auto mt-3 max-w-[85%] sm:max-w-[75%]">
                          <div className="rounded-xl rounded-tr-sm bg-neutral-900 px-5 py-3 dark:bg-white">
                            <p className="text-sm leading-relaxed text-white sm:text-base dark:text-neutral-950">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
