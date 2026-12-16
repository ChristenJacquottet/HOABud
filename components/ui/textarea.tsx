import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-lg border-[3px] border-input bg-card px-3.5 py-2.5 text-base font-medium text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-[3px] focus-visible:outline-offset-[2px] focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:bg-[var(--bb-yellow)]/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
