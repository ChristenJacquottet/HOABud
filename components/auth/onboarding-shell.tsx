import type { ReactNode } from "react";
import { Check, LogOut } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { AuthBrand } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = ["Workspace", "Community", "Documents"] as const;

/** Three-step progress indicator for onboarding. */
export function OnboardingStepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Setup progress">
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums",
                done && "border-primary bg-primary text-primary-foreground",
                active && "border-primary text-primary",
                !done && !active && "text-muted-foreground"
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn("text-sm", active ? "font-medium text-foreground" : "text-muted-foreground")}>
              {label}
              {done ? <span className="sr-only"> (done)</span> : null}
            </span>
            {index < STEPS.length - 1 ? (
              <span aria-hidden="true" className={cn("h-px flex-1", done ? "bg-primary" : "bg-border")} />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

type OnboardingShellProps = {
  email: string;
  step: number;
  children: ReactNode;
};

/** Full-page frame for /welcome: brand + account in the header, centered steps. */
export function OnboardingShell({ email, step, children }: OnboardingShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/40 text-foreground">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
        <AuthBrand />
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden truncate text-sm text-muted-foreground sm:inline">{email}</span>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm">
              <LogOut aria-hidden="true" />
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <main className="flex flex-1 justify-center px-4 py-10 sm:py-16">
        <div className="flex w-full max-w-lg flex-col gap-8">
          <OnboardingStepper current={step} />
          {children}
        </div>
      </main>
    </div>
  );
}
