"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  RotateCw,
  Sparkles,
  X
} from "lucide-react";
import { Bud } from "@/components/bud";
import { Button } from "@/components/ui/button";
import { findHighlightBoxes, type HighlightRect, type TextBox } from "@/lib/documents/highlight";
import { cn } from "@/lib/utils";

type PdfJsModule = typeof import("pdfjs-dist");
type PdfDocProxy = Awaited<ReturnType<PdfJsModule["getDocument"]>["promise"]>;
type TesseractWorker = Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>>;

const MAX_PDF_DOCS = 4;
const MAX_RENDERED_PAGES = 12;
const MAX_HIGHLIGHT_RESULTS = 40;
const MAX_PAGE_LAYOUTS = 40;
const MAX_CHUNK_TEXTS = 60;

type CachedRenderedPage = {
  canvas: HTMLCanvasElement;
  cssWidth: number;
  cssHeight: number;
  dpr: number;
};

function lruTouch<K, V>(map: Map<K, V>, key: K): V | undefined {
  if (!map.has(key)) return undefined;
  const value = map.get(key) as V;
  map.delete(key);
  map.set(key, value);
  return value;
}

function lruSet<K, V>(
  map: Map<K, V>,
  key: K,
  value: V,
  maxSize: number,
  onEvict?: (evicted: V, evictedKey: K) => void
): void {
  if (map.has(key)) {
    map.delete(key);
  }
  while (map.size >= maxSize) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestValue = map.get(oldestKey) as V;
    map.delete(oldestKey);
    onEvict?.(oldestValue, oldestKey);
  }
  map.set(key, value);
}

// Cache loaded PDF documents in memory (up to 4) so jumping across a 117-page PDF is instant.
const pdfDocCache = new Map<string, Promise<PdfDocProxy>>();
// Synchronous lookup of resolved PDF proxies so remounting PdfViewer has zero "Opening PDF…" flash.
const pdfDocSyncCache = new Map<string, PdfDocProxy>();
// In-memory LRU bitmap cache of rendered pages so hide/reopen and page switching skip pdfPage.render().
const renderedPageCache = new Map<string, CachedRenderedPage>();
// In-memory LRU cache of computed highlight rectangles per citation so reopening skips fetch/OCR.
const highlightResultCache = new Map<string, HighlightRect[]>();
// In-memory LRU cache of page text/OCR layouts so re-opening a page during a session costs zero network/OCR.
const pageLayoutCache = new Map<string, { source: "text_layer" | "ocr"; lines: TextBox[] }>();
// In-memory LRU cache of fetched chunk text so different quotes on a cached page highlight synchronously.
const chunkTextCache = new Map<string, string | null>();
// Remember last measured viewport width per layout mode so remounts immediately hit renderedPageCache.
const lastContainerWidthByMode: Record<"desktop" | "mobile", number> = {
  desktop: 560,
  mobile: 360
};

let pdfJsPromise: Promise<PdfJsModule> | null = null;
let ocrWorkerPromise: Promise<TesseractWorker> | null = null;

function evictDocumentCaches(documentId: string) {
  const prefix = `${documentId}:`;
  const prev = pdfDocCache.get(documentId);
  pdfDocCache.delete(documentId);
  pdfDocSyncCache.delete(documentId);
  prev?.then((doc) => doc.cleanup()).catch(() => {});

  for (const [key, entry] of renderedPageCache) {
    if (key.startsWith(prefix)) {
      entry.canvas.width = 0;
      entry.canvas.height = 0;
      renderedPageCache.delete(key);
    }
  }
  for (const key of highlightResultCache.keys()) {
    if (key.startsWith(prefix)) highlightResultCache.delete(key);
  }
  for (const key of pageLayoutCache.keys()) {
    if (key.startsWith(prefix)) pageLayoutCache.delete(key);
  }
  for (const key of chunkTextCache.keys()) {
    if (key.startsWith(prefix)) chunkTextCache.delete(key);
  }
}

