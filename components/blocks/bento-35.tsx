"use client";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Check, Copy, FileText, MessageSquareText, RefreshCw, ThumbsUp } from "lucide-react";

/**
 * HOA Bud streaming a cited answer. The demo content is illustrative: a
 * fictional community ("Magnolia Creek HOA") and facts from the sample rules
 * PDF the app is tested with.
 */
type Citation = { id: string; doc: string; page: number };
type Exchange = {
  user: string;
  assistant: string;
  citations: Citation[];
  excerpt: { heading: string; lines: string[]; hit: number };
};
const exchanges: Exchange[] = [
  {
    user: "What's the fine for a repeat parking violation?",
    assistant:
      "A repeat violation within 12 months is $100 [S1]. The first is $50, and fines are capped at $1,000 per violation [S1].",
    citations: [{ id: "S1", doc: "Rules & Regulations", page: 3 }],
    excerpt: {
      heading: "Section 6. Fines",
      lines: [
        "First violation: $50.",
        "Repeat violation within 12 months: $100.",
        "Maximum per violation: $1,000.",
      ],
      hit: 1,
    },
  },
  {
    user: "And can they leave a trailer in the driveway?",
    assistant:
      "Only for 48 consecutive hours [S1]. Longer stays need a written exception from the Board, for up to 7 days [S1].",
    citations: [{ id: "S1", doc: "Rules & Regulations", page: 2 }],
    excerpt: {
      heading: "Section 3. Vehicles",
      lines: [
        "Trailers, boats and RVs may be parked in a driveway",
        "for no more than 48 consecutive hours.",
        "The Board may grant a 7-day written exception.",
      ],
      hit: 1,
    },
  },
  {
    user: "Before we fine them, what notice is required?",
    assistant:
      "Written notice first, then 14 days to cure [S1]. The owner must also be offered a hearing before any fine [S1].",
    citations: [{ id: "S1", doc: "Rules & Regulations", page: 3 }],
    excerpt: {
      heading: "Section 5. Enforcement",
      lines: [
        "No fine may be levied without written notice,",
        "14 days to cure the violation,",
        "and an opportunity for a hearing.",
      ],
      hit: 1,
    },
  },
];
const documents = [
  "CC&Rs.pdf",
  "Bylaws.pdf",
  "Rules & Regulations.pdf",
  "2023 Parking Amendment.pdf",
];
const ease = [0.22, 1, 0.36, 1] as const;
const TOKEN_MS = 42;
const ASK_MS = 700;
const THINK_MS = 1100;
const HOLD_MS = 4200;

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

