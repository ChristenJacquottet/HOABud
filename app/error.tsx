"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import Link from "next/link";
import { Bud } from "@/components/bud";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="grid min-h-svh place-items-center bg-[var(--bb-yellow)] px-5 py-12 text-center text-[#152232]">
      <div className="flex max-w-xl flex-col items-center">
        <div className="mb-8 w-[min(220px,50vw)]">
          <Bud mood="oops" sticker className="w-full [--bud-ink:#152232]" />
        </div>
        <h1 className="text-balance text-[clamp(2.25rem,6vw,4.25rem)] leading-[0.98] font-black tracking-[-0.04em]">
          Something broke on our side.
        </h1>
        <p className="mt-3.5 text-lg font-medium">
          It&apos;s been reported. Your documents and chats are fine.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            size="lg"
            onClick={() => reset()}
            className="border-[#152232] bg-[#FFFDF9] text-[#152232] shadow-[4px_4px_0_#152232]"
          >
            Try again
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-[#152232] bg-[var(--bb-yellow)] text-[#152232] shadow-[4px_4px_0_#152232]"
          >
            <Link href="/dashboard">Go home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