async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    pdfJsPromise = import("pdfjs-dist").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return mod;
    });
  }
  return pdfJsPromise;
}

function getCachedPdfDoc(cacheKey: string, url: string): Promise<PdfDocProxy> {
  const existing = lruTouch(pdfDocCache, cacheKey);
  if (existing) {
    lruTouch(pdfDocSyncCache, cacheKey);
    return existing;
  }

  const promise = loadPdfJs().then((pdfjs) => {
    const task = pdfjs.getDocument({
      url,
      wasmUrl: "/pdfjs-wasm/",
      disableAutoFetch: true,
      disableStream: false
    });
    return task.promise;
  });

  lruSet(pdfDocCache, cacheKey, promise, MAX_PDF_DOCS, (evictedPromise, evictedId) => {
    pdfDocSyncCache.delete(evictedId);
    evictedPromise.then((doc) => doc.cleanup()).catch(() => {});
  });

  promise
    .then((doc) => {
      if (pdfDocCache.get(cacheKey) === promise) {
        lruSet(pdfDocSyncCache, cacheKey, doc, MAX_PDF_DOCS);
      }
    })
    .catch(() => {
      if (pdfDocCache.get(cacheKey) === promise) {
        pdfDocCache.delete(cacheKey);
        pdfDocSyncCache.delete(cacheKey);
      }
    });

  return promise;
}

async function getOcrWorker(): Promise<TesseractWorker> {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = import("tesseract.js").then(async (mod) => {
      const worker = await mod.createWorker("eng");
      return worker;
    });
    ocrWorkerPromise.catch(() => {
      ocrWorkerPromise = null;
    });
  }
  return ocrWorkerPromise;
}

type PdfTextItem = {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
};

/** Extract normalized [0..1] text boxes from pdf.js getTextContent(). */
async function extractNativeTextBoxes(
  page: Awaited<ReturnType<PdfDocProxy["getPage"]>>
): Promise<TextBox[]> {
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const boxes: TextBox[] = [];

  for (const raw of content.items as PdfTextItem[]) {
    const text = (raw.str ?? "").trim();
    if (!text || !raw.transform || raw.transform.length < 6) continue;
    const [, , , scaleY, tx, ty] = raw.transform;
    const height = Math.max(Math.abs(raw.height ?? 0), Math.abs(scaleY), 8);
    const width = Math.max(raw.width ?? 0, text.length * height * 0.45);
    const x = Math.max(0, Math.min(1, tx / viewport.width));
    const y = Math.max(0, Math.min(1, 1 - (ty + height * 0.85) / viewport.height));
    const w = Math.max(0.005, Math.min(1 - x, width / viewport.width));
    const h = Math.max(0.008, Math.min(1 - y, (height * 1.15) / viewport.height));
    boxes.push({ text, x, y, w, h });
  }

  return boxes;
}

/** Run Tesseract.js word-level OCR on a PDF page rendered to an offscreen canvas. */
async function extractScannedWordBoxes(
  page: Awaited<ReturnType<PdfDocProxy["getPage"]>>
): Promise<TextBox[]> {
  // Render at ~2x scale for crisp OCR on scanned legal text.
  const viewport = page.getViewport({ scale: 2.0 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;

  const worker = await getOcrWorker();
  const result = await worker.recognize(canvas, {}, { blocks: true });

  const boxes: TextBox[] = [];
  const blocks = result.data.blocks ?? [];
  for (const block of blocks) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        for (const word of line.words ?? []) {
          const text = word.text?.trim();
          if (!text) continue;
          const b = word.bbox;
          const x = Math.max(0, Math.min(1, b.x0 / canvas.width));
          const y = Math.max(0, Math.min(1, b.y0 / canvas.height));
          const w = Math.max(0.004, Math.min(1 - x, (b.x1 - b.x0) / canvas.width));
          const h = Math.max(0.006, Math.min(1 - y, (b.y1 - b.y0) / canvas.height));
          boxes.push({ text, x, y, w, h });
        }
      }
    }
  }

  return boxes;
}

