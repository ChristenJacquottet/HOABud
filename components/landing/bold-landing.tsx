"use client";

import { useState } from "react";
import Link from "next/link";
import { Bud, type BudMood } from "@/components/bud";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { PLANS, formatUsd } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

type SampleKey = "trailer" | "fence" | "pets" | "pool";

const SAMPLE_QA: Record<
  SampleKey,
  {
    buttonLabel: string;
    lead: string;
    answer: string;
    rulePrefix?: string;
    ruleHighlight?: string;
    ruleSuffix?: string;
    page: string;
    found: boolean;
  }
> = {
  trailer: {
    buttonLabel: "Boat trailer in the driveway?",
    lead: "Yes, for up to 48 hours.",
    answer: "Longer than that needs the Board's written approval first.",
    rulePrefix: "7.3 ",
    ruleHighlight:
      "No boat, boat trailer, camper or utility trailer shall be parked upon any driveway for a period exceeding forty-eight (48) consecutive hours",
    ruleSuffix: " without the prior written approval of the Board.",
    page: "Declaration, page 14",
    found: true
  },
  fence: {
    buttonLabel: "How tall can a fence be?",
    lead: "Six feet, back yard only.",
    answer: "And the Architectural Review Committee has to approve it in writing before it goes up.",
    rulePrefix: "4.2 ",
    ruleHighlight: "Fences shall not exceed six (6) feet in height and shall be located in rear yards only.",
    ruleSuffix: "",
    page: "Rules, page 6",
    found: true
  },
  pets: {
    buttonLabel: "How many pets?",
    lead: "Three.",
    answer: "Dogs need a leash on common property, except inside the fenced dog park.",
    rulePrefix: "6.1 ",
    ruleHighlight: "No more than three (3) household pets may be kept on any Lot.",
    ruleSuffix: "",
    page: "Rules, page 9",
    found: true
  },
  pool: {
    buttonLabel: "What are the pool hours?",
    lead: "Not in your documents.",
    answer:
      "I checked all 3 documents, 84 pages, and found nothing about pool hours. If there's a pool policy, hand it over and ask again.",
    page: "No page found",
    found: false
  }
};

const MARQUEE_QUESTIONS = [
  "Can I paint my front door?",
  "How many dogs is too many?",
  "Who fixes the fence?",
  "Is a shed allowed?",
  "What's the late fee?",
  "Can I rent my place out?",
  "Where does it say that?"
];

const LANDING_PLANS = [
  {
    plan: PLANS.board,
    badge: null as string | null,
    items: ["1 community", "5 people", "25 documents", "250 questions a month"],
    highlight: false
  },
  {
    plan: PLANS.portfolio,
    badge: "For managers",
    items: ["15 communities", "5 people", "250 documents", "2,000 questions a month"],
    highlight: true
  },
  {
    plan: PLANS.firm,
    badge: null as string | null,
    items: ["50 communities", "15 people", "800 documents", "6,000 questions a month"],
    highlight: false
  }
];

const FAQ_ITEMS = [
  {
    q: "Do you make things up?",
    a: "No. I answer from your documents and show the page. If they don't cover it, I say so."
  },
  {
    q: "Is this legal advice?",
    a: "No. I show what the documents say. What that means in a dispute is for the association's attorney."
  },
  {
    q: "What can I upload?",
    a: "PDFs up to 20 MB each: CC&Rs, bylaws, rules, amendments. Scans and fax copies are fine."
  },
  {
    q: "Who can see our documents?",
    a: "Only the people you invite to your workspace. Your documents aren't used to train AI."
  },
  {
    q: "We manage many communities. Does that work?",
    a: "Yes. Each community keeps its own documents and chats, and you switch between them from the sidebar."
  },
  {
    q: "Do I need a credit card?",
    a: "Not for the 14-day trial. It covers 5 communities, 50 PDFs and 150 questions."
  }
];

