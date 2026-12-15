import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-[6px] border-2 border-border px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-[var(--bb-green)] text-[#152232]",
        secondary: "bg-[var(--bb-yellow)] text-[#152232]",
        info: "bg-[var(--bb-blue)] text-[#152232]",
        destructive: "bg-destructive text-destructive-foreground",
        outline: "bg-card text-card-foreground",
        ghost: "border-transparent bg-muted text-foreground",
        link: "border-transparent text-foreground underline underline-offset-4",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
