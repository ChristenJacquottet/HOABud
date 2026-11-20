"use client";

import { motion } from "motion/react";
import {
  BookOpenCheck,
  ScanText,
  CircleHelp,
  Building2,
  Users,
  Lock,
} from "lucide-react";

const features = [
  {
    icon: BookOpenCheck,
    title: "Every answer cites its page",
    description:
      "Each claim links to the document and page, like “[S1] CC&Rs, p. 14”, and clicking the citation opens the PDF right at that page.",
  },
  {
    icon: ScanText,
    title: "Scanned documents work too",
    description:
      "Pages without a text layer are read with OCR, so older scanned CC&Rs and amendments are searchable alongside everything else.",
  },
  {
    icon: CircleHelp,
    title: "Says when it doesn’t know",
    description:
      "If the documents don’t cover a question, HOA Bud says so instead of guessing. When documents conflict, it points out the conflict and cites both.",
  },
  {
    icon: Building2,
    title: "Every community kept separate",
    description:
      "Each property has its own documents and conversations, so answers for one community come only from that community’s documents.",
  },
  {
    icon: Users,
    title: "Roles for your whole team",
    description:
      "Invite teammates by email. Admins manage properties, documents, invitations and billing; members read and ask.",
  },
  {
    icon: Lock,
    title: "Private by design",
    description:
      "Each workspace is isolated with row-level security, and PDFs sit in a private bucket, opened only through short-lived links.",
  },
];

export function Features1() {
  return (
    <section
      id="features"
      className="relative w-full overflow-hidden bg-white py-16 sm:py-20 lg:py-24 dark:bg-neutral-950"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0 }}
          className="max-w-3xl"
        >
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-400">
            Features
          </p>
          <h2 className="mt-3 text-balance text-3xl font-medium leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-5xl dark:text-white">
            Answers you can check, from documents you control
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
            Built for managers who need to point to the exact page, across every
            community they manage.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-12">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{
                  duration: 0.5,
                  ease: "easeOut",
                  delay: Math.min(index, 5) * 0.06,
                }}
                className="flex flex-col"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-800">
                  <Icon
                    aria-hidden="true"
                    className="h-5 w-5 text-neutral-900 dark:text-white"
                    strokeWidth={1.75}
                  />
                </span>
                <h3 className="mt-4 text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Features1;
