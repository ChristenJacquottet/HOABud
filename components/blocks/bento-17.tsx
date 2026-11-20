"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useInView } from "motion/react";
import { FileText, ScanText, Search } from "lucide-react";

/**
 * A search lens jumping between matching clauses on a scanned CC&Rs page.
 * Demo content is illustrative (fictional "Magnolia Creek HOA").
 */
const SIZE = 240;
const doc = { x: 52, y: 40, w: 136, h: 168, r: 8 };
type Line = { y: number; w: number; term?: string; section?: string };
const lines: Line[] = [
  { y: 74, w: 92 },
  { y: 88, w: 104 },
  { y: 102, w: 60, term: "trailer", section: "§ 7.3" },
  { y: 116, w: 100 },
  { y: 130, w: 86 },
  { y: 144, w: 70, term: "driveway", section: "§ 7.3" },
  { y: 158, w: 96 },
  { y: 172, w: 104 },
  { y: 186, w: 64, term: "48 hours", section: "§ 7.4" },
];
const hits = lines.filter((l) => l.term);
const documents = [
  "CC&Rs.pdf",
  "Bylaws.pdf",
  "Rules & Regulations.pdf",
  "2023 Parking Amendment.pdf",
];
const ease = [0.22, 1, 0.36, 1] as const;
const STEP_MS = 2000;
/** Width of the highlighted term inside the page, in SVG units. */
const termWidth = (term: string) => term.length * 4.1 + 8;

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

