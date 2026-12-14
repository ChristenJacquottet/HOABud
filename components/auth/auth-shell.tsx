import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpenCheck, FileText, Quote, ShieldCheck } from "lucide-react";

/** HOA Bud wordmark used on auth and onboarding screens. */
export function AuthBrand({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-md text-sm font-semibold tracking-tight text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Image src="/assets/hoa-bud-logo.png" alt="" width={28} height={28} className="size-7 rounded-md" priority />
      <span>HOA Bud</span>
    </Link>
  );
}

const HIGHLIGHTS = [
  {
    icon: FileText,
    title: "Upload governing documents",
    description: "CC&Rs, bylaws, rules and amendments. Scanned PDFs work too."
  },
  {
    icon: BookOpenCheck,
    title: "Answers cited to the page",
    description: "Every answer comes from your documents, with the page to check it."
  },
  {
    icon: ShieldCheck,
    title: "Private to your workspace",
    description: "Invite your team with roles. Owners and admins manage access."
  }
];

/** Right-hand panel: what HOA Bud does, with a small example answer. */
function AuthAside() {
  return (
    <aside className="relative hidden w-[46%] max-w-2xl shrink-0 flex-col justify-between overflow-hidden border-l bg-muted/50 px-10 py-10 lg:flex xl:px-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-primary/10 blur-3xl"
      />
      <p className="relative text-xs font-medium tracking-wide text-muted-foreground uppercase">
        For community association managers
      </p>

      <div className="relative flex flex-col gap-8">
        <figure className="rounded-xl border bg-card p-5 text-card-foreground shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Quote className="size-3.5" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-3">
              <p className="text-sm font-medium">Can owners rent their homes on a short-term basis?</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                No. Leases must be for an initial term of at least 12 months, and the entire unit must be leased.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground">
                  <FileText className="size-3" aria-hidden="true" />
                  Declaration of CC&amp;Rs · p. 14
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground">
                  <FileText className="size-3" aria-hidden="true" />
                  Second Amendment · p. 2
                </span>
              </div>
            </div>
          </div>
          <figcaption className="sr-only">Example answer with page citations</figcaption>
        </figure>

        <ul className="flex flex-col gap-5">
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-muted-foreground">14-day free trial: 5 communities, 50 PDFs, 150 questions. No card.</p>
    </aside>
  );
}

type AuthShellProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Small print under the form, e.g. "Don't have an account? Sign up". */
  footer?: ReactNode;
};

/** Split authentication layout: form on the left, product panel on large screens. */
export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-svh w-full bg-background text-foreground">
      <div className="flex min-w-0 flex-1 flex-col px-6 py-6 sm:px-10">
        <header className="flex h-8 items-center">
          <AuthBrand />
        </header>

        <main className="flex flex-1 flex-col justify-center">
          <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-10">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
              {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
            </div>
            {children}
            {footer ? <div className="text-sm text-muted-foreground">{footer}</div> : null}
          </div>
        </main>

        <footer className="flex h-8 items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>&copy; {new Date().getFullYear()} HOA Bud</span>
          <Link href="/" className="hover:text-foreground">
            Back to site
          </Link>
        </footer>
      </div>
      <AuthAside />
    </div>
  );
}
