import { Bud } from "@/components/bud";

export default function PortalNotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-[#FAF8F4] px-5 py-12 text-center text-[#152232]">
      <div className="flex max-w-md flex-col items-center rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] p-7 shadow-[5px_5px_0_#152232]">
        <div className="mb-5 w-28">
          <Bud mood="notfound" sticker className="w-full [--bud-ink:#152232]" />
        </div>
        <h1 className="text-2xl leading-tight font-black tracking-[-0.03em]">
          This resident portal isn&apos;t available.
        </h1>
        <p className="mt-2 text-sm font-medium text-[#455264]">
          Check the link with your community manager or board — the portal may be turned off or moved.
        </p>
        <a
          href="https://hoabud.com"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg border-[3px] border-[#152232] bg-[#FEF08A] px-4 py-2 text-sm font-black text-[#152232] shadow-[3px_3px_0_#152232] bb-press-sm"
        >
          Visit HOA Bud
        </a>
      </div>
    </main>
  );
}