export function PublicHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b-[4px] border-border bg-background">
      <div className="mx-auto flex min-h-[68px] max-w-[1240px] items-center gap-4 px-4 sm:min-h-[76px] sm:gap-7 sm:px-7">
        <div className="mr-auto">
          <Logo href="/" height={40} framed />
        </div>
        {!compact ? (
          <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
            <a
              href="#ask"
              className="text-sm font-extrabold tracking-[0.05em] uppercase underline-offset-4 hover:underline hover:decoration-[3px]"
            >
              Ask Bud
            </a>
            <a
              href="#communities"
              className="text-sm font-extrabold tracking-[0.05em] uppercase underline-offset-4 hover:underline hover:decoration-[3px]"
            >
              Your communities
            </a>
            <a
              href="#plans"
              className="text-sm font-extrabold tracking-[0.05em] uppercase underline-offset-4 hover:underline hover:decoration-[3px]"
            >
              Plans
            </a>
            <a
              href="#faq"
              className="text-sm font-extrabold tracking-[0.05em] uppercase underline-offset-4 hover:underline hover:decoration-[3px]"
            >
              Questions
            </a>
          </nav>
        ) : null}
        {!compact ? (
          <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
            <Link href="/demo">Try live demo</Link>
          </Button>
        ) : null}
        <Link
          href="/login"
          className="text-sm font-extrabold tracking-[0.05em] uppercase underline-offset-4 hover:underline hover:decoration-[3px]"
        >
          Sign in
        </Link>
        <Button asChild size="sm">
          <Link href="/signup">Start free</Link>
        </Button>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t-[4px] border-border bg-[#152232] py-8 text-[15px] text-[#FAF8F4]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-7 gap-y-3 px-4 sm:px-7">
        <Logo href="/" height={36} className="mr-2" />
        <p className="mr-auto text-[#FAF8F4]/90">HOA Bud shows what your documents say. It isn&apos;t legal advice.</p>
        <Link href="/demo" className="font-bold underline-offset-4 hover:underline">
          Demo
        </Link>
        <Link href="/tools" className="font-bold underline-offset-4 hover:underline">
          Tools
        </Link>
        <Link href="/blog" className="font-bold underline-offset-4 hover:underline">
          Blog
        </Link>
        <Link href="/for" className="font-bold underline-offset-4 hover:underline">
          For PMS
        </Link>
        <Link href="/compare" className="font-bold underline-offset-4 hover:underline">
          Compare
        </Link>
        <Link href="/terms" className="font-bold underline-offset-4 hover:underline">
          Terms
        </Link>
        <Link href="/privacy" className="font-bold underline-offset-4 hover:underline">
          Privacy
        </Link>
        <Link href="/data-deletion" className="font-bold underline-offset-4 hover:underline">
          Data Deletion
        </Link>
        <Link href="/login" className="font-bold underline-offset-4 hover:underline">
          Sign in
        </Link>
      </div>
    </footer>
  );
}

