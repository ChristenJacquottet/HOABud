import type { ReactNode } from "react";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";
import { cn } from "@/lib/utils";

export const LEGAL_LAST_UPDATED = "December 16, 2026";
export const LEGAL_CONTACT_EMAIL = "hello@hoabud.com";

/** Shared shell for /terms and /privacy: Bold Buddy nav, yellow summary, numbered sections. */
export function LegalPage({
  title,
  summary,
  children
}: {
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <PublicHeader compact />
      <main className="mx-auto w-full max-w-[760px] px-5 pt-12 pb-24 sm:px-6 sm:pt-14">
        <p className="text-[13px] font-extrabold tracking-[0.06em] uppercase">Legal</p>
        <h1 className="mt-2.5 text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-black tracking-[-0.045em]">
          {title}
        </h1>
        <p className="mt-4 text-[15px] text-muted-foreground">Last updated: {LEGAL_LAST_UPDATED}</p>
        <p className="mt-6 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-5 py-4 text-lg leading-relaxed font-medium text-[#152232] shadow-[5px_5px_0_var(--bb-shadow-color)] sm:text-[19px]">
          {summary}
        </p>
        <div className="legal-prose mt-10">{children}</div>
      </main>
      <PublicFooter />
    </div>
  );
}

/** Numbered section with an anchor id. Strips leading "N. " because CSS renders the badge number. */
export function LegalSection({
  id,
  title,
  isKey = false,
  children
}: {
  id: string;
  title: string;
  isKey?: boolean;
  children: ReactNode;
}) {
  const cleanTitle = title.replace(/^\d+\.\s*/, "");
  return (
    <section id={id} className={cn("scroll-mt-24", isKey && "legal-key")}>
      <h2>{cleanTitle}</h2>
      {children}
    </section>
  );
}

export function ContactLink() {
  return (
    <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-extrabold">
      {LEGAL_CONTACT_EMAIL}
    </a>
  );
}
