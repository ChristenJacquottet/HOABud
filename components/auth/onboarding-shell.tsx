import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { AccountMenu } from "@/components/app/account-menu";
import { AuthBrand } from "@/components/auth/auth-shell";
import { cn } from "@/lib/utils";

const STEPS = ["Workspace", "Community", "Documents"] as const;

/** Bold Buddy three-step block progress indicator for onboarding. */
export function OnboardingStepper({ current }: { current: number }) {
  return (
    <ol className="flex gap-2.5" aria-label="Setup progress">
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex flex-1 flex-col items-start gap-1.5 rounded-lg border-[3px] border-border px-2.5 py-2 text-[13.5px] font-extrabold sm:flex-row sm:items-center sm:gap-2.5 sm:text-[15px]",
              active && "bg-[var(--bb-yellow)] text-[#152232] bb-shadow",
              done && "bg-[var(--bb-green)] text-[#152232]",
              !active && !done && "bg-background text-foreground"
            )}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-[4px] border-2 border-border bg-[var(--bb-paper-fixed)] text-sm font-black text-[#152232] tabular-nums">
              {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
            </span>
            <span>
              {label}
              {done ? <span className="sr-only"> (done)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

type OnboardingShellProps = {
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  step: number;
  children: ReactNode;
};

/** Full-page Bold Buddy frame for /welcome: brand + account in the header, centered steps. */
export function OnboardingShell({ email, displayName, avatarUrl, step, children }: OnboardingShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-secondary text-foreground">
      <header className="flex min-h-[64px] shrink-0 items-center justify-between gap-4 border-b-[4px] border-border bg-background px-4 sm:min-h-[72px] sm:px-6">
        <AuthBrand height={40} />
        <AccountMenu
          variant="header"
          email={email}
          displayName={displayName ?? null}
          avatarUrl={avatarUrl ?? null}
        />
      </header>

      <main className="flex flex-1 justify-center px-4 py-9 pb-16 sm:px-5">
        <div className="flex w-full max-w-[600px] flex-col gap-6">
          <OnboardingStepper current={step} />
          {children}
        </div>
      </main>
    </div>
  );
}
