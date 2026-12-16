"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { Bud } from "@/components/bud";
import { cn } from "@/lib/utils";

type LogoProps = {
  href?: string;
  /** Height of Bud in px (wordmark scales proportionally). */
  height?: number;
  /** Wraps the lockup in the Bold Buddy tilted sticker frame (used in landing nav). */
  framed?: boolean;
  className?: string;
};

function Letters({ word }: { word: string }) {
  return (
    <>
      {[...word].map((char, index) => (
        <i key={`${char}-${index}`}>{char}</i>
      ))}
    </>
  );
}

export function Logo({ href = "/", height = 42, framed = false, className }: LogoProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={href}
      className={cn(
        "budlogo rounded-lg",
        framed &&
          "border-[3px] border-border bg-[var(--bb-paper-fixed)] px-2.5 py-1.5 shadow-[3px_3px_0_var(--bb-shadow-color)] -rotate-[1.5deg] motion-reduce:rotate-0",
        className
      )}
      style={{ "--logo-h": `${height}px` } as CSSProperties}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <Bud mood={hovered ? "found" : "logo"} hoverMood={false} />
      <span className="budlogo-wm" aria-hidden="true">
        <span className="wm-hoa">
          <Letters word="HOA" />
        </span>
        <span className="wm-bud">
          <Letters word="Bud" />
        </span>
      </span>
      <span className="sr-only">HOA Bud</span>
    </Link>
  );
}
