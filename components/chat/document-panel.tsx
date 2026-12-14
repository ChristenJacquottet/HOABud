"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { ExternalLink, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

// "Chat with your PDF": citations open the source PDF at the cited page in a
// panel beside the conversation (pattern from React Bits Pro App UI ai-chat-2).

type OpenDocument = { href: string; title: string };

const Context = createContext<((doc: OpenDocument) => void) | null>(null);

/** Returns a function that opens a document in the side panel, or null outside a chat. */
export function useOpenDocument() {
  return useContext(Context);
}

/** Adds PDF viewer hints: hide the thumbnail strip and fit the page width. */
function viewerSrc(href: string) {
  const [path, fragment = ""] = href.split("#");
  const params = [fragment, "navpanes=0", "view=FitH"].filter(Boolean).join("&");
  return `${path}#${params}`;
}

function Viewer({ doc, onClose }: { doc: OpenDocument; onClose: () => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
        <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{doc.title}</p>
        <Button asChild variant="ghost" size="icon" className="size-8" aria-label="Open in new tab">
          <a href={doc.href} target="_blank" rel="noopener">
            <ExternalLink className="size-4" />
          </a>
        </Button>
        <Button variant="ghost" size="icon" className="size-8" onClick={onClose} aria-label="Close document">
          <X className="size-4" />
        </Button>
      </div>
      {/* The view route checks membership, then redirects to a short-lived signed URL; #page=N opens the cited page. */}
      <iframe key={doc.href} src={viewerSrc(doc.href)} title={doc.title} className="min-h-0 w-full flex-1 bg-muted" />
    </div>
  );
}

export function DocumentPanelLayout({ children }: { children: ReactNode }) {
  const [doc, setDoc] = useState<OpenDocument | null>(null);
  const isMobile = useIsMobile();

  return (
    <Context.Provider value={setDoc}>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        {doc && !isMobile ? (
          <aside className="hidden w-[46%] max-w-[760px] shrink-0 border-l md:block" aria-label="Source document">
            <Viewer doc={doc} onClose={() => setDoc(null)} />
          </aside>
        ) : null}
      </div>
      {isMobile ? (
        <Sheet open={Boolean(doc)} onOpenChange={(open) => !open && setDoc(null)}>
          <SheetContent side="bottom" className="gap-0 p-0 data-[side=bottom]:h-[85svh] [&>button]:hidden">
            <SheetHeader className="sr-only">
              <SheetTitle>{doc?.title ?? "Document"}</SheetTitle>
            </SheetHeader>
            {doc ? <Viewer doc={doc} onClose={() => setDoc(null)} /> : null}
          </SheetContent>
        </Sheet>
      ) : null}
    </Context.Provider>
  );
}