export function BoldLanding() {
  const [selected, setSelected] = useState<SampleKey>("trailer");
  const [view, setView] = useState<"answer" | "rule">("answer");
  const [budMood, setBudMood] = useState<BudMood>("logo");
  const [heroMood, setHeroMood] = useState<BudMood>("idle");

  const current = SAMPLE_QA[selected];
  const showingRule = view === "rule" && current.found;

  const pickQuestion = (key: SampleKey) => {
    setSelected(key);
    setView("answer");
    const mood: BudMood = SAMPLE_QA[key].found ? "found" : "notfound";
    setBudMood(mood);
    setHeroMood(mood);
    window.setTimeout(() => {
      setBudMood("logo");
      setHeroMood("idle");
    }, 1600);
  };

  return (
    <div className="min-h-svh overflow-x-clip bg-background text-foreground">
      <PublicHeader />

      <main>
        {/* Hero */}
        <section className="py-10 sm:py-14 lg:py-16">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-10 px-4 sm:px-7 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:gap-12">
            <div>
              <div className="relative mb-6 inline-block -rotate-3 rounded-lg border-[3px] border-border bg-[var(--bb-green)] px-4 py-2 text-lg font-black text-[#152232] bb-shadow-sm motion-reduce:rotate-0">
                Hi, I&apos;m Bud!
                <span
                  aria-hidden="true"
                  className="absolute -bottom-3 left-5 size-4 rotate-45 border-r-[3px] border-b-[3px] border-border bg-[var(--bb-green)]"
                />
              </div>
              <h1 className="text-[clamp(2.65rem,5vw,4.5rem)] leading-[0.92] font-black tracking-[-0.045em]">
                Your HOA&apos;s little buddy.
                <br />
                <span className="mt-3 inline-block -rotate-[1.2deg] rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-3.5 pt-1 pb-2 text-[#152232] bb-shadow motion-reduce:rotate-0">
                  Ask me anything.
                </span>
              </h1>
              <p className="mt-7 max-w-[40ch] text-lg leading-relaxed sm:text-xl">
                I&apos;ve read every page of your community&apos;s documents, crooked 1987 scans included. Ask a
                question and I&apos;ll point at the page it&apos;s on.
              </p>
              <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link href="/signup">Start 14 days free</Link>
                </Button>
                <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
                  <Link href="/demo">Try live demo</Link>
                </Button>
              </div>
              <p className="mt-4 text-[15px] text-muted-foreground">
                No card. Works with the PDFs you already have.
              </p>
            </div>

            {/* Hero collage */}
            <div
              className="relative mx-auto min-h-[370px] w-full max-w-[520px] sm:min-h-[450px]"
              role="img"
              aria-label="Bud the mascot answers 'Can I park my boat trailer in the driveway?' with 'Yes. Up to 48 hours.', from the Declaration, page 14."
            >
              <div className="absolute inset-x-0 top-5 bottom-8 left-5 rotate-2 rounded-lg border-[3px] border-border bg-[var(--bb-blue)] bb-shadow-lg sm:left-10 motion-reduce:rotate-0" />
              <div className="absolute top-[70px] left-0 w-[56%] -rotate-4 rounded-lg border-[3px] border-border bg-[var(--bb-paper-fixed)] px-5 pt-6 pb-4 bb-shadow-lg transition-transform duration-100 ease-linear hover:rotate-3 sm:px-7 motion-reduce:rotate-0 motion-reduce:transition-none">
                <Bud mood={heroMood} className="w-full" />
              </div>
              <div className="absolute top-0 right-0 max-w-[205px] rotate-3 rounded-lg border-[3px] border-border bg-card px-4 py-3 text-base leading-snug font-extrabold text-card-foreground bb-shadow sm:max-w-[250px] sm:text-lg motion-reduce:rotate-0">
                Can I park my boat trailer in the driveway?
              </div>
              <div className="absolute right-1 bottom-24 -rotate-2 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-5 pt-3 pb-3.5 text-[#152232] bb-shadow-lg motion-reduce:rotate-0">
                <b className="block text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[0.95] font-black tracking-[-0.04em]">
                  Yes.
                </b>
                <span className="text-base font-extrabold">Up to 48 hours.</span>
              </div>
              <div className="font-doc absolute right-6 bottom-0 rotate-[1.5deg] rounded-lg border-[3px] border-border bg-card px-3.5 py-2 text-[15px] font-bold text-card-foreground bb-shadow motion-reduce:rotate-0">
                Declaration, p. 14
              </div>
            </div>
          </div>
        </section>

        {/* Green Marquee */}
        <div
          className="bb-marquee overflow-hidden border-y-[4px] border-border bg-[var(--bb-green)] text-[#152232]"
          aria-hidden="true"
        >
          <div className="bb-marquee-track">
            {[...MARQUEE_QUESTIONS, ...MARQUEE_QUESTIONS].map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="flex shrink-0 items-center py-3.5 text-[17px] font-black whitespace-nowrap sm:py-4 sm:text-xl"
              >
                {item}
                <i className="mx-6 inline-block size-3 rotate-45 bg-[#152232]" />
              </span>
            ))}
          </div>
        </div>

        {/* Interactive sample Q&A */}
        <section id="ask" className="scroll-mt-24 py-16 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-10 grid grid-cols-1 items-end gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
              <h2 className="text-[clamp(2.1rem,4.6vw,4rem)] leading-[0.98] font-black tracking-[-0.035em]">
                Go on, ask.
              </h2>
              <p className="text-lg sm:text-[19px]">
                These come from a sample community, Magnolia Creek. Pick one, then flip to the actual rule to check my
                work.
              </p>
            </div>

            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-9">
              <div className="flex flex-col gap-4" role="group" aria-label="Sample questions">
                {(Object.keys(SAMPLE_QA) as SampleKey[]).map((key) => {
                  const active = selected === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickQuestion(key)}
                      className={cn(
                        "flex min-h-[60px] w-full cursor-pointer items-center rounded-lg border-[3px] border-border px-5 py-3 text-left text-lg font-extrabold bb-shadow bb-press",
                        active ? "bg-[var(--bb-blue)] text-[#152232]" : "bg-card text-card-foreground"
                      )}
                    >
                      {SAMPLE_QA[key].buttonLabel}
                    </button>
                  );
                })}
              </div>

              <div
                className="rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow-lg sm:p-7"
                aria-live="polite"
              >
                <div className="mb-4 flex items-center gap-4">
                  <Bud mood={budMood} className="w-14 shrink-0 sm:w-16" />
                  <p className="text-[clamp(1.6rem,3vw,2.5rem)] leading-[1.02] font-black tracking-[-0.03em]">
                    {current.lead}
                  </p>
                </div>

                {showingRule ? (
                  <div className="font-doc min-h-[124px] rounded-lg border-[3px] border-border bg-background p-4 text-[17px] leading-relaxed">
                    {current.rulePrefix}
                    <mark className="bg-[var(--bb-yellow)] px-0.5 text-[#152232]">{current.ruleHighlight}</mark>
                    {current.ruleSuffix}
                  </div>
                ) : (
                  <p className="min-h-[124px] text-lg leading-relaxed sm:text-[19px]">{current.answer}</p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={!showingRule ? "default" : "outline"}
                    aria-pressed={!showingRule}
                    onClick={() => setView("answer")}
                  >
                    Bud&apos;s answer
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={showingRule ? "default" : "outline"}
                    aria-pressed={showingRule}
                    disabled={!current.found}
                    onClick={() => setView("rule")}
                  >
                    The actual rule
                  </Button>
                  <span
                    className={cn(
                      "rounded-[6px] border-[3px] border-border px-3 py-1.5 text-sm font-extrabold tracking-[0.04em] uppercase sm:ml-auto",
                      current.found ? "bg-[var(--bb-yellow)] text-[#152232]" : "bg-background text-foreground"
                    )}
                  >
                    {current.page}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Communities bento */}
        <section
          id="communities"
          className="scroll-mt-24 border-y-[4px] border-border bg-secondary py-16 sm:py-24"
        >
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-10 grid grid-cols-1 items-end gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
              <h2 className="text-[clamp(2.1rem,4.6vw,4rem)] leading-[0.98] font-black tracking-[-0.035em]">
                One buddy. Every community you look after.
              </h2>
              <p className="text-lg sm:text-[19px]">
                On one board or managing thirty? Each community gets its own home page, its own documents and its own
                answers.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-lg border-[3px] border-border bg-[var(--bb-blue)] p-6 text-[#152232] bb-shadow-lg sm:p-7 lg:col-span-7">
                <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                  A home for each community.
                </h3>
                <p className="mt-3 max-w-[42ch] text-base sm:text-[17px]">
                  Magnolia Creek&apos;s rules never leak into Harbor Point&apos;s answers.
                </p>
                <ul className="mt-5 flex max-w-[420px] flex-col gap-2.5">
                  {[
                    { code: "MC", name: "Magnolia Creek HOA", docs: "3 documents", first: true },
                    { code: "HP", name: "Harbor Point Condominiums", docs: "5 documents", first: false },
                    { code: "CR", name: "Cedar Ridge Townhomes", docs: "2 documents", first: false }
                  ].map((item) => (
                    <li
                      key={item.code}
                      className={cn(
                        "grid grid-cols-[40px_1fr_auto] items-center gap-3 rounded-[6px] border-[3px] border-[#152232] px-3 py-2 font-extrabold text-[#152232]",
                        item.first ? "bg-[#FFFDF9] shadow-[4px_4px_0_#152232]" : "bg-[#FAF8F4]"
                      )}
                    >
                      <i className="grid size-10 place-items-center rounded-[6px] border-[3px] border-[#152232] bg-[var(--bb-yellow)] text-sm font-black not-italic">
                        {item.code}
                      </i>
                      <span className="truncate">{item.name}</span>
                      <small className="text-sm font-medium">{item.docs}</small>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] p-6 text-[#152232] bb-shadow-lg sm:p-7 lg:col-span-5 lg:rotate-1 motion-reduce:rotate-0">
                <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                  Reads the ugly scans.
                </h3>
                <p className="mt-3 max-w-[42ch] text-base sm:text-[17px]">
                  If a faxed copy from 1987 is all you&apos;ve got, that&apos;ll do. I read typed pages and scanned
                  PDFs with OCR.
                </p>
                <div
                  aria-hidden="true"
                  className="font-doc mt-6 max-w-[330px] -rotate-3 rounded-[4px] border-[3px] border-[#152232] bg-[#FFFDF9] p-4 text-[15px] leading-relaxed text-[#152232] shadow-[4px_4px_0_#152232] motion-reduce:rotate-0"
                >
                  7.3 <mark className="bg-[var(--bb-blue)] px-0.5 text-[#152232]">No boat, boat trailer, camper</mark>{" "}
                  or utility trailer shall be parked upon any driveway...
                </div>
              </div>

              <div className="rounded-lg border-[3px] border-border bg-[var(--bb-green)] p-6 text-[#152232] bb-shadow-lg sm:p-7 lg:col-span-5 lg:-rotate-1 motion-reduce:rotate-0">
                <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                  Every answer shows the page.
                </h3>
                <p className="mt-3 max-w-[42ch] text-base sm:text-[17px]">
                  Click a citation and the exact PDF page opens beside the chat with the cited rule highlighted so you
                  can check Bud&apos;s work in seconds.
                </p>
              </div>

              <div className="rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow-lg sm:p-7 lg:col-span-7">
                <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                  Built for the whole team.
                </h3>
                <p className="mt-3 max-w-[46ch] text-base sm:text-[17px]">
                  Invite board members and managers with clear Owner, Admin, and Member roles. Everyone searches the
                  same up-to-date library of CC&amp;Rs, bylaws, and amendments.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <span className="rounded-[6px] border-2 border-border bg-[var(--bb-green)] px-3 py-1 text-sm font-extrabold text-[#152232]">
                    Owner · Full control
                  </span>
                  <span className="rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] px-3 py-1 text-sm font-extrabold text-[#152232]">
                    Admin · Communities &amp; docs
                  </span>
                  <span className="rounded-[6px] border-2 border-border bg-[var(--bb-blue)] px-3 py-1 text-sm font-extrabold text-[#152232]">
                    Member · Read &amp; ask
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three things I won't do */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-10 grid grid-cols-1 items-end gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
              <h2 className="text-[clamp(2.1rem,4.6vw,4rem)] leading-[0.98] font-black tracking-[-0.035em]">
                Three things I won&apos;t do.
              </h2>
              <p className="text-lg sm:text-[19px]">A good buddy knows where the job stops.</p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] p-6 text-[#152232] bb-shadow-lg lg:-rotate-1 motion-reduce:rotate-0">
                <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                  Guess.
                </h3>
                <p className="mt-2.5 text-base sm:text-[17px]">
                  If your documents don&apos;t cover it, I say &ldquo;not in your documents&rdquo; and nothing else.
                </p>
              </div>
              <div className="rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow-lg">
                <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                  Play lawyer.
                </h3>
                <p className="mt-2.5 text-base sm:text-[17px]">
                  I show you the words. What they mean in a dispute is for the association&apos;s attorney.
                </p>
              </div>
              <div className="rounded-lg border-[3px] border-border bg-[var(--bb-blue)] p-6 text-[#152232] bb-shadow-lg lg:rotate-1 motion-reduce:rotate-0">
                <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                  Train on your docs.
                </h3>
                <p className="mt-2.5 text-base sm:text-[17px]">
                  Your governing documents stay private to your workspace and are never used to train AI models.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section
          id="plans"
          className="scroll-mt-24 border-y-[4px] border-border bg-secondary py-16 sm:py-24"
        >
          <span id="pricing" className="sr-only" />
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-10 grid grid-cols-1 items-end gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
              <h2 className="text-[clamp(2.1rem,4.6vw,4rem)] leading-[0.98] font-black tracking-[-0.035em]">
                Pick a size.
              </h2>
              <p className="text-lg sm:text-[19px]">
                Every plan starts with 14 days free. Change or cancel whenever.
              </p>
            </div>

            <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-3">
              {LANDING_PLANS.map(({ plan, badge, items, highlight }) => (
                <div
                  key={plan.id}
                  className={cn(
                    "flex flex-col rounded-lg border-[3px] border-border p-7 bb-shadow-lg",
                    highlight
                      ? "bg-[var(--bb-yellow)] pb-10 text-[#152232]"
                      : "bg-card text-card-foreground"
                  )}
                >
                  {badge ? (
                    <span className="mb-2.5 self-start rounded-[6px] border-[3px] border-[#152232] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.06em] uppercase text-[#152232]">
                      {badge}
                    </span>
                  ) : null}
                  <h3 className="text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.02] font-black tracking-[-0.025em]">
                    {plan.name}
                  </h3>
                  <p className="mt-2 text-6xl leading-none font-black tracking-[-0.045em]">
                    {formatUsd(plan.monthlyPrice)}{" "}
                    <small className="text-[17px] font-bold tracking-normal">a month</small>
                  </p>
                  <ul className="my-6 border-t-[3px] border-current pt-4">
                    {items.map((item) => (
                      <li key={item} className="py-1 font-bold">
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant="outline" className="mt-auto w-full">
                    <Link href="/signup">Start free</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 py-16 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-7">
            <div className="mb-10 grid grid-cols-1 items-end gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
              <h2 className="text-[clamp(2.1rem,4.6vw,4rem)] leading-[0.98] font-black tracking-[-0.035em]">
                Fair questions.
              </h2>
              <p className="text-lg sm:text-[19px]">
                The ones boards and managers ask before they hand me a single PDF.
              </p>
            </div>

            <div className="flex max-w-[860px] flex-col gap-3.5">
              {FAQ_ITEMS.map((item, idx) => (
                <details
                  key={item.q}
                  open={idx === 0}
                  className="group rounded-lg border-[3px] border-border bg-card text-card-foreground bb-shadow"
                >
                  <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-lg font-black tracking-[-0.015em] [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] text-xl leading-none font-black text-[#152232] group-open:bg-[var(--bb-blue)]"
                    >
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">–</span>
                    </span>
                  </summary>
                  <p className="max-w-[64ch] px-5 pb-5 text-base leading-relaxed sm:text-[17px]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Band */}
        <section className="border-t-[4px] border-border bg-[var(--bb-blue)] py-14 text-[#152232] sm:py-20">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-7 px-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:px-7 lg:grid-cols-[170px_minmax(0,1fr)_auto] lg:gap-10">
            <div className="w-[110px] -rotate-5 rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-4 pt-4 pb-2.5 shadow-[7px_7px_0_#152232] sm:w-full motion-reduce:rotate-0">
              <Bud mood="idle" className="w-full" />
            </div>
            <h2 className="text-[clamp(2.4rem,6vw,5.25rem)] leading-[0.95] font-black tracking-[-0.04em]">
              Bring your worst scan.
            </h2>
            <Button asChild size="lg" className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto">
              <Link href="/signup">Start 14 days free</Link>
            </Button>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
