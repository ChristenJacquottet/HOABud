"use client";

import { motion, AnimatePresence } from "motion/react";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { MessageCircleQuestion, Gavel, Scale } from "lucide-react";

type Citation = { id: string; label: string };

type Feature = {
  id: string;
  title: string;
  description: string;
  icon: typeof MessageCircleQuestion;
  vignette: {
    question: string;
    flag?: string;
    answer: { text: string; cite?: string }[];
    sources: Citation[];
  };
};

const features: Feature[] = [
  {
    id: "allowed",
    title: "“Is this allowed?”",
    description:
      "A resident asks about trailers, fences or paint colors. Instead of scrolling through the CC&Rs, ask once and get the answer with the page it came from.",
    icon: MessageCircleQuestion,
    vignette: {
      question: "Can residents park trailers in driveways?",
      answer: [
        {
          text: "No. Trailers, boats and RVs may not be kept in driveways or on the street, except briefly for loading and unloading.",
          cite: "S1",
        },
        {
          text: "They may be stored inside a closed garage.",
          cite: "S1",
        },
      ],
      sources: [{ id: "S1", label: "CC&Rs, p. 14" }],
    },
  },
  {
    id: "enforcement",
    title: "Before a violation letter goes out",
    description:
      "Find the exact rule, the notice period and the fine schedule, each with a page citation, before you send anything.",
    icon: Gavel,
    vignette: {
      question: "What notice is required before we fine for a parking violation?",
      answer: [
        {
          text: "The owner must receive written notice and a chance to correct the violation before any fine.",
          cite: "S1",
        },
        {
          text: "The fine schedule lists the amounts for first and repeat violations.",
          cite: "S2",
        },
      ],
      sources: [
        { id: "S1", label: "CC&Rs, p. 22" },
        { id: "S2", label: "Rules & Regulations, p. 6" },
      ],
    },
  },
  {
    id: "conflicts",
    title: "Board meeting prep",
    description:
      "When an amendment changed an older rule, HOA Bud points out the conflict and cites both documents, so the board sees the whole picture.",
    icon: Scale,
    vignette: {
      question: "What is the minimum lease term?",
      flag: "Documents disagree",
      answer: [
        { text: "The CC&Rs set a six-month minimum lease term.", cite: "S1" },
        { text: "A later amendment changes it to twelve months.", cite: "S2" },
        {
          text: "Confirm with the association’s attorney which provision governs.",
        },
      ],
      sources: [
        { id: "S1", label: "CC&Rs, p. 31" },
        { id: "S2", label: "Amendment 2, p. 1" },
      ],
    },
  },
];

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

function CiteChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 align-middle text-xs font-medium tabular-nums text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
      {children}
    </span>
  );
}

export function Features2() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const active = features[activeIndex];

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = features.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = activeIndex === last ? 0 : activeIndex + 1;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = activeIndex === 0 ? last : activeIndex - 1;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = last;
    }
    if (next !== null) {
      event.preventDefault();
      setActiveIndex(next);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <section
      id="problem"
      className="relative w-full overflow-hidden bg-neutral-50 py-16 sm:py-20 lg:py-24 dark:bg-neutral-900"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col">
            <motion.div {...reveal(0)}>
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
                The hard way, made quick
              </p>
              <h2 className="mt-3 max-w-xl text-balance text-3xl font-medium leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white">
                Stop digging through PDFs for every answer
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
                Resident questions, violation letters and board prep all start
                with finding the right rule. HOA Bud finds it in your community’s
                documents and shows the page it came from.
              </p>
            </motion.div>

            <div
              role="tablist"
              aria-label="Common manager tasks"
              aria-orientation="vertical"
              className="mt-10 space-y-2 sm:mt-12"
            >
              {features.map((feature, index) => {
                const Icon = feature.icon;
                const isActive = activeIndex === index;

                return (
                  <motion.button
                    key={feature.id}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`problem-tab-${feature.id}`}
                    aria-selected={isActive}
                    aria-controls="problem-panel"
                    tabIndex={isActive ? 0 : -1}
                    {...reveal(index + 1)}
                    onClick={() => setActiveIndex(index)}
                    onKeyDown={onTabKeyDown}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-lg border px-5 py-4 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-50 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-900 ${
                      isActive
                        ? "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950"
                        : "border-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      className={`mt-0.5 h-5 w-5 shrink-0 transition-colors duration-200 ${
                        isActive
                          ? "text-neutral-900 dark:text-white"
                          : "text-neutral-500 dark:text-neutral-400"
                      }`}
                      strokeWidth={1.75}
                    />
                    <span className="flex flex-col">
                      <span
                        className={`text-lg font-medium transition-colors duration-200 sm:text-xl ${
                          isActive
                            ? "text-neutral-900 dark:text-white"
                            : "text-neutral-600 dark:text-neutral-400"
                        }`}
                      >
                        {feature.title}
                      </span>
                      <span className="mt-1 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
                        {feature.description}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <motion.div
            {...reveal(1)}
            id="problem-panel"
            role="tabpanel"
            aria-labelledby={`problem-tab-${active.id}`}
            className="relative flex min-h-[440px] w-full flex-col items-center justify-center rounded-xl border border-neutral-200 bg-neutral-100 p-4 sm:min-h-[500px] sm:p-8 dark:border-neutral-800 dark:bg-neutral-800"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="w-full max-w-md"
              >
                <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-950">
                  <div className="flex justify-end">
                    <p className="max-w-[85%] rounded-xl bg-neutral-100 px-4 py-2.5 text-sm leading-relaxed text-neutral-900 sm:text-base dark:bg-neutral-800 dark:text-white">
                      {active.vignette.question}
                    </p>
                  </div>

                  <div className="mt-4">
                    {active.vignette.flag ? (
                      <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-2.5 py-0.5 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-300">
                        <Scale
                          aria-hidden="true"
                          className="h-3.5 w-3.5"
                          strokeWidth={1.75}
                        />
                        {active.vignette.flag}
                      </span>
                    ) : null}
                    <p className="text-sm leading-relaxed text-neutral-900 sm:text-base dark:text-white">
                      {active.vignette.answer.map((part, i) => (
                        <span key={i}>
                          {part.text}
                          {part.cite ? (
                            <>
                              {" "}
                              <CiteChip>[{part.cite}]</CiteChip>
                            </>
                          ) : null}{" "}
                        </span>
                      ))}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                      Sources
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {active.vignette.sources.map((source) => (
                        <li key={source.id}>
                          <CiteChip>
                            [{source.id}] {source.label}
                          </CiteChip>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
            <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
              Example answer from a sample community’s documents.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default Features2;
