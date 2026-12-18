"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PdfViewer } from "@/components/documents/pdf-viewer";
import { trackEvent } from "@/lib/analytics/posthog";

export type OpenDocumentRequest = {
  href: string;
  title: string;
  documentId?: string;
  page?: number;
  chunkIndex?: number | null;
  quote?: string | null;
  trigger?: HTMLElement | null;
};

type ResolvedDocument = {
  href: string;
  documentId: string;
  title: string;
  page: number;
  chunkIndex: number | null;
  quote: string | null;
};

type DocumentPanelContextValue = {
  openDocument: (doc: OpenDocumentRequest) => void;
  activeDocument: ResolvedDocument | null;
};

const Context = createContext<DocumentPanelContextValue | null>(null);

/** Parse `/api/documents/<uuid>/view?chunk=4#page=14` into structured fields. */
export function parseCitationHref(href: string): {
  documentId: string | null;
  page: number;
  chunkIndex: number | null;
} {
  const match = href.match(/^\/api\/documents\/([^/?#]+)\/view(?:\?([^#]*))?(?:#(.*))?$/);
  if (!match) return { documentId: null, page: 1, chunkIndex: null };

  const documentId = match[1];
  const search = new URLSearchParams(match[2] ?? "");
  const rawChunk = search.get("chunk");
  const chunkIndex = rawChunk !== null && /^\d+$/.test(rawChunk) ? Number(rawChunk) : null;

  const hash = match[3] ?? "";
  const pageMatch = hash.match(/(?:^|&)page=(\d+)/);
  const page = pageMatch ? Math.max(1, Number(pageMatch[1])) : 1;

  return { documentId, page, chunkIndex };
}

/** Returns a function that opens a document in the side panel, or null outside a chat. */
export function useOpenDocument() {
  return useContext(Context)?.openDocument ?? null;
}

/** Returns the currently open document (if any) so source buttons can reflect pressed state. */
export function useActiveDocument() {
  return useContext(Context)?.activeDocument ?? null;
}

function useIsNarrowViewer() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1179px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
}

export function DocumentPanelLayout({ children }: { children: ReactNode }) {
  const [doc, setDoc] = useState<ResolvedDocument | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const isNarrow = useIsNarrowViewer();

  const openDocument = useCallback((req: OpenDocumentRequest) => {
    const parsed = parseCitationHref(req.href);
    const documentId = req.documentId ?? parsed.documentId;
    if (!documentId) return;

    lastTriggerRef.current = req.trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const nextDoc: ResolvedDocument = {
      href: req.href,
      documentId,
      title: req.title,
      page: req.page ?? parsed.page,
      chunkIndex: req.chunkIndex !== undefined ? req.chunkIndex : parsed.chunkIndex,
      quote: req.quote ?? null
    };
    trackEvent("chat_citation_opened", {
      page_number: nextDoc.page,
      has_quote: Boolean(nextDoc.quote && nextDoc.quote.trim())
    });
    setDoc((prev) =>
      prev &&
      prev.href === nextDoc.href &&
      prev.documentId === nextDoc.documentId &&
      prev.title === nextDoc.title &&
      prev.page === nextDoc.page &&
      prev.chunkIndex === nextDoc.chunkIndex &&
      prev.quote === nextDoc.quote
        ? prev
        : nextDoc
    );
  }, []);

  const closeDocument = useCallback(() => {
    setDoc(null);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (trigger && document.contains(trigger)) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const contextValue = useMemo(
    () => ({ openDocument, activeDocument: doc }),
    [openDocument, doc]
  );

  return (
    <Context.Provider value={contextValue}>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
        {doc && !isNarrow ? (
          <aside
            className="w-[46%] max-w-[740px] shrink-0 border-l-[4px] border-border"
            aria-label="Source document"
          >
            <PdfViewer
              documentId={doc.documentId}
              title={doc.title}
              initialPage={doc.page}
              chunkIndex={doc.chunkIndex}
              quote={doc.quote}
              isMobile={false}
              onClose={closeDocument}
            />
          </aside>
        ) : null}
      </div>

      {/* Narrow/mobile: full-screen overlay with "Back to answer" returning focus to the citation */}
      {doc && isNarrow ? (
        <div className="fixed inset-0 z-50 bg-secondary" role="dialog" aria-modal="true" aria-label={doc.title}>
          <PdfViewer
            documentId={doc.documentId}
            title={doc.title}
            initialPage={doc.page}
            chunkIndex={doc.chunkIndex}
            quote={doc.quote}
            isMobile
            mobileBackLabel="Back to answer"
            onClose={closeDocument}
          />
        </div>
      ) : null}
    </Context.Provider>
  );
}
