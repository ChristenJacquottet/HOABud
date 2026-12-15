"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bud, type BudMood } from "@/components/bud";
import { Logo } from "@/components/logo";

type AuthBudContextValue = {
  setMood: (mood: BudMood) => void;
  flashMood: (mood: BudMood, durationMs?: number) => void;
};

const AuthBudContext = createContext<AuthBudContextValue | null>(null);

export function useAuthBud() {
  return useContext(AuthBudContext);
}

/** HOA Bud wordmark used on auth and onboarding screens. */
export function AuthBrand({ href = "/", height = 42 }: { href?: string; height?: number }) {
  return <Logo href={href} height={height} />;
}

type AuthShellProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Small print under the form, e.g. "Don't have an account? Create one". */
  footer?: ReactNode;
  /** Headline & subline inside Bud's tilted yellow quote card. */
  quote?: [string, string];
  /** Initial mood for Bud in the blue side panel. */
  initialMood?: BudMood;
};

/** Split Bold Buddy authentication layout: form on the left, live Bud panel on the right (top banner on mobile). */
export function AuthShell({
  title,
  description,
  children,
  footer,
  quote = ["“Where does it say that?”", "I'll show you the page."],
  initialMood = "idle"
}: AuthShellProps) {
  const [mood, setMoodState] = useState<BudMood>(initialMood);
  const timerRef = useRef<number | null>(null);

  const setMood = useCallback((next: BudMood) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setMoodState(next);
  }, []);

  const flashMood = useCallback(
    (next: BudMood, durationMs = 1200) => {
      setMood(next);
      timerRef.current = window.setTimeout(() => {
        setMoodState(initialMood);
        timerRef.current = null;
      }, durationMs);
    },
    [initialMood, setMood]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <AuthBudContext.Provider value={{ setMood, flashMood }}>
      <div className="grid min-h-svh w-full grid-cols-1 bg-background text-foreground lg:grid-cols-2">
        {/* Form side */}
        <div className="relative order-2 flex min-w-0 flex-col justify-center px-5 py-6 sm:px-8 sm:py-8 lg:order-1 lg:px-10 lg:py-7 xl:pt-16">
          <div className="mx-auto flex w-full max-w-[440px] flex-col">
            <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6 lg:mb-7">
              <AuthBrand height={46} />
              <Link
                href="/"
                className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border-[3px] border-border bg-card px-3.5 text-sm font-extrabold tracking-[-0.01em] text-foreground outline-none bb-shadow-sm bb-press-sm hover:bg-[var(--bb-yellow)] hover:text-[#152232] focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring xl:absolute xl:top-6 xl:left-6"
              >
                <svg
                  viewBox="0 0 22 20"
                  fill="none"
                  aria-hidden="true"
                  className="size-4.5 shrink-0 transition-transform duration-100 ease-linear group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                >
                  <path
                    d="M19 10H4.5M10 4L3.5 10L10 16"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Back home</span>
              </Link>
            </div>

            <main className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <h1 className="text-balance text-[clamp(1.75rem,2.4vw,2.2rem)] leading-[1.08] font-black tracking-[-0.04em]">
                  {title}
                </h1>
                {description ? <p className="text-[15px] leading-snug text-muted-foreground">{description}</p> : null}
              </div>
              {children}
              {footer ? <div className="pt-1 text-[15px] text-muted-foreground">{footer}</div> : null}
            </main>
          </div>
        </div>

        {/* Blue Bud side panel (compact top banner on mobile) */}
        <aside className="order-1 flex flex-row items-center justify-start gap-4 border-b-[4px] border-border bg-[var(--bb-blue)] px-5 py-4 text-[#152232] lg:order-2 lg:flex-col lg:justify-center lg:gap-7 lg:border-b-0 lg:border-l-[4px] lg:p-12">
          <div className="w-16 shrink-0 lg:w-[min(240px,45%)]">
            <Bud mood={mood} sticker className="w-full [--bud-ink:#152232]" />
          </div>
          <div className="max-w-none rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] px-3.5 py-2.5 text-left text-lg leading-tight font-black tracking-[-0.025em] text-[#152232] shadow-[4px_4px_0_#152232] lg:max-w-[22ch] lg:rotate-[1.5deg] lg:px-5 lg:py-3.5 lg:text-center lg:text-[clamp(1.5rem,2.4vw,2.1rem)] motion-reduce:rotate-0">
            <p>{quote[0]}</p>
            <small className="mt-1 block text-sm font-medium tracking-normal text-[#152232] lg:mt-2.5 lg:text-[17px]">
              {quote[1]}
            </small>
          </div>
        </aside>
      </div>
    </AuthBudContext.Provider>
  );
}
