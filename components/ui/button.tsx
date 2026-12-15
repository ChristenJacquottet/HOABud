import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border-[3px] border-border bg-clip-padding text-sm font-extrabold whitespace-nowrap outline-none select-none cursor-pointer bb-press focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground bb-shadow",
        outline:
          "bg-card text-card-foreground bb-shadow",
        secondary:
          "bg-[var(--bb-blue)] text-[#152232] bb-shadow",
        ghost:
          "border-transparent shadow-none translate-x-0 translate-y-0 hover:translate-x-0 hover:translate-y-0 hover:shadow-none hover:bg-card hover:border-border active:translate-x-0 active:translate-y-0",
        destructive:
          "bg-destructive text-destructive-foreground bb-shadow",
        link: "border-transparent shadow-none translate-x-0 translate-y-0 hover:translate-x-0 hover:translate-y-0 hover:shadow-none active:translate-x-0 active:translate-y-0 underline decoration-2 underline-offset-4",
      },
      size: {
        default:
          "min-h-11 gap-2 px-4 text-[15px]",
        xs: "min-h-7 gap-1 rounded-[6px] border-2 px-2.5 text-xs bb-shadow-sm bb-press-sm [&_svg:not([class*='size-'])]:size-3.5",
        sm: "min-h-10 gap-1.5 rounded-[8px] px-3.5 text-sm bb-shadow-sm bb-press-sm [&_svg:not([class*='size-'])]:size-4",
        lg: "min-h-13 gap-2 px-6 text-base",
        icon: "size-10 bb-shadow-sm bb-press-sm",
        "icon-xs":
          "size-7 rounded-[6px] border-2 shadow-none [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm":
          "size-9 rounded-[8px] border-2 bb-shadow-sm bb-press-sm",
        "icon-lg": "size-11 bb-shadow-sm bb-press-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
