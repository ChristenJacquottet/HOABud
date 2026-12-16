"use client";

import { useRef, useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuthBud } from "@/components/auth/auth-shell";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Password field with a show/hide toggle that lets Bud cover his eyes (shy) or peek. */
export function PasswordInput({
  className,
  onFocus,
  onBlur,
  ...props
}: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const authBud = useAuthBud();

  return (
    <div ref={wrapRef} className="relative">
      <Input
        ref={inputRef}
        type={visible ? "text" : "password"}
        className={cn("pr-13", className)}
        onFocus={(event) => {
          authBud?.setMood(visible ? "peek" : "shy");
          onFocus?.(event);
        }}
        onBlur={(event) => {
          if (!wrapRef.current?.contains(event.relatedTarget as Node | null)) {
            authBud?.setMood("idle");
          }
          onBlur?.(event);
        }}
        {...props}
      />
      <button
        type="button"
        onClick={() => {
          const next = !visible;
          setVisible(next);
          authBud?.setMood(next ? "peek" : "shy");
          inputRef.current?.focus();
        }}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className={cn(
          "absolute top-1.5 right-1.5 flex h-[calc(100%-12px)] w-10 cursor-pointer items-center justify-center rounded-[4px] text-foreground outline-none hover:bg-muted focus-visible:outline-[3px] focus-visible:outline-ring",
          visible && "bg-[var(--bb-yellow)] text-[#152232] hover:bg-[var(--bb-yellow)]"
        )}
      >
        {visible ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
      </button>
    </div>
  );
}
