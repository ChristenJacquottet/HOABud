"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type"> & {
  pendingLabel: ReactNode;
  /** Overrides the parent form's status (e.g. when using useActionState's pending). */
  pending?: boolean;
};

/** Submit button that disables itself and shows a spinner while its form is pending. */
export function SubmitButton({ children, pendingLabel, pending, disabled, ...props }: SubmitButtonProps) {
  const status = useFormStatus();
  const isPending = pending ?? status.pending;

  return (
    <Button type="submit" size="lg" disabled={disabled || isPending} aria-busy={isPending} {...props}>
      {isPending ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