export default function Bento17() {
  const reduce = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.3 });
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);
  useEffect(() => {
    if (!inView || reduce || pinned !== null) return;
    const id = window.setInterval(() => setStep((s) => s + 1), STEP_MS);
    return () => window.clearInterval(id);
  }, [inView, reduce, pinned]);
  // Reduced motion: the lens rests on the first match.
  const hitIndex = pinned ?? (reduce ? 0 : step % hits.length);
  const target = hits[hitIndex];
  const termX = doc.x + 14;
  const lens = { x: termX + termWidth(target.term ?? "") / 2, y: target.y };
  return (
    <article className="group relative flex h-full min-h-[380px] w-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <div
        ref={stageRef}
        className="@container relative min-h-[240px] flex-1 overflow-hidden border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div
            style={{ width: SIZE, height: SIZE }}
            className="relative shrink-0 scale-[0.9] @sm:scale-100 @2xl:scale-[1.08]"
          >
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="absolute inset-0 h-full w-full overflow-visible"
              role="img"
              aria-label={`Scanned CC&Rs page with three matches highlighted; showing "${target.term}" in ${target.section}`}
            >
              <rect
                x={doc.x}
                y={doc.y}
                width={doc.w}
                height={doc.h}
                rx={doc.r}
                strokeWidth={1.25}
                className="fill-white stroke-neutral-300 dark:fill-neutral-950 dark:stroke-neutral-700"
              />
              <text
                x={doc.x + 14}
                y={doc.y + 18}
                fontSize={8}
                className="fill-neutral-900 font-medium dark:fill-white"
              >
                CC&amp;Rs.pdf
              </text>
              <text
                x={doc.x + doc.w - 14}
                y={doc.y + 18}
                fontSize={7}
                textAnchor="end"
                className="fill-neutral-500 tabular-nums dark:fill-neutral-400"
              >
                p. 14
              </text>
              {lines.map((line) => {
                const hit = line.term ? hits.indexOf(line) : -1;
                const lit = hit === hitIndex;
                if (!line.term) {
                  return (
                    <rect
                      key={line.y}
                      x={termX}
                      y={line.y - 1.5}
                      width={line.w}
                      height={3}
                      rx={1.5}
                      className="fill-neutral-200 dark:fill-neutral-800"
                    />
                  );
                }
                const tw = termWidth(line.term);
                return (
                  <g
                    key={line.y}
                    onPointerEnter={() => setPinned(hit)}
                    onPointerLeave={() => setPinned(null)}
                  >
                    <motion.rect
                      x={termX - 2}
                      y={line.y - 6}
                      width={tw}
                      height={12}
                      rx={3}
                      initial={false}
                      animate={{ opacity: lit ? 1 : 0.55 }}
                      transition={{ duration: 0.3 }}
                      className="fill-neutral-200 dark:fill-neutral-700"
                    />
                    <text
                      x={termX + 2}
                      y={line.y + 2.5}
                      fontSize={7}
                      className={
                        lit
                          ? "fill-neutral-900 font-medium dark:fill-white"
                          : "fill-neutral-600 dark:fill-neutral-300"
                      }
                    >
                      {line.term}
                    </text>
                    <rect
                      x={termX + tw + 4}
                      y={line.y - 1.5}
                      width={Math.max(line.w - tw, 24)}
                      height={3}
                      rx={1.5}
                      className="fill-neutral-200 dark:fill-neutral-800"
                    />
                    <rect
                      x={termX - 4}
                      y={line.y - 7}
                      width={line.w + 12}
                      height={14}
                      fill="transparent"
                    />
                  </g>
                );
              })}

              <motion.g
                className="pointer-events-none"
                initial={false}
                animate={{ x: lens.x, y: lens.y }}
                transition={reduce ? { duration: 0 } : { duration: 0.6, ease }}
              >
                <line
                  x1={18}
                  y1={18}
                  x2={34}
                  y2={34}
                  stroke="currentColor"
                  strokeWidth={7}
                  strokeLinecap="round"
                  className="text-neutral-900 dark:text-white"
                />
                <circle
                  r={24}
                  className="fill-white/40 stroke-neutral-900 dark:fill-neutral-950/40 dark:stroke-white"
                  strokeWidth={4}
                />
              </motion.g>
            </svg>

            <span className="absolute left-0 top-[6%] inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
              <Search
                aria-hidden="true"
                className="h-3 w-3 text-neutral-500 dark:text-neutral-400"
              />
              <span className="tabular-nums">{hits.length} matches</span>
            </span>
            <span className="absolute right-0 top-[6%] inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
              <ScanText
                aria-hidden="true"
                className="h-3 w-3 text-neutral-500 dark:text-neutral-400"
              />
              Scanned · OCR
            </span>

            <motion.span
              key={target.term}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease }}
              className="absolute -bottom-1 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-neutral-900 px-3 py-1.5 text-[11px] font-medium text-white dark:bg-white dark:text-neutral-900"
            >
              <Search aria-hidden="true" className="h-3 w-3" />
              {target.term}
              <span className="tabular-nums text-neutral-300 dark:text-neutral-600">
                {target.section} · p. 14
              </span>
            </motion.span>
          </div>
        </div>
        <div className="absolute left-6 top-1/2 hidden w-[156px] -translate-y-1/2 @2xl:block">
          <p className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
            Magnolia Creek HOA
          </p>
          <div className="mt-3 space-y-3">
            {documents.map((name) => (
              <div
                key={name}
                className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300"
              >
                <FileText
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-neutral-500 dark:text-neutral-400"
                />
                <span className="truncate">{name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute right-6 top-1/2 hidden w-[148px] -translate-y-1/2 @2xl:block">
          <p className="mb-2 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
            Matches on p. 14
          </p>
          {hits.map((hit, index) => (
            <button
              key={hit.y}
              type="button"
              aria-pressed={pinned === index}
              onPointerEnter={() => setPinned(index)}
              onPointerLeave={() => setPinned(null)}
              onFocus={() => setPinned(index)}
              onBlur={() => setPinned(null)}
              onClick={() => {
                setStep(index);
                setPinned(index);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md p-2 text-left text-[11px] transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:hover:bg-neutral-800"
            >
              <span className="text-[10px] tabular-nums text-neutral-500 dark:text-neutral-400">
                {hit.section}
              </span>
              <span className="font-medium text-neutral-700 dark:text-neutral-300">
                {hit.term}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 pb-6 pt-5 sm:px-6">
        <h3 className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
          Searches every page, even scanned ones
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
          Pages without a text layer are read with OCR, so clauses in old
          scanned documents, which Ctrl+F can&apos;t search, still turn up.
        </p>
      </div>
    </article>
  );
}
