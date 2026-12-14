import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type FormAlertProps = {
  variant?: "error" | "success" | "info";
  children: ReactNode;
  className?: string;
};

const ICONS = { error: CircleAlert, success: CircleCheck, info: Info };

/** Inline status message for auth and onboarding forms. */
export function FormAlert({ variant = "error", children, className }: FormAlertProps) {
  const Icon = ICONS[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
        variant === "error" && "border-destructive/30 bg-destructive/5 text-destructive",
        variant === "success" && "border-primary/30 bg-primary/5 text-foreground",
        variant === "info" && "bg-muted/60 text-muted-foreground",
        className
      )}
    >
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", variant === "success" && "text-primary")}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