export type PdfViewerProps = {
  documentId: string;
  /** Optional public/custom PDF URL (skips authenticated /api/documents/[id]/view & /pages endpoints). */
  pdfUrl?: string;
  title: string;
  initialPage?: number;
  chunkIndex?: number | null;
  quote?: string | null;
  /** Shows full-screen back button ("Back to answer" or "Back to documents"). */
  mobileBackLabel?: string;
  isMobile?: boolean;
  onClose: () => void;
};

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.4;

export function PdfViewer({
  documentId,
  pdfUrl,
  title,
  initialPage = 1,
  chunkIndex = null,
  quote = null,
  mobileBackLabel = "Back to answer",
  isMobile = false,
  onClose
}: PdfViewerProps) {
  const isCustomPdfUrl = Boolean(pdfUrl);
  const resolvedPdfUrl = pdfUrl ?? `/api/documents/${documentId}/view`;
  const cacheDocKey = pdfUrl ? `${documentId}::${pdfUrl}` : documentId;
  const targetKey = `${cacheDocKey}:${initialPage}:${chunkIndex ?? ""}:${quote ?? ""}`;
  const [trackedTargetKey, setTrackedTargetKey] = useState(targetKey);
  const [pdfState, setPdfState] = useState<{
    key: string;
    doc: PdfDocProxy | null;
    error: string | null;
  }>(() => {
    const cached = pdfDocSyncCache.get(cacheDocKey) ?? null;
    return cached
      ? { key: `${cacheDocKey}:0`, doc: cached, error: null }
      : { key: "", doc: null, error: null };
  });
  const [page, setPage] = useState<number>(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState<string>(String(Math.max(1, initialPage)));
  const [zoom, setZoom] = useState<number>(1);
  const [containerWidth, setContainerWidth] = useState<number>(
    () => lastContainerWidthByMode[isMobile ? "mobile" : "desktop"]
  );
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(() => {
    const initialWidthBucket = Math.round(lastContainerWidthByMode[isMobile ? "mobile" : "desktop"] / 4) * 4;
    const cached = renderedPageCache.get(`${cacheDocKey}:${Math.max(1, initialPage)}:${initialWidthBucket}:1`);
    return cached ? { width: cached.cssWidth, height: cached.cssHeight } : null;
  });
  const [renderedKey, setRenderedKey] = useState<string>("");
  const [highlightState, setHighlightState] = useState<{ key: string; rects: HighlightRect[] }>(() => {
    const initialHighlightKey = `${cacheDocKey}:${Math.max(1, initialPage)}:${chunkIndex ?? ""}:${quote ?? ""}`;
    const cached = highlightResultCache.get(initialHighlightKey);
    return cached ? { key: initialHighlightKey, rects: cached } : { key: "", rects: [] };
  });
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  // Sync page cleanly during render when a different citation opens in the panel.
  if (trackedTargetKey !== targetKey) {
    setTrackedTargetKey(targetKey);
    const target = Math.max(1, initialPage);
    setPage(target);
    setPageInput(String(target));
  }

  const docLoadKey = `${cacheDocKey}:${reloadNonce}`;
  const cachedPdfDoc = pdfDocSyncCache.get(cacheDocKey) ?? null;
  const pdfDoc = pdfState.key === docLoadKey ? pdfState.doc : cachedPdfDoc;
  const error = pdfState.key === docLoadKey ? pdfState.error : null;
  const loadingDoc = !pdfDoc && !error;
  const numPages = pdfDoc?.numPages ?? 0;
  const clampedPage = numPages ? Math.min(Math.max(1, page), numPages) : Math.max(1, page);
  const widthBucket = Math.round(containerWidth / 4) * 4;
  const bitmapCacheKey = `${cacheDocKey}:${clampedPage}:${widthBucket}:${zoom}`;
  const cachedBitmap = renderedPageCache.get(bitmapCacheKey) ?? null;
  const effectivePageSize = cachedBitmap
    ? { width: cachedBitmap.cssWidth, height: cachedBitmap.cssHeight }
    : pageSize;
  const currentRenderKey = `${docLoadKey}:${clampedPage}:${widthBucket}:${zoom}`;
  const renderingPage = Boolean(pdfDoc) && !cachedBitmap && renderedKey !== currentRenderKey;

  const wantsHighlight =
    Boolean(pdfDoc) && clampedPage === initialPage && (Boolean(quote?.trim()) || chunkIndex !== null);
  const currentHighlightKey = `${cacheDocKey}:${clampedPage}:${chunkIndex ?? ""}:${quote ?? ""}`;
  const pageCacheKey = `${cacheDocKey}:${clampedPage}`;
  const chunkCacheKey = `${cacheDocKey}:${clampedPage}:${chunkIndex ?? ""}`;

  // Synchronously resolve highlights from in-memory caches (zero flash / zero fetch on reopen).
  const syncHighlightRects = useMemo<HighlightRect[] | null>(() => {
    if (!wantsHighlight || reloadNonce < 0) return null;
    const cachedResult = highlightResultCache.get(currentHighlightKey);
    if (cachedResult) return cachedResult;

    const cachedLayout = pageLayoutCache.get(pageCacheKey);
    if (!cachedLayout?.lines.length) return null;

    if (chunkIndex === null || chunkTextCache.has(chunkCacheKey)) {
      const cachedChunkText = chunkIndex !== null ? (chunkTextCache.get(chunkCacheKey) ?? null) : null;
      return findHighlightBoxes(cachedLayout.lines, { quote, chunkText: cachedChunkText });
    }

    // Even if chunkText isn't cached yet, try matching the quote directly against the cached page layout.
    if (quote?.trim()) {
      const quoteRects = findHighlightBoxes(cachedLayout.lines, { quote, chunkText: null });
      if (quoteRects.length > 0) return quoteRects;
    }

    return null;
  }, [wantsHighlight, reloadNonce, currentHighlightKey, pageCacheKey, chunkCacheKey, chunkIndex, quote]);

  const hasHighlightResult =
    syncHighlightRects !== null || highlightState.key === currentHighlightKey;
  const highlights = useMemo(
    () =>
      !wantsHighlight
        ? []
        : syncHighlightRects !== null
          ? syncHighlightRects
          : highlightState.key === currentHighlightKey
            ? highlightState.rects
            : [],
    [wantsHighlight, syncHighlightRects, highlightState, currentHighlightKey]
  );
  const locatingHighlight = wantsHighlight && !hasHighlightResult;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const firstHighlightRef = useRef<HTMLDivElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);

  // Move focus to "Back to answer" when opened full-screen on mobile.
  useEffect(() => {
    if (isMobile) {
      backButtonRef.current?.focus();
    }
  }, [isMobile, documentId, initialPage]);

  // Measure scroll viewport width so Fit-width stays crisp at 1440px and 390px.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const mode = isMobile ? "mobile" : "desktop";
    const measure = () => {
      const next = Math.max(260, el.clientWidth - (isMobile ? 24 : 44));
      lastContainerWidthByMode[mode] = next;
      setContainerWidth(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isMobile]);

  // Load PDF document proxy.
  useEffect(() => {
    let cancelled = false;

    getCachedPdfDoc(cacheDocKey, resolvedPdfUrl)
      .then((doc) => {
        if (cancelled) return;
        setPdfState((prev) =>
          prev.key === docLoadKey && prev.doc === doc && prev.error === null
            ? prev
            : { key: docLoadKey, doc, error: null }
        );
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[pdf-viewer] failed to load document", err);
        setPdfState({
          key: docLoadKey,
          doc: null,
          error: "Could not load this PDF. Try again or open it in a new tab."
        });
      });

    return () => {
      cancelled = true;
    };
  }, [cacheDocKey, resolvedPdfUrl, docLoadKey]);

  // Render active page to canvas (or blit synchronously from renderedPageCache on hit).
  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const cached = lruTouch(renderedPageCache, bitmapCacheKey);
    if (cached && cached.dpr === dpr) {
      const canvas = canvasRef.current;
      if (canvas) {
        renderTaskRef.current?.cancel();
        canvas.width = cached.canvas.width;
        canvas.height = cached.canvas.height;
        canvas.style.width = `${cached.cssWidth}px`;
        canvas.style.height = `${cached.cssHeight}px`;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(cached.canvas, 0, 0);
      }
      return;
    }

    pdfDoc
      .getPage(clampedPage)
      .then(async (pdfPage) => {
        if (cancelled) return;
        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const fitScale = Math.min(2.2, widthBucket / baseViewport.width);
        const cssScale = fitScale * zoom;
        const cssViewport = pdfPage.getViewport({ scale: cssScale });
        const renderViewport = pdfPage.getViewport({ scale: cssScale * dpr });
        const cssWidth = Math.floor(cssViewport.width);
        const cssHeight = Math.floor(cssViewport.height);

        setPageSize({ width: cssWidth, height: cssHeight });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        renderTaskRef.current?.cancel();
        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const task = pdfPage.render({ canvasContext: ctx, viewport: renderViewport, canvas });
        renderTaskRef.current = task;
        try {
          await task.promise;
        } catch (renderErr) {
          if ((renderErr as { name?: string })?.name === "RenderingCancelledException") return;
          throw renderErr;
        }
        if (cancelled) return;

        // Snapshot rendered bitmap into an offscreen canvas for instant future reopen/page switches.
        const snapshot = document.createElement("canvas");
        snapshot.width = canvas.width;
        snapshot.height = canvas.height;
        const snapCtx = snapshot.getContext("2d");
        if (snapCtx) {
          snapCtx.drawImage(canvas, 0, 0);
          lruSet(
            renderedPageCache,
            bitmapCacheKey,
            { canvas: snapshot, cssWidth, cssHeight, dpr },
            MAX_RENDERED_PAGES,
            (evicted) => {
              evicted.canvas.width = 0;
              evicted.canvas.height = 0;
            }
          );
        }

        setRenderedKey(currentRenderKey);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[pdf-viewer] page render error", err);
        setRenderedKey(currentRenderKey);
      });

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [pdfDoc, clampedPage, widthBucket, zoom, bitmapCacheKey, currentRenderKey]);

  // Locate and highlight the cited passage on the target page (both text-layer and OCR scans).
  useEffect(() => {
    if (!pdfDoc || !wantsHighlight) return;

    // Fast path 1: exact highlight result already cached — touch LRU and skip fetch/OCR completely.
    if (highlightResultCache.has(currentHighlightKey)) {
      lruTouch(highlightResultCache, currentHighlightKey);
      return;
    }

    // Fast path 2: computed synchronously from cached page layout (+ cached chunkText) — memoize result & skip fetch/OCR.
    if (syncHighlightRects !== null) {
      lruSet(highlightResultCache, currentHighlightKey, syncHighlightRects, MAX_HIGHLIGHT_RESULTS);
      lruTouch(pageLayoutCache, pageCacheKey);
      if (chunkIndex !== null && chunkTextCache.has(chunkCacheKey)) {
        lruTouch(chunkTextCache, chunkCacheKey);
      }
      return;
    }

    let cancelled = false;

    async function locate() {
      try {
        const cachedLayout = lruTouch(pageLayoutCache, pageCacheKey);
        let boxes: TextBox[] | null = cachedLayout?.lines ?? null;
        let layoutSource: "text_layer" | "ocr" | null = cachedLayout?.source ?? null;
        let chunkText: string | null =
          chunkIndex !== null && chunkTextCache.has(chunkCacheKey)
            ? (lruTouch(chunkTextCache, chunkCacheKey) ?? null)
            : null;

        const needLayoutFetch = !isCustomPdfUrl && (!boxes || !boxes.length);
        const needChunkFetch = !isCustomPdfUrl && chunkIndex !== null && !chunkTextCache.has(chunkCacheKey);

        // 1. Fetch chunk text + any server-cached bounding boxes only when missing from memory.
        if (needLayoutFetch || needChunkFetch) {
          const qs = chunkIndex !== null ? `?chunk=${chunkIndex}` : "";
          const res = await fetch(`/api/documents/${documentId}/pages/${clampedPage}${qs}`);
          const payload = res.ok
            ? ((await res.json()) as {
                source: "text_layer" | "ocr" | null;
                lines: TextBox[] | null;
                chunkText: string | null;
              })
            : { source: null, lines: null, chunkText: null };

          if (cancelled) return;

          if (chunkIndex !== null) {
            chunkText = payload.chunkText;
            lruSet(chunkTextCache, chunkCacheKey, chunkText, MAX_CHUNK_TEXTS);
          }

          if (needLayoutFetch && payload.lines?.length && payload.source) {
            boxes = payload.lines;
            layoutSource = payload.source;
            lruSet(pageLayoutCache, pageCacheKey, { source: layoutSource, lines: boxes }, MAX_PAGE_LAYOUTS);
          }
        }

        if (!boxes || !boxes.length) {
          const pdfPage = await pdfDoc!.getPage(clampedPage);
          if (cancelled) return;

          // 2. Try native PDF text layer first (fast, exact for born-digital PDFs).
          const nativeBoxes = await extractNativeTextBoxes(pdfPage);
          const nativeChars = nativeBoxes.reduce((sum, b) => sum + b.text.replace(/\s+/g, "").length, 0);

          if (nativeChars >= 30) {
            boxes = nativeBoxes;
            layoutSource = "text_layer";
          } else {
            // 3. Scanned page: run Tesseract.js word-box OCR in a Web Worker.
            boxes = await extractScannedWordBoxes(pdfPage);
            layoutSource = "ocr";
          }

          if (cancelled) return;

          if (boxes.length && layoutSource) {
            lruSet(pageLayoutCache, pageCacheKey, { source: layoutSource, lines: boxes }, MAX_PAGE_LAYOUTS);
            if (!isCustomPdfUrl) {
              // Cache back to Supabase so future opens of this page highlight instantly.
              void fetch(`/api/documents/${documentId}/pages/${clampedPage}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ source: layoutSource, lines: boxes.slice(0, 2400) })
              }).catch(() => {});
            }
          }
        }

        if (cancelled) return;

        const rects = boxes?.length ? findHighlightBoxes(boxes, { quote, chunkText }) : [];
        lruSet(highlightResultCache, currentHighlightKey, rects, MAX_HIGHLIGHT_RESULTS);
        setHighlightState({ key: currentHighlightKey, rects });
      } catch (err) {
        if (cancelled) return;
        console.error("[pdf-viewer] highlight lookup failed", err);
        setHighlightState({ key: currentHighlightKey, rects: [] });
      }
    }

    void locate();
    return () => {
      cancelled = true;
    };
  }, [
    pdfDoc,
    documentId,
    isCustomPdfUrl,
    clampedPage,
    wantsHighlight,
    chunkIndex,
    quote,
    currentHighlightKey,
    pageCacheKey,
    chunkCacheKey,
    syncHighlightRects
  ]);

  // Scroll the first highlighted passage into view (instant when reduced motion is enabled).
  useEffect(() => {
    if (!highlights.length) return;
    const prefersReducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      firstHighlightRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center"
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [highlights, clampedPage]);

  const goToPage = useCallback(
    (next: number) => {
      if (!numPages) return;
      const clamped = Math.min(Math.max(1, next), numPages);
      setPage(clamped);
      setPageInput(String(clamped));
      scrollRef.current?.scrollTo({ top: 0 });
    },
    [numPages]
  );

  // Keyboard navigation inside the viewer.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (typing) return;
      if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        goToPage(clampedPage - 1);
      } else if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        goToPage(clampedPage + 1);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + 0.2) * 10) / 10));
      } else if (event.key === "-") {
        event.preventDefault();
        setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - 0.2) * 10) / 10));
      } else if (event.key === "0") {
        event.preventDefault();
        setZoom(1);
      }
    };
    el.addEventListener("keydown", onKeyDown);
    return () => el.removeEventListener("keydown", onKeyDown);
  }, [goToPage, onClose, clampedPage]);

  const rawPdfHref = `${resolvedPdfUrl.split("#")[0]}#page=${clampedPage}`;

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      className="flex h-full min-h-0 flex-col bg-secondary text-foreground outline-none"
      aria-label={`Document viewer: ${title}`}
    >
      {/* Top Bold Buddy toolbar */}
      <div className="shrink-0 border-b-[4px] border-border bg-background px-3 py-2.5 sm:px-4">
        {/* Top row: Back/Title + Open/Close */}
        <div className="flex items-center gap-2">
          {isMobile ? (
            <Button
              ref={backButtonRef}
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="shrink-0"
            >
              <ChevronLeft aria-hidden="true" />
              {mobileBackLabel}
            </Button>
          ) : null}

          <b className="min-w-0 flex-1 truncate text-[15px] leading-tight font-black tracking-[-0.015em]">
            {title}
          </b>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button asChild variant="outline" size="icon-sm" aria-label="Open PDF in new tab">
              <a href={rawPdfHref} target="_blank" rel="noopener noreferrer">
                <ExternalLink />
              </a>
            </Button>

            {!isMobile ? (
              <Button type="button" variant="outline" size="icon-sm" onClick={onClose} aria-label="Close document">
                <X />
              </Button>
            ) : null}
          </div>
        </div>

        {/* Bottom row: Page status / highlight badge + Page navigation + Zoom */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted-foreground">
            <span>{numPages ? `PDF page ${clampedPage} of ${numPages}` : "Loading PDF…"}</span>
            {locatingHighlight ? (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-[var(--bb-yellow)] px-1.5 py-0.5 text-[11px] font-extrabold text-[#152232]">
                <Loader2 className="size-3 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Finding passage…
              </span>
            ) : highlights.length > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-[var(--bb-green)] px-1.5 py-0.5 text-[11px] font-extrabold text-[#152232]">
                <Sparkles className="size-3" aria-hidden="true" />
                Passage highlighted
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              disabled={!numPages || clampedPage <= 1}
              onClick={() => goToPage(clampedPage - 1)}
            >
              <ChevronLeft />
            </Button>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                const parsed = Number.parseInt(pageInput, 10);
                if (Number.isFinite(parsed)) goToPage(parsed);
                else setPageInput(String(page));
              }}
              className="flex items-center gap-1 text-sm font-extrabold tabular-nums"
            >
              <label htmlFor={`pdf-page-${documentId}`} className="sr-only">
                Page number
              </label>
              <input
                id={`pdf-page-${documentId}`}
                type="text"
                inputMode="numeric"
                value={pageInput}
                onChange={(event) => setPageInput(event.target.value)}
                onBlur={() => {
                  const parsed = Number.parseInt(pageInput, 10);
                  if (Number.isFinite(parsed)) goToPage(parsed);
                  else setPageInput(String(page));
                }}
                className="h-9 w-12 rounded-[6px] border-2 border-border bg-card text-center text-sm font-extrabold text-foreground outline-none focus-visible:outline-[3px] focus-visible:outline-ring"
                aria-label="Jump to page"
              />
              <span className="text-xs text-muted-foreground">/ {numPages || "—"}</span>
            </form>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              disabled={!numPages || clampedPage >= numPages}
              onClick={() => goToPage(clampedPage + 1)}
            >
              <ChevronRight />
            </Button>

            <div className="hidden items-center gap-1 pl-1 sm:flex">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Zoom out"
                disabled={zoom <= MIN_ZOOM}
                onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - 0.2) * 10) / 10))}
              >
                <Minus />
              </Button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Reset zoom to fit width"
                className="h-9 min-w-[48px] cursor-pointer rounded-[6px] border-2 border-border bg-card px-1.5 text-xs font-extrabold tabular-nums hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
              >
                {zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}
              </button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Zoom in"
                disabled={zoom >= MAX_ZOOM}
                onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + 0.2) * 10) / 10))}
              >
                <Plus />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile compact zoom bar */}
      {isMobile ? (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-[3px] border-border bg-secondary px-3 py-1.5 sm:hidden">
          <span className="text-xs font-bold text-muted-foreground">Zoom</span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              aria-label="Zoom out"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - 0.2) * 10) / 10))}
            >
              <Minus />
            </Button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="h-7 min-w-[46px] cursor-pointer rounded-[6px] border-2 border-border bg-card px-1.5 text-xs font-extrabold tabular-nums"
            >
              {zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}
            </button>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              aria-label="Zoom in"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + 0.2) * 10) / 10))}
            >
              <Plus />
            </Button>
            {zoom !== 1 ? (
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                aria-label="Fit to width"
                onClick={() => setZoom(1)}
              >
                <Maximize2 />
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Scrollable page stage */}
      <div
        ref={scrollRef}
        tabIndex={0}
        aria-label={`Page ${page} of ${numPages || "..."}`}
        className="min-h-0 flex-1 overflow-auto p-3 sm:p-5"
      >
        {error ? (
          <div className="mx-auto my-8 flex max-w-sm flex-col items-center gap-3 rounded-lg border-[3px] border-border bg-card p-6 text-center bb-shadow">
            <div className="w-24">
              <Bud mood="oops" className="w-full" />
            </div>
            <p className="text-base font-extrabold">{error}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  evictDocumentCaches(cacheDocKey);
                  setReloadNonce((n) => n + 1);
                }}
              >
                <RotateCw aria-hidden="true" />
                Try again
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={rawPdfHref} target="_blank" rel="noopener noreferrer">
                  Open in new tab
                </a>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-full items-start justify-center">
            <div
              className="relative overflow-hidden rounded-[4px] border-[3px] border-border bg-[#FFFEFA] bb-shadow-lg"
              style={
                effectivePageSize
                  ? { width: `${effectivePageSize.width}px`, height: `${effectivePageSize.height}px` }
                  : { width: `${Math.min(containerWidth, 560)}px`, minHeight: "680px" }
              }
            >
              {loadingDoc ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FFFEFA] p-6 text-center text-[#152232]">
                  <div className="w-20">
                    <Bud mood="thinking" className="w-full" />
                  </div>
                  <p className="text-sm font-extrabold">Opening PDF…</p>
                </div>
              ) : null}

              <canvas
                ref={canvasRef}
                className={cn("block", renderingPage && "opacity-75 transition-opacity")}
              />

              {/* Highlight overlay layer (works identically on born-digital and OCR scanned pages) */}
              {highlights.length > 0 ? (
                <div className="pointer-events-none absolute inset-0" aria-label="Highlighted cited passage">
                  {highlights.map((rect, index) => (
                    <div
                      key={`${page}-${index}`}
                      ref={index === 0 ? firstHighlightRef : undefined}
                      data-testid="pdf-highlight-rect"
                      className="absolute rounded-[3px] border-2 border-[#152232]/85 bg-[#FEF08A]/75 mix-blend-multiply"
                      style={{
                        left: `${rect.x * 100}%`,
                        top: `${rect.y * 100}%`,
                        width: `${rect.w * 100}%`,
                        height: `${rect.h * 100}%`
                      }}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
