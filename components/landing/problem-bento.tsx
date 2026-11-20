"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import Bento17 from "@/components/blocks/bento-17";
import Bento25 from "@/components/blocks/bento-25";
import Bento35 from "@/components/blocks/bento-35";

function Reveal({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{
        duration: 0.5,
        ease: "easeOut",
        delay: Math.min(index, 5) * 0.06,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * "What it does" section: three product-demo tiles (streaming cited answer,
 * OCR search, upload and indexing). Demo loops pause off-screen and render a
 * static end state for reduced motion; see the individual blocks.
 */
export default function ProblemBento() {
  return (
    <section
      id="problem"
      className="relative w-full overflow-hidden bg-neutral-50 py-16 sm:py-20 lg:py-24 dark:bg-neutral-900"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <Reveal index={0} className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
            What it does
          </p>
          <h2 className="mt-3 text-balance text-3xl font-medium leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white">
            Every rules question, answered from the documents
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
            Instead of scrolling PDFs on a shared drive or asking whoever
            remembers the rules, ask HOA Bud. It reads every page of a
            community&apos;s governing documents and shows you where each answer
            came from.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:mt-16 md:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          <Reveal
            index={1}
            className="md:col-span-2 lg:col-span-3 lg:row-span-2 lg:min-h-[800px]"
          >
            <Bento35 />
          </Reveal>
          <Reveal index={2} className="lg:col-span-2">
            <Bento17 />
          </Reveal>
          <Reveal index={3} className="lg:col-span-2">
            <Bento25 />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
