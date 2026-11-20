"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Check, FileText, Upload } from "lucide-react";

/**
 * A governing document dropped into the upload zone, indexed, and turned into
 * status chips. Demo content is illustrative (fictional "Magnolia Creek HOA").
 */
type Job = {
  name: string;
  chips: string[];
};
const jobs: Job[] = [
  { name: "CC&Rs.pdf", chips: ["52 pages", "18 via OCR", "Indexed"] },
  { name: "Bylaws.pdf", chips: ["24 pages", "Indexed"] },
  {
    name: "2023 Parking Amendment.pdf",
    chips: ["3 pages", "3 via OCR", "Indexed"],
  },
];
type Phase = "drop" | "process" | "done";
const ease = [0.22, 1, 0.36, 1] as const;
const R = 26;
const CIRC = 2 * Math.PI * R;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
/** False on the server and during hydration, then the real preference. */
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

export default function Bento25() {
  const reduce = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.3 });
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("drop");
  const [progress, setProgress] = useState(0);
  const [hovering, setHovering] = useState(false);
  const job = jobs[index % jobs.length];
  useEffect(() => {
    if (!inView || reduce) return;
    let cancelled = false;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) =>
      timers.push(window.setTimeout(() => !cancelled && fn(), ms));
    // Restart the current file from the top whenever the tile comes back into view.
    at(0, () => {
      setPhase("drop");
      setProgress(0);
    });
    at(900, () => setPhase("process"));
    for (let i = 1; i <= 10; i++) at(900 + i * 140, () => setProgress(i / 10));
    at(2500, () => setPhase("done"));
    at(5200, () => setIndex((n) => n + 1));
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [inView, reduce, index]);
  // Reduced motion: show the first document already indexed.
  const displayPhase = reduce ? "done" : phase;
  return (
    <article className="group relative flex h-full min-h-[380px] w-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <div
        ref={stageRef}
        className="@container relative min-h-[240px] flex-1 overflow-hidden border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div className="absolute inset-0 flex items-center justify-center px-6 py-5">
          <div className="relative w-full max-w-[240px] @2xl:max-w-[320px]">
            <div className="pointer-events-none absolute -left-8 top-1/2 z-10 flex h-[140px] w-16 -translate-y-1/2 items-center justify-center @sm:-left-16 @2xl:-left-[88px]">
              <AnimatePresence mode="wait">
                {displayPhase === "drop" && (
                  <motion.div
                    key={job.name}
                    initial={{ opacity: 0, y: -30, rotate: -6 }}
                    animate={{ opacity: 1, y: 0, rotate: -3 }}
                    exit={{ opacity: 0, x: 60, scale: 0.7 }}
                    transition={{ duration: 0.5, ease }}
                    className="flex h-[88px] w-16 flex-col justify-between rounded-lg border border-neutral-200 bg-white p-2.5 shadow-sm dark:border-neutral-700 dark:bg-neutral-950"
                  >
                    <FileText
                      aria-hidden="true"
                      className="h-5 w-5 text-neutral-700 dark:text-neutral-300"
                    />
                    <div className="space-y-1">
                      <div className="h-1 w-full rounded-full bg-neutral-200 dark:bg-neutral-800" />
                      <div className="h-1 w-3/4 rounded-full bg-neutral-200 dark:bg-neutral-800" />
                    </div>
                    <span className="truncate text-[9px] font-medium text-neutral-600 dark:text-neutral-400">
                      {job.name}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              aria-label="Index another sample document"
              onClick={() => {
                setPhase("drop");
                setProgress(0);
                setIndex((value) => value + 1);
              }}
              onMouseEnter={() => setHovering(true)}
              onMouseLeave={() => setHovering(false)}
              className={`relative flex h-[140px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-4 focus-visible:ring-offset-neutral-50 dark:focus-visible:ring-offset-neutral-900 ${
                displayPhase === "drop" && !hovering
                  ? "border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-950"
                  : "border-neutral-900 bg-white dark:border-white dark:bg-neutral-950"
              }`}
            >
              <div className="relative flex h-16 w-16 items-center justify-center">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 64 64"
                  className="absolute inset-0 h-full w-full -rotate-90"
                >
                  <circle
                    cx={32}
                    cy={32}
                    r={R}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    className="text-neutral-200 dark:text-neutral-800"
                  />
                  <motion.circle
                    cx={32}
                    cy={32}
                    r={R}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeDasharray={CIRC}
                    initial={false}
                    animate={{
                      strokeDashoffset:
                        CIRC * (1 - (displayPhase === "done" ? 1 : progress)),
                    }}
                    transition={{ duration: reduce ? 0 : 0.2 }}
                    className="text-neutral-900 dark:text-white"
                  />
                </svg>
                <AnimatePresence mode="wait" initial={false}>
                  {displayPhase === "done" ? (
                    <motion.span
                      key="done"
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ duration: 0.3, ease }}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                    >
                      <Check
                        aria-hidden="true"
                        className="h-4 w-4"
                        strokeWidth={2.5}
                      />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="up"
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ duration: 0.3, ease }}
                      className="text-neutral-500 dark:text-neutral-400"
                    >
                      <Upload aria-hidden="true" className="h-5 w-5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <span className="mt-2 max-w-[90%] truncate text-[10px] font-medium tabular-nums text-neutral-600 dark:text-neutral-400">
                {hovering
                  ? "Try another document"
                  : displayPhase === "drop"
                    ? "Drop PDFs here · up to 20 MB"
                    : displayPhase === "process"
                      ? `Indexing ${job.name} · ${Math.round(progress * 100)}%`
                      : `${job.name} ready to ask`}
              </span>

              <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                <AnimatePresence>
                  {displayPhase === "done" &&
                    job.chips.map((chip, i) => (
                      <motion.span
                        key={`${job.name}-${chip}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.35, delay: i * 0.08, ease }}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-medium tabular-nums text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300"
                      >
                        {chip === "Indexed" && (
                          <Check
                            aria-hidden="true"
                            className="h-2.5 w-2.5 text-emerald-700 dark:text-emerald-400"
                            strokeWidth={2.5}
                          />
                        )}
                        {chip}
                      </motion.span>
                    ))}
                </AnimatePresence>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="px-5 pb-6 pt-5 sm:px-6">
        <h3 className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
          Upload the PDFs you already have
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
          CC&amp;Rs, bylaws, rules and amendments, up to 20 MB each. You can
          see each document&apos;s indexing status as it goes.
        </p>
      </div>
    </article>
  );
}
