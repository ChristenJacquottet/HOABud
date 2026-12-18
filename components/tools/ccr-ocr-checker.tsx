"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileSearch,
  FileText,
  Lock,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Upload
} from "lucide-react";
import { Bud, type BudMood } from "@/components/bud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { trackEvent } from "@/lib/analytics/posthog";
import {
  MAX_AUDIT_PAGES,
  SEARCHABLE_PAGE_MIN_CHARS,
  buildOcrAuditAnalyticsPayload,
  countPageChars,
  summarizeOcrAudit,
  type AuditedPage,
  type AuditedPageInput,
  type OcrAuditSummary,
  type PageTextStatus
} from "@/lib/tools/ocr-audit";
import { cn } from "@/lib/utils";

type PdfJsModule = typeof import("pdfjs-dist");
type PdfLoadingTask = ReturnType<PdfJsModule["getDocument"]>;

let pdfJsPromise: Promise<PdfJsModule> | null = null;

async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    pdfJsPromise = import("pdfjs-dist").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return mod;
    });
  }
  return pdfJsPromise;
}

type AuditPhase =
  | { status: "idle" }
  | {
      status: "running";
      sourceLabel: string;
      inspectedSoFar: number;
      totalTargetPages: number;
      totalPagesInDocument: number;
    }
  | {
      status: "done";
      sourceLabel: string;
      isSample: boolean;
      summary: OcrAuditSummary;
    }
  | {
      status: "error";
      message: string;
    };

type HeatmapFilter = "all" | PageTextStatus;

const STATUS_META: Record<
  PageTextStatus,
  {
    label: string;
    shortLabel: string;
    tileClass: string;
    swatchClass: string;
    detailHint: string;
  }
> = {
  searchable: {
    label: "Searchable text",
    shortLabel: "Searchable",
    tileClass: "bg-[var(--bb-green)] text-[#152232]",
    swatchClass: "bg-[var(--bb-green)]",
    detailHint: `Ctrl+F works reliably (${SEARCHABLE_PAGE_MIN_CHARS}+ characters extracted).`
  },
  weak: {
    label: "Partial / broken text",
    shortLabel: "Partial text",
    tileClass: "bg-[var(--bb-yellow)] text-[#152232]",
    swatchClass: "bg-[var(--bb-yellow)]",
    detailHint: "Only 1–79 characters found (often a page number or broken scan). Ctrl+F misses rules."
  },
  scanned: {
    label: "Pure image scan",
    shortLabel: "Pure scan",
    tileClass: "bg-[#152232] text-[#FAF8F4]",
    swatchClass: "bg-[#152232]",
    detailHint: "0 extractable characters — Ctrl+F finds nothing until OCR runs."
  }
};

function describePdfError(err: unknown): string {
  const name = typeof err === "object" && err !== null && "name" in err ? String(err.name) : "";
  const message =
    typeof err === "object" && err !== null && "message" in err ? String(err.message) : "";

  if (name === "PasswordException" || /password/i.test(message)) {
    return "This PDF is password-protected. Unlock or print a decrypted copy first, then drop it here.";
  }
  if (name === "InvalidPDFException" || /invalid pdf/i.test(message)) {
    return "That file does not appear to be a valid PDF. Try another governing document PDF.";
  }
  return "Could not read this PDF in your browser. Please verify the file is intact and try again.";
}

