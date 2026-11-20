"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

// React Bits Pro faq-1, adapted for HOA Bud: sticky header column plus a
// single-open accordion, revealed on scroll.

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const reveal = (index: number) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" as const, delay: Math.min(index, 5) * 0.06 },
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

export default function FAQ1() {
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
      className="relative w-full overflow-x-clip bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <motion.div
            {...reveal(0)}
            className="flex flex-col lg:sticky lg:top-24 lg:self-start"
          >
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
              FAQ
            </p>
            <h2
              id={id}
              className="mt-3 text-3xl font-medium tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white"
            >
              Questions managers ask
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
              Plans, documents, accuracy and privacy.
            </p>
          </motion.div>

          <div className="flex flex-col gap-2">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              const panelId = `${id}-panel-${index}`;
              const buttonId = `${id}-button-${index}`;
              return (
                <motion.div
                  key={faq.question}
                  {...reveal(index + 1)}
                  className={`rounded-xl transition-colors duration-200 ${
                    isOpen
                      ? "bg-neutral-100 dark:bg-neutral-800"
                      : "bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800"
                  }`}
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleFAQ(index)}
                      className="flex w-full cursor-pointer items-start justify-between gap-4 rounded-xl px-6 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-8 sm:py-6"
                    >
                      <span className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
                        {faq.question}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
                        className="mt-1 shrink-0"
                      >
                        <ChevronDown
                          aria-hidden="true"
                          className="h-5 w-5 text-neutral-600 dark:text-neutral-400"
                          strokeWidth={1.75}
                        />
                      </motion.span>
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
                        <div className="px-6 pb-6 pr-12 sm:px-8 sm:pb-7 sm:pr-16">
                          <p className="text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
                            {faq.answer}
                          </p>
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
