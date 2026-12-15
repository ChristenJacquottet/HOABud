"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type BudMood =
  | "logo"
  | "idle"
  | "wink"
  | "wave"
  | "thinking"
  | "found"
  | "notfound"
  | "shy"
  | "peek"
  | "sleep"
  | "oops";

const HOUSE_PATH = "M122 12 L234 104 V232 H72 L10 282 V104 Z";
const GAZE_MOODS = new Set<BudMood>(["idle", "wink", "wave", "peek"]);
const BLINK_MOODS = new Set<BudMood>(["idle", "logo", "peek", "notfound"]);

// Shared pointer-gaze & blink coordinator so many <Bud /> instances cost one listener.
const gazeTargets = new Set<SVGSVGElement>();
let gazeInit = false;
let pointerX = 0;
let pointerY = 0;
let rafId = 0;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function updateGaze() {
  rafId = 0;
  if (prefersReducedMotion()) return;
  gazeTargets.forEach((svg) => {
    const mood = svg.dataset.mood as BudMood | undefined;
    if (!mood || !GAZE_MOODS.has(mood)) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || rect.bottom < 0 || rect.top > window.innerHeight) return;
    const dx = pointerX - (rect.left + rect.width / 2);
    const dy = pointerY - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, dist / 260);
    // Snap to a coarse grid so eye movement reads as stop-motion pose changes.
    svg.style.setProperty("--gx", String(Math.round(((dx / dist) * reach * 12) / 4) * 4));
    svg.style.setProperty("--gy", String(Math.round(((dy / dist) * reach * 9) / 3) * 3));
  });
}

function ensureGlobalBudListeners() {
  if (gazeInit || typeof window === "undefined") return;
  gazeInit = true;

  window.addEventListener(
    "pointermove",
    (event) => {
      if (prefersReducedMotion()) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!rafId && gazeTargets.size > 0) {
        rafId = window.requestAnimationFrame(updateGaze);
      }
    },
    { passive: true }
  );

  const scheduleBlink = () => {
    if (!prefersReducedMotion()) {
      gazeTargets.forEach((svg) => {
        const mood = svg.dataset.mood as BudMood | undefined;
        if (mood && BLINK_MOODS.has(mood) && Math.random() < 0.7) {
          svg.classList.add("is-blink");
          window.setTimeout(() => svg.classList.remove("is-blink"), 130);
        }
      });
    }
    window.setTimeout(scheduleBlink, 2400 + Math.random() * 3200);
  };
  window.setTimeout(scheduleBlink, 1800);
}

export type BudProps = {
  mood?: BudMood;
  /** Draws the hard ink outline and offset shadow around Bud's silhouette. */
  sticker?: boolean;
  /** Mood to show on pointer hover (defaults to "wink" when resting in idle/logo). */
  hoverMood?: BudMood | false;
  /** Trigger stop-motion hop on pointer press (default true). */
  boopOnPress?: boolean;
  className?: string;
};

export function Bud({
  mood = "idle",
  sticker = false,
  hoverMood,
  boopOnPress = true,
  className
}: BudProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const effectiveMood: BudMood = (() => {
    if (!hovered || hoverMood === false) return mood;
    if (hoverMood) return hoverMood;
    if (mood === "idle" || mood === "logo") return "wink";
    return mood;
  })();

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    ensureGlobalBudListeners();
    gazeTargets.add(el);
    return () => {
      gazeTargets.delete(el);
    };
  }, []);

  const triggerBoop = () => {
    if (!boopOnPress || prefersReducedMotion()) return;
    const el = svgRef.current;
    if (!el) return;
    el.classList.remove("is-boop");
    void el.getBoundingClientRect();
    el.classList.add("is-boop");
    window.setTimeout(() => el.classList.remove("is-boop"), 560);
  };

  return (
    <svg
      ref={svgRef}
      className={cn("bud", sticker && "bud--sticker", className)}
      viewBox="0 0 244 292"
      data-mood={effectiveMood}
      data-base={mood}
      aria-hidden="true"
      focusable="false"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={triggerBoop}
    >
      <path className="bud-drop" d={HOUSE_PATH} transform="translate(10 10)" />
      <g className="bud-body">
        <path className="bud-edge" d={HOUSE_PATH} />
        <path className="bud-house" d={HOUSE_PATH} />
        <g className="bud-face">
          <g className="bud-face-in">
            <g className="bud-eye bud-eye-l">
              <circle className="e-open" cx="78" cy="146" r="12" />
              <path className="e-up" d="M61 150 q17 -22 34 0" />
              <path className="e-down" d="M61 142 q17 18 34 0" />
            </g>
            <g className="bud-eye bud-eye-r">
              <circle className="e-open" cx="169" cy="146" r="12" />
              <path className="e-up" d="M152 150 q17 -22 34 0" />
              <path className="e-down" d="M152 142 q17 18 34 0" />
            </g>
            <path className="m-smile" d="M104 170 h38 a19 19 0 0 1 -38 0z" />
            <path className="m-grin" d="M95 167 h56 a28 28 0 0 1 -56 0z" />
            <circle className="m-o" cx="123" cy="184" r="11" />
            <path className="m-flat" d="M106 184 h34" />
          </g>
        </g>
      </g>
      <g className="bud-extras">
        <text className="x-q" x="206" y="44">
          ?
        </text>
        <g className="x-zzz">
          <text x="196" y="58" style={{ fontSize: "38px" }}>
            z
          </text>
          <text x="220" y="28" style={{ fontSize: "48px" }}>
            z
          </text>
          <text x="248" y="-8" style={{ fontSize: "58px" }}>
            z
          </text>
        </g>
        <g className="x-spark">
          <rect x="-22" y="34" width="22" height="22" />
          <rect x="216" y="4" width="26" height="26" />
          <rect x="246" y="92" width="18" height="18" />
        </g>
        <g className="x-dots">
          <circle cx="92" cy="-14" r="9" />
          <circle cx="122" cy="-14" r="9" />
          <circle cx="152" cy="-14" r="9" />
        </g>
      </g>
    </svg>
  );
}
