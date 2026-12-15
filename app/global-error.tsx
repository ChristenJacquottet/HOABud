"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { Archivo } from "next/font/google";
import "./globals.css";
import { Bud } from "@/components/bud";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
  variable: "--font-archivo",
  display: "swap"
});

export default function GlobalError({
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
    <html lang="en" className={archivo.variable}>
      <body className="m-0 font-sans">
        <main className="grid min-h-svh place-items-center bg-[#FEF08A] px-5 py-12 text-center text-[#152232]">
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
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex min-h-13 cursor-pointer items-center justify-center rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-6 text-base font-extrabold text-[#152232] shadow-[4px_4px_0_#152232] bb-press"
              >
                Try again
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