export function CcrOcrChecker() {
  const [phase, setPhase] = useState<AuditPhase>({ status: "idle" });
  const [isDragging, setIsDragging] = useState(false);
  const [filter, setFilter] = useState<HeatmapFilter>("all");
  const [selectedPageNumber, setSelectedPageNumber] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const runIdRef = useRef(0);
  const activeTaskRef = useRef<PdfLoadingTask | null>(null);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      void activeTaskRef.current?.destroy().catch(() => undefined);
    };
  }, []);

  const auditPdfBytes = useCallback(
    async ({
      bytes,
      sourceLabel,
      isSample
    }: {
      bytes: Uint8Array;
      sourceLabel: string;
      isSample: boolean;
    }) => {
      const runId = ++runIdRef.current;
      if (activeTaskRef.current) {
        void activeTaskRef.current.destroy().catch(() => undefined);
        activeTaskRef.current = null;
      }

      setFilter("all");
      setSelectedPageNumber(null);
      setPhase({
        status: "running",
        sourceLabel,
        inspectedSoFar: 0,
        totalTargetPages: 0,
        totalPagesInDocument: 0
      });

      let loadingTask: PdfLoadingTask | null = null;
      let pdfDoc: Awaited<PdfLoadingTask["promise"]> | null = null;

      try {
        const pdfjs = await loadPdfJs();
        if (runIdRef.current !== runId) return;

        // Pass a cloned buffer because pdf.js may transfer/detach the underlying ArrayBuffer.
        loadingTask = pdfjs.getDocument({
          data: bytes.slice(),
          wasmUrl: "/pdfjs-wasm/",
          disableAutoFetch: true,
          disableStream: false
        });
        activeTaskRef.current = loadingTask;

        pdfDoc = await loadingTask.promise;
        if (runIdRef.current !== runId) return;

        const totalPagesInDocument = pdfDoc.numPages;
        const totalTargetPages = Math.min(totalPagesInDocument, MAX_AUDIT_PAGES);

        setPhase({
          status: "running",
          sourceLabel,
          inspectedSoFar: 0,
          totalTargetPages,
          totalPagesInDocument
        });

        const pageResults: AuditedPageInput[] = [];

        for (let pageNumber = 1; pageNumber <= totalTargetPages; pageNumber += 1) {
          if (runIdRef.current !== runId) return;

          const page = await pdfDoc.getPage(pageNumber);
          try {
            const content = await page.getTextContent();
            const charCount = countPageChars(content.items as Array<{ str?: unknown }>);
            pageResults.push({ pageNumber, charCount });
          } finally {
            page.cleanup?.();
          }

          if (runIdRef.current !== runId) return;
          setPhase({
            status: "running",
            sourceLabel,
            inspectedSoFar: pageNumber,
            totalTargetPages,
            totalPagesInDocument
          });
        }

        if (runIdRef.current !== runId) return;

        const summary = summarizeOcrAudit(pageResults, totalPagesInDocument);
        setPhase({
          status: "done",
          sourceLabel,
          isSample,
          summary
        });

        const firstUnsearchable = summary.pages.find((p) => p.status !== "searchable");
        setSelectedPageNumber(firstUnsearchable?.pageNumber ?? summary.pages[0]?.pageNumber ?? null);

        // Emit counts/percentages only — never filenames or PDF text.
        trackEvent("tool_ocr_audit_completed", buildOcrAuditAnalyticsPayload(summary));
      } catch (err) {
        if (runIdRef.current !== runId) return;
        setPhase({
          status: "error",
          message: describePdfError(err)
        });
      } finally {
        if (activeTaskRef.current === loadingTask) {
          activeTaskRef.current = null;
        }
        await pdfDoc?.cleanup?.().catch(() => undefined);
        await loadingTask?.destroy().catch(() => undefined);
      }
    },
    []
  );

  const handleFile = useCallback(
    async (file: File | null | undefined) => {
      if (!file) return;
      const looksLikePdf =
        file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      if (!looksLikePdf) {
        setPhase({
          status: "error",
          message: "Please choose a PDF file (.pdf). Word docs and images aren't audited here."
        });
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        await auditPdfBytes({
          bytes: new Uint8Array(buffer),
          sourceLabel: file.name,
          isSample: false
        });
      } catch {
        setPhase({
          status: "error",
          message: "Could not read that file from your device. Please try again."
        });
      }
    },
    [auditPdfBytes]
  );

  const handleSampleClick = useCallback(async () => {
    const runId = ++runIdRef.current;
    if (activeTaskRef.current) {
      void activeTaskRef.current.destroy().catch(() => undefined);
      activeTaskRef.current = null;
    }

    setFilter("all");
    setSelectedPageNumber(null);
    setPhase({
      status: "running",
      sourceLabel: "Magnolia-Creek-CCRs-1998.pdf (Sample)",
      inspectedSoFar: 0,
      totalTargetPages: 0,
      totalPagesInDocument: 0
    });

    try {
      const response = await fetch("/api/demo/pdf/ccrs");
      if (!response.ok) {
        throw new Error(`Sample request failed (${response.status})`);
      }
      const buffer = await response.arrayBuffer();
      if (runIdRef.current !== runId) return;

      await auditPdfBytes({
        bytes: new Uint8Array(buffer),
        sourceLabel: "Magnolia-Creek-CCRs-1998.pdf (Sample)",
        isSample: true
      });
    } catch {
      if (runIdRef.current !== runId) return;
      setPhase({
        status: "error",
        message: "Could not load the Magnolia Creek sample PDF right now. Drop any local PDF above to test."
      });
    }
  }, [auditPdfBytes]);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);
      const dropped = event.dataTransfer.files?.[0];
      void handleFile(dropped);
    },
    [handleFile]
  );

  const handleReset = useCallback(() => {
    runIdRef.current += 1;
    if (activeTaskRef.current) {
      void activeTaskRef.current.destroy().catch(() => undefined);
      activeTaskRef.current = null;
    }
    setFilter("all");
    setSelectedPageNumber(null);
    setPhase({ status: "idle" });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const budMood: BudMood = useMemo(() => {
    if (phase.status === "running") return "thinking";
    if (phase.status === "error") return "oops";
    if (phase.status === "done") {
      return phase.summary.unsearchablePages > 0 ? "peek" : "found";
    }
    return "idle";
  }, [phase]);

  const filteredPages = useMemo<AuditedPage[]>(() => {
    if (phase.status !== "done") return [];
    if (filter === "all") return phase.summary.pages;
    return phase.summary.pages.filter((page) => page.status === filter);
  }, [phase, filter]);

  const selectedPage = useMemo<AuditedPage | null>(() => {
    if (phase.status !== "done") return null;
    if (selectedPageNumber !== null) {
      const exact = phase.summary.pages.find((page) => page.pageNumber === selectedPageNumber);
      if (exact) return exact;
    }
    return filteredPages[0] ?? phase.summary.pages[0] ?? null;
  }, [phase, selectedPageNumber, filteredPages]);

  const runningProgress =
    phase.status === "running" && phase.totalTargetPages > 0
      ? Math.round((phase.inspectedSoFar / phase.totalTargetPages) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Dropzone & Sample Trigger Card */}
      <section
        aria-label="Upload an HOA PDF to check searchability"
        className="rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow-lg sm:p-7"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label="Select a local HOA PDF file"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            void handleFile(chosen);
          }}
        />

        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={cn(
            "rounded-lg border-[3px] border-dashed border-border p-6 transition-colors sm:p-8",
            isDragging
              ? "bg-[var(--bb-blue)]/25"
              : phase.status === "running"
                ? "bg-secondary/80"
                : "bg-background"
          )}
        >
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center">
            <div className="w-20 shrink-0 rounded-lg border-[3px] border-border bg-[var(--bb-paper-fixed)] px-3 pt-3 pb-2 bb-shadow-sm sm:w-24">
              <Bud mood={budMood} className="w-full" />
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-[6px] border-2 border-border bg-[var(--bb-green)] px-3 py-1 text-xs font-extrabold tracking-[0.04em] uppercase text-[#152232]">
                <Lock className="size-3.5" aria-hidden="true" />
                Runs 100% in your browser — your PDF never leaves your device
              </div>

              <h2 className="text-[clamp(1.4rem,2.4vw,1.95rem)] leading-[1.08] font-black tracking-[-0.025em]">
                {phase.status === "running"
                  ? "Checking every page for searchable text…"
                  : "Drop your CC&Rs, bylaws, or rules PDF here"}
              </h2>

              <p className="max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                {phase.status === "running"
                  ? `Inspecting page text layer locally (${phase.sourceLabel}). Nothing is uploaded to any server.`
                  : `We inspect up to ${MAX_AUDIT_PAGES} pages locally using pdf.js to show exactly which pages work with Ctrl+F and which are hidden image scans.`}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={phase.status === "running"}
                >
                  <Upload aria-hidden="true" />
                  {phase.status === "done" ? "Check another PDF" : "Choose a local PDF"}
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => void handleSampleClick()}
                  disabled={phase.status === "running"}
                >
                  <Sparkles aria-hidden="true" />
                  Try with Magnolia Creek sample CC&amp;Rs
                </Button>

                {phase.status === "done" || phase.status === "error" ? (
                  <Button type="button" variant="outline" size="sm" onClick={handleReset}>
                    <RotateCcw aria-hidden="true" />
                    Reset
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          {phase.status === "running" ? (
            <div className="mt-6 space-y-2 border-t-[3px] border-border pt-5" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold">
                <span className="inline-flex items-center gap-2">
                  <ScanSearch className="size-4" aria-hidden="true" />
                  {phase.totalTargetPages > 0
                    ? `Inspecting page ${phase.inspectedSoFar} of ${phase.totalTargetPages}${
                        phase.totalPagesInDocument > MAX_AUDIT_PAGES
                          ? ` (${phase.totalPagesInDocument} total in PDF — capped at ${MAX_AUDIT_PAGES})`
                          : ""
                      }`
                    : "Opening PDF in browser worker…"}
                </span>
                <span className="tabular-nums">{runningProgress}%</span>
              </div>
              <Progress value={runningProgress} aria-label="PDF page audit progress" />
            </div>
          ) : null}

          {phase.status === "error" ? (
            <div
              role="alert"
              className="mt-6 rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] p-4 text-sm font-bold text-[#152232] bb-shadow-sm sm:text-base"
            >
              {phase.message}
            </div>
          ) : null}
        </div>
      </section>

      {/* Audit Results */}
      {phase.status === "done" ? (
        <section
          aria-label="PDF searchability audit results"
          aria-live="polite"
          className="space-y-6"
        >
          {/* Cap notice if document > 300 pages */}
          {phase.summary.wasCapped ? (
            <div className="rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] px-4 py-3 text-sm font-extrabold text-[#152232] bb-shadow-sm">
              This document has {phase.summary.totalPagesInDocument.toLocaleString("en-US")} pages. To keep your
              browser responsive, this instant check audited the first {phase.summary.inspectedPages} pages.
            </div>
          ) : null}

          {/* Verdict + 3 Core Summary Metric Cards */}
          <div className="rounded-lg border-[3px] border-border bg-secondary p-5 bb-shadow-lg sm:p-7">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-border pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    <FileText aria-hidden="true" />
                    {phase.sourceLabel}
                  </Badge>
                  <Badge variant={phase.summary.unsearchablePages > 0 ? "secondary" : "default"}>
                    {phase.summary.unsearchablePages > 0
                      ? `${phase.summary.unsearchablePercent}% unsearchable`
                      : "100% searchable"}
                  </Badge>
                </div>
                <h3 className="text-[clamp(1.45rem,2.5vw,2.1rem)] leading-tight font-black tracking-[-0.03em]">
                  {phase.summary.unsearchablePages === 0
                    ? `Great news — all ${phase.summary.inspectedPages} pages have searchable text.`
                    : `${phase.summary.unsearchablePages} of ${phase.summary.inspectedPages} ${
                        phase.summary.inspectedPages === 1 ? "page fails" : "pages fail"
                      } Ctrl+F search.`}
                </h3>
                <p className="max-w-[65ch] text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                  {phase.summary.unsearchablePages === 0
                    ? "Every inspected page has an embedded text layer. You can still upload this PDF to HOA Bud to ask plain-English questions across rules and amendments with highlighted citations."
                    : `When residents or managers press Ctrl+F, ${phase.summary.unsearchablePercent}% of this PDF is invisible to search (~${phase.summary.estimatedLookupHoursSaved} hrs/yr of manual page-flipping saved with OCR).`}
                </p>
              </div>

              <div className="rounded-lg border-[3px] border-border bg-card px-4 py-3 text-right text-card-foreground bb-shadow-sm">
                <span className="block text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                  Searchability score
                </span>
                <span className="text-4xl leading-none font-black tracking-[-0.04em] tabular-nums">
                  {phase.summary.searchabilityScore}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow">
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                  Total pages audited
                </p>
                <p className="mt-2 text-4xl leading-none font-black tracking-[-0.04em] tabular-nums">
                  {phase.summary.inspectedPages.toLocaleString("en-US")}
                </p>
                <p className="mt-2 text-sm font-medium text-muted-foreground">
                  {phase.summary.wasCapped
                    ? `Out of ${phase.summary.totalPagesInDocument.toLocaleString("en-US")} total PDF pages`
                    : `Est. ${phase.summary.estimatedLookupHoursSaved} hrs/yr saved once indexed`}
                </p>
              </div>

              <div className="rounded-lg border-[3px] border-[#152232] bg-[var(--bb-green)] p-5 text-[#152232] bb-shadow">
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase">
                  Searchable pages
                </p>
                <p className="mt-2 text-4xl leading-none font-black tracking-[-0.04em] tabular-nums">
                  {phase.summary.searchablePages.toLocaleString("en-US")}
                </p>
                <p className="mt-2 text-sm font-bold">
                  {SEARCHABLE_PAGE_MIN_CHARS}+ characters · Ctrl+F finds clauses
                </p>
              </div>

              <div
                className={cn(
                  "rounded-lg border-[3px] border-[#152232] p-5 bb-shadow",
                  phase.summary.unsearchablePages > 0
                    ? "bg-[#152232] text-[#FAF8F4]"
                    : "bg-card text-card-foreground"
                )}
              >
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase opacity-85">
                  Unsearchable scanned pages
                </p>
                <p className="mt-2 text-4xl leading-none font-black tracking-[-0.04em] tabular-nums">
                  {phase.summary.unsearchablePages.toLocaleString("en-US")}
                </p>
                <p className="mt-2 text-sm font-bold opacity-90">
                  {phase.summary.unsearchablePages === 0
                    ? "0 blind spots — Ctrl+F sees every page"
                    : `${phase.summary.scannedPages} pure image scans · ${phase.summary.weakPages} partial/broken`}
                </p>
              </div>
            </div>
          </div>

          {/* Visual Page-by-Page Heatmap Grid */}
          <div className="rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow-lg sm:p-7">
            <div className="flex flex-col gap-4 border-b-[3px] border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="text-xl font-black tracking-[-0.025em]">
                  Page-by-page searchability heatmap
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Click any page tile to inspect its extracted character count.
                </p>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1.5">
                  <i className="size-4 rounded-[4px] border-2 border-[#152232] bg-[var(--bb-green)]" />
                  Searchable ({SEARCHABLE_PAGE_MIN_CHARS}+ chars)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="size-4 rounded-[4px] border-2 border-[#152232] bg-[var(--bb-yellow)]" />
                  Partial / broken (1–79)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="size-4 rounded-[4px] border-2 border-[#152232] bg-[#152232]" />
                  Pure image scan (0)
                </span>
              </div>
            </div>

            {/* Filter tabs */}
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter pages by status">
              {(
                [
                  { id: "all", label: `All pages (${phase.summary.inspectedPages})` },
                  { id: "searchable", label: `Searchable (${phase.summary.searchablePages})` },
                  { id: "weak", label: `Partial (${phase.summary.weakPages})` },
                  { id: "scanned", label: `Pure scan (${phase.summary.scannedPages})` }
                ] as const
              ).map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(item.id)}
                    className={cn(
                      "cursor-pointer rounded-[6px] border-2 border-border px-3 py-1.5 text-xs font-extrabold transition-colors",
                      active ? "bg-[var(--bb-blue)] text-[#152232]" : "bg-background text-foreground hover:bg-secondary"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Heatmap tiles */}
            {filteredPages.length === 0 ? (
              <p className="mt-5 rounded-lg border-2 border-border bg-secondary px-4 py-3 text-sm font-bold">
                No pages match this filter.
              </p>
            ) : (
              <ul
                className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(42px,1fr))] gap-1.5"
                aria-label="Audited PDF pages"
              >
                {filteredPages.map((page) => {
                  const meta = STATUS_META[page.status];
                  const isSelected = selectedPage?.pageNumber === page.pageNumber;
                  return (
                    <li key={page.pageNumber}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`Page ${page.pageNumber}: ${meta.label}, ${page.charCount} characters`}
                        title={`Page ${page.pageNumber} · ${meta.label} (${page.charCount} chars)`}
                        onClick={() => setSelectedPageNumber(page.pageNumber)}
                        onFocus={() => setSelectedPageNumber(page.pageNumber)}
                        className={cn(
                          "flex min-h-[38px] w-full cursor-pointer items-center justify-center rounded-[6px] border-2 border-[#152232] text-xs font-black tabular-nums transition-transform hover:-translate-y-0.5",
                          meta.tileClass,
                          isSelected && "ring-3 ring-[var(--bb-blue)] ring-offset-2 ring-offset-card"
                        )}
                      >
                        {page.pageNumber}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Selected page inspection readout */}
            {selectedPage ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border bg-secondary px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-[6px] border-2 border-[#152232] px-2.5 py-0.5 text-xs font-extrabold",
                      STATUS_META[selectedPage.status].tileClass
                    )}
                  >
                    Page {selectedPage.pageNumber} · {STATUS_META[selectedPage.status].shortLabel}
                  </span>
                  <span className="font-bold">{STATUS_META[selectedPage.status].detailHint}</span>
                </div>
                <span className="font-mono text-xs font-extrabold tabular-nums text-muted-foreground">
                  {selectedPage.charCount.toLocaleString("en-US")} non-whitespace chars
                </span>
              </div>
            ) : null}
          </div>

          {/* Conversion CTA Banner */}
          <div className="rounded-lg border-[3px] border-[#152232] bg-[var(--bb-blue)] p-6 text-[#152232] bb-shadow-lg sm:p-8">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-[58ch] space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-[6px] border-2 border-[#152232] bg-[var(--bb-yellow)] px-2.5 py-0.5 text-xs font-extrabold uppercase">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  14-day free trial · No credit card
                </div>
                <h3 className="text-[clamp(1.5rem,2.8vw,2.25rem)] leading-[1.05] font-black tracking-[-0.03em]">
                  {phase.summary.unsearchablePages > 0
                    ? `Want every scanned page searchable in plain English?`
                    : `Ready to ask Magnolia-grade questions on your own PDFs?`}
                </h3>
                <p className="text-base font-bold opacity-95">
                  {phase.summary.unsearchablePages > 0
                    ? "HOA Bud runs automatic OCR on every scanned page, indexes amendments alongside older CC&Rs, and highlights the exact rule on the PDF page."
                    : "Upload your CC&Rs, bylaws, and 2024 amendments to HOA Bud. Ask any rule question and jump directly to the cited paragraph."}
                </p>
              </div>

              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/signup">
                    <FileSearch aria-hidden="true" />
                    {phase.summary.unsearchablePages > 0
                      ? `Let Bud OCR all ${phase.summary.unsearchablePages} scanned ${
                          phase.summary.unsearchablePages === 1 ? "page" : "pages"
                        } — 14 days free`
                      : `Search all ${phase.summary.inspectedPages} pages with Bud — 14 days free`}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/demo">
                    Try live demo
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
