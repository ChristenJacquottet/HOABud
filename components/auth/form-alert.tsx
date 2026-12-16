import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type FormAlertProps = {
  variant?: "error" | "success" | "info";
  children: ReactNode;
  className?: string;
};

const ICONS = { error: CircleAlert, success: CircleCheck, info: Info };

/** Inline Bold Buddy status message: solid ink on error (no red), green on success, yellow on info. */
export function FormAlert({ variant = "error", children, className }: FormAlertProps) {
  const Icon = ICONS[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border-[3px] border-border px-3.5 py-3 text-sm font-bold",
        variant === "error" && "bg-destructive text-destructive-foreground",
        variant === "success" && "bg-[var(--bb-green)] text-[#152232]",
        variant === "info" && "bg-[var(--bb-yellow)] text-[#152232]",
        className
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