function delayFor(word: string, index: number) {
  const jitter = ((index * 7919) % 23) - 11;
  if (/[.!?]$/.test(word)) return TOKEN_MS * 5 + jitter;
  if (/[,;:]$/.test(word)) return TOKEN_MS * 2.4 + jitter;
  return TOKEN_MS + jitter;
}
function Stream({
  text,
  count,
  caret,
}: {
  text: string;
  count: number;
  caret?: boolean;
}) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, i) => {
        const marker = /^\[(S\d+)\](.*)$/.exec(word);
        return (
          <span
            key={i}
            className="transition-opacity duration-300 ease-out"
            style={{ opacity: i < count ? 1 : 0 }}
          >
            {marker ? (
              <>
                <span className="rounded border border-neutral-300 bg-white px-1 font-mono text-[10px] text-neutral-700 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200">
                  {marker[1]}
                </span>
                {marker[2]}
              </>
            ) : (
              word
            )}
            {caret && i === count - 1 && (
              <span className="-mr-[2px] ml-0.5 inline-block h-3 w-[2px] translate-y-[2px] rounded-full bg-current" />
            )}
            {i < words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </>
  );
}
export default function Bento35() {
  const reduce = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.3 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [index, setIndex] = useState(0);
  const [liked, setLiked] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const [tokens, setTokens] = useState(0);
  const [phase, setPhase] = useState<
    "asking" | "thinking" | "streaming" | "done"
  >("asking");
  // Reduced motion: show the finished first answer and never run the loop.
  const shownPhase = reduce ? "done" : phase;
  const paused = (hovered || focused) && shownPhase === "done";
  const exchange = exchanges[index % exchanges.length];
  const words = useMemo(() => exchange.assistant.split(" "), [exchange]);
  const schedule = useMemo(
    () =>
      words.reduce<number[]>((acc, w, i) => {
        acc.push((acc[i - 1] ?? 0) + delayFor(w, i));
        return acc;
      }, []),
    [words],
  );
  const elapsed = useRef(0);
  useEffect(() => {
    if (!inView || reduce || paused || phase === "streaming") return;
    let timer = 0;
    if (phase === "asking") {
      timer = window.setTimeout(() => setPhase("thinking"), ASK_MS);
    } else if (phase === "thinking") {
      timer = window.setTimeout(() => setPhase("streaming"), THINK_MS);
    } else {
      timer = window.setTimeout(() => {
        elapsed.current = 0;
        setIndex((i) => i + 1);
        setTokens(0);
        setLiked(false);
        setCopyStatus("idle");
        setPhase("asking");
      }, HOLD_MS);
    }
    return () => window.clearTimeout(timer);
  }, [inView, reduce, paused, phase]);
  useEffect(() => {
    if (!inView || reduce || phase !== "streaming") return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      elapsed.current += now - last;
      last = now;
      let n = 0;
      while (n < schedule.length && schedule[n] <= elapsed.current) n++;
      setTokens(n);
      if (n >= words.length) {
        setPhase("done");
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce, phase, schedule, words.length]);
  const answering = shownPhase === "asking" || shownPhase === "thinking";
  return (
    <article className="group relative flex h-full min-h-[420px] w-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <div
        ref={stageRef}
        className="@container relative min-h-[260px] flex-1 overflow-hidden border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900"
        style={{ containerType: "size" }}
      >
        <div
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setFocused(false);
          }}
          className="absolute inset-x-3 -bottom-3 top-3 flex flex-col rounded-xl border border-neutral-200 bg-white sm:inset-x-4 sm:top-4 dark:border-neutral-800 dark:bg-neutral-950"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 px-3.5 py-2.5 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">
                <MessageSquareText aria-hidden="true" className="h-3 w-3" />
              </span>
              <span className="text-[11px] font-medium text-neutral-900 dark:text-white">
                HOA Bud
              </span>
            </div>
            <span className="truncate rounded-full border border-neutral-200 px-2 py-0.5 text-[10px] text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
              Magnolia Creek HOA
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3 p-3.5 pb-8 @2xl:grid @2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @2xl:gap-5">
            <div className="hidden min-h-0 flex-col justify-center rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900 @2xl:flex [@container(min-height:520px)]:flex [@container(min-height:520px)]:p-4">
              <div className="flex items-center justify-between gap-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                <span className="flex min-w-0 items-center gap-1.5">
                  <FileText aria-hidden="true" className="h-3 w-3 shrink-0" />
                  <span className="truncate">
                    {exchange.citations[0].doc}.pdf
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">
                  p. {exchange.citations[0].page}
                </span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`x-${index}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease }}
                  className="mt-3 rounded-md border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-950"
                >
                  <p className="text-[11px] font-medium text-neutral-900 dark:text-white">
                    {exchange.excerpt.heading}
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {exchange.excerpt.lines.map((line, i) => (
                      <p
                        key={line}
                        className={`rounded px-1.5 py-0.5 text-[10px] leading-relaxed tabular-nums transition-colors duration-500 ${
                          i === exchange.excerpt.hit &&
                          (shownPhase === "streaming" || shownPhase === "done")
                            ? "bg-neutral-200 text-neutral-900 dark:bg-neutral-700 dark:text-white"
                            : "text-neutral-600 dark:text-neutral-400"
                        }`}
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
              <div className="mt-4 hidden space-y-2.5 border-t border-neutral-200 pt-3 text-[11px] dark:border-neutral-800 [@container(min-height:520px)]:block">
                <p className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                  Searched in this community
                </p>
                {documents.map((doc) => (
                  <div
                    key={doc}
                    className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300"
                  >
                    <Check
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 text-neutral-500 dark:text-neutral-400"
                    />
                    <span className="truncate">{doc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col justify-center gap-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={`u-${index}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease }}
                  className="flex justify-end"
                >
                  <p className="max-w-[90%] rounded-lg bg-neutral-900 px-3 py-2 text-[11px] leading-relaxed text-white dark:bg-white dark:text-neutral-900">
                    {exchange.user}
                  </p>
                </motion.div>

                <motion.div
                  key={`a-${index}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease }}
                  className="flex min-h-[132px] items-start gap-2 @sm:min-h-[116px]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">
                    <MessageSquareText
                      aria-hidden="true"
                      className="h-2.5 w-2.5"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    {answering ? (
                      <span className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-neutral-100 px-3 dark:bg-neutral-800">
                        <span className="mr-1 text-[11px] text-neutral-600 dark:text-neutral-300">
                          Reading 4 documents
                        </span>
                        {[0, 1, 2].map((d) => (
                          <motion.span
                            key={d}
                            animate={{ opacity: [0.25, 1, 0.25] }}
                            transition={{
                              duration: 1,
                              repeat: Infinity,
                              delay: d * 0.18,
                            }}
                            className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400"
                          />
                        ))}
                      </span>
                    ) : (
                      <p className="rounded-lg bg-neutral-100 px-3 py-2 text-[11px] leading-relaxed text-neutral-800 dark:bg-neutral-800 dark:text-neutral-100">
                        <Stream
                          text={exchange.assistant}
                          count={reduce ? words.length : tokens}
                          caret={shownPhase === "streaming"}
                        />
                      </p>
                    )}
                    <AnimatePresence>
                      {shownPhase === "done" && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.3, ease }}
                          className="mt-1.5 flex flex-wrap items-center gap-1 text-neutral-500 dark:text-neutral-400"
                        >
                          {exchange.citations.map((citation) => (
                            <span
                              key={citation.id}
                              className="mr-1 inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                            >
                              <span className="font-mono">[{citation.id}]</span>
                              <span className="tabular-nums">
                                {citation.doc}, p. {citation.page}
                              </span>
                            </span>
                          ))}
                          {[
                            { Icon: Copy, label: "Copy answer" },
                            { Icon: ThumbsUp, label: "Good answer" },
                            { Icon: RefreshCw, label: "Replay answer" },
                          ].map(({ Icon, label }) => (
                            <button
                              key={label}
                              type="button"
                              aria-label={label}
                              title={label}
                              aria-pressed={
                                label === "Good answer" ? liked : undefined
                              }
                              onClick={async () => {
                                if (label === "Good answer") {
                                  setLiked((current) => !current);
                                  return;
                                }
                                if (label === "Replay answer") {
                                  elapsed.current = 0;
                                  setTokens(0);
                                  setLiked(false);
                                  setCopyStatus("idle");
                                  setFocused(false);
                                  setPhase("thinking");
                                  return;
                                }
                                try {
                                  await navigator.clipboard.writeText(
                                    exchange.assistant,
                                  );
                                  setCopyStatus("copied");
                                } catch {
                                  setCopyStatus("failed");
                                }
                              }}
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white"
                            >
                              {(label === "Copy answer" &&
                                copyStatus === "copied") ||
                              (label === "Good answer" && liked) ? (
                                <Check className="h-3 w-3 text-neutral-900 dark:text-white" />
                              ) : (
                                <Icon className="h-3 w-3" />
                              )}
                            </button>
                          ))}
                          <span
                            role="status"
                            className="ml-1 text-[10px] tabular-nums"
                          >
                            {copyStatus === "copied"
                              ? "Copied"
                              : copyStatus === "failed"
                                ? "Copy unavailable"
                                : ""}
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pb-6 pt-5 sm:px-6">
        <h3 className="text-lg font-medium text-neutral-900 sm:text-xl dark:text-white">
          Answers in plain English
        </h3>
        <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
          Ask the way a resident would. Every claim in the answer cites the
          document and page it came from, so you can check it before you reply.
        </p>
      </div>
    </article>
  );
}
