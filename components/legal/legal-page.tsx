import type { ReactNode } from "react";
import Footer1 from "@/components/blocks/footer-1";
import Navigation1 from "@/components/blocks/navigation-1";

export const LEGAL_LAST_UPDATED = "December 14, 2026";
export const LEGAL_CONTACT_EMAIL = "hello@hoabud.com";

/** Shared shell for /terms and /privacy: landing nav and footer around a prose column. */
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
    <div
      className="min-h-screen bg-white font-sans text-neutral-900 antialiased dark:bg-neutral-950 dark:text-white"
      style={{ "--rb-section-min-h": "0px" } as React.CSSProperties}
    >
      <Navigation1 />
      <main className="mx-auto w-full max-w-[720px] px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
          Legal
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">Last updated: {LEGAL_LAST_UPDATED}</p>
        <p className="mt-6 text-lg leading-relaxed text-neutral-600 dark:text-neutral-300">{summary}</p>
        <div className="legal-prose mt-10 border-t border-neutral-200 pt-2 dark:border-neutral-800">{children}</div>
      </main>
      <Footer1 />
    </div>
  );
}

/** Numbered section with an anchor id. */
export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function ContactLink() {
  return (
    <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-medium">
      {LEGAL_CONTACT_EMAIL}
    </a>
  );
}
