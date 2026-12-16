"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Loader2, Sparkles, Tag } from "lucide-react";
import { toast } from "sonner";
import { PdfViewer } from "@/components/documents/pdf-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DOCUMENT_TYPE_META,
  DOCUMENT_TYPE_OPTIONS,
  formatEffectiveDate,
  inferDocumentTypeFromFilename,
  parseDocumentType,
  type DocumentType
} from "@/lib/documents/doc-types";
import { cn } from "@/lib/utils";
import { DocumentRowActions } from "./document-row-actions";
import { DocumentStatusBadge } from "./document-status-badge";
import { documentState, formatBytes, type LibraryDocument } from "./types";

export type DocumentLibraryItem = LibraryDocument & {
  docType?: DocumentType | null;
  effectiveDate?: string | null;
};

type MetadataOverride = {
  docType: DocumentType | null;
  effectiveDate: string | null;
};

const NONE_TYPE_VALUE = "__none__";

function DocumentName({
  document,
  onPreview
}: {
  document: DocumentLibraryItem;
  onPreview: (doc: DocumentLibraryItem, trigger: HTMLElement | null) => void;
}) {
  if (document.status !== "ready") {
    return <b className="block truncate font-extrabold">{document.name}</b>;
  }
  return (
    <button
      type="button"
      onClick={(event) => onPreview(document, event.currentTarget)}
      className="block max-w-full cursor-pointer truncate text-left font-extrabold underline decoration-2 underline-offset-3 hover:opacity-80"
      title={`Preview ${document.name}`}
    >
      {document.name}
    </button>
  );
}

function DocumentHierarchyCell({
  docType,
  effectiveDate,
  canManage,
  docName,
  onEdit
}: {
  docType: DocumentType | null;
  effectiveDate: string | null;
  canManage: boolean;
  docName: string;
  onEdit: () => void;
}) {
  const typeMeta = docType ? DOCUMENT_TYPE_META[docType] : null;
  const formattedDate = formatEffectiveDate(effectiveDate);

  if (!typeMeta && !formattedDate) {
    if (!canManage) {
      return <span className="text-muted-foreground">—</span>;
    }
    return (
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border-2 border-dashed border-border/55 bg-card px-2 py-0.5 text-xs font-extrabold text-muted-foreground transition-colors hover:border-border hover:bg-[var(--bb-yellow)] hover:text-[#152232] motion-reduce:transition-none"
        aria-label={`Set document type and effective date for ${docName}`}
      >
        <Tag className="size-3" aria-hidden="true" />
        Set type
      </button>
    );
  }

  const content = (
    <span className="inline-flex flex-col items-start gap-1 leading-tight">
      {typeMeta ? (
        <Badge
          variant="outline"
          className={cn(typeMeta.badgeClassName)}
          title={typeMeta.label}
        >
          {typeMeta.shortLabel}
        </Badge>
      ) : null}
      {formattedDate ? (
        <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-muted-foreground tabular-nums">
          <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
          Eff. {formattedDate}
        </span>
      ) : null}
    </span>
  );

  if (!canManage) return content;

  return (
    <button
      type="button"
      onClick={onEdit}
      className="group inline-flex cursor-pointer flex-col items-start rounded-[6px] text-left outline-none hover:opacity-85 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
      title={`Edit document type and effective date for ${docName}`}
      aria-label={`Edit details for ${docName}`}
    >
      {content}
    </button>
  );
}

function pageSummary(document: DocumentLibraryItem) {
  if (document.status !== "ready" || document.totalPages === null) {
    return { main: "—", details: [] as string[] };
  }
  const details: string[] = [];
  if (document.ocrPages) details.push(`${document.ocrPages} via OCR`);
  if (document.unreadablePages) details.push(`${document.unreadablePages} unreadable`);
  return {
    main: `${document.totalPages} ${document.totalPages === 1 ? "page" : "pages"}`,
    details
  };
}

function PagesCell({ document }: { document: DocumentLibraryItem }) {
  const { main, details } = pageSummary(document);
  return (
    <div className="leading-tight">
      <div className={main === "—" ? "text-muted-foreground" : "font-bold"}>{main}</div>
      {details.length ? (
        <small
          className="mt-0.5 block text-[13px] text-muted-foreground"
          title={document.unreadablePages ? "Unreadable pages were skipped and cannot be cited." : undefined}
        >
          {details.join(" · ")}
        </small>
      ) : null}
    </div>
  );
}

export function DocumentLibrary({
  documents,
  canManage,
  initialPreviewId
}: {
  documents: DocumentLibraryItem[];
  canManage: boolean;
  initialPreviewId?: string;
}) {
  const router = useRouter();
  const initialDoc = initialPreviewId
    ? (documents.find((d) => d.id === initialPreviewId && d.status === "ready") ?? null)
    : null;
  const [previewDoc, setPreviewDoc] = useState<DocumentLibraryItem | null>(initialDoc);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Optimistic local overrides so edited type/date appear immediately while router refreshes.
  const [overrides, setOverrides] = useState<Record<string, MetadataOverride>>({});
  const [editingDoc, setEditingDoc] = useState<DocumentLibraryItem | null>(null);
  const [draftType, setDraftType] = useState<string>(NONE_TYPE_VALUE);
  const [draftDate, setDraftDate] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const getEffectiveMeta = useCallback(
    (doc: DocumentLibraryItem): MetadataOverride => {
      const override = overrides[doc.id];
      if (override) return override;
      return {
        docType: parseDocumentType(doc.docType),
        effectiveDate: doc.effectiveDate ?? null
      };
    },
    [overrides]
  );

  const openPreview = useCallback((doc: DocumentLibraryItem, trigger: HTMLElement | null) => {
    lastTriggerRef.current = trigger;
    setPreviewDoc(doc);
  }, []);

  const closePreview = useCallback(() => {
    setPreviewDoc(null);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (trigger && document.contains(trigger)) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const openEditDetails = useCallback(
    (doc: DocumentLibraryItem) => {
      const current = getEffectiveMeta(doc);
      setEditingDoc(doc);
      setDraftType(current.docType ?? NONE_TYPE_VALUE);
      setDraftDate(current.effectiveDate ?? "");
    },
    [getEffectiveMeta]
  );

  const suggestedType = editingDoc ? inferDocumentTypeFromFilename(editingDoc.name) : null;

  async function saveMetadata(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingDoc || saving) return;

    const docType: DocumentType | null =
      draftType === NONE_TYPE_VALUE ? null : parseDocumentType(draftType);
    const effectiveDate = draftDate.trim() || null;

    setSaving(true);
    try {
      const response = await fetch(`/api/documents/${editingDoc.id}/metadata`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docType, effectiveDate })
      });
      const payload = (await response.json().catch(() => null)) as
        | { docType?: DocumentType | null; effectiveDate?: string | null; error?: string }
        | null;

      if (!response.ok) {
        toast.error(payload?.error ?? "Could not save document details.");
        return;
      }

      setOverrides((prev) => ({
        ...prev,
        [editingDoc.id]: {
          docType: parseDocumentType(payload?.docType),
          effectiveDate: typeof payload?.effectiveDate === "string" ? payload.effectiveDate : null
        }
      }));
      toast.success("Document details updated.");
      setEditingDoc(null);
      router.refresh();
    } catch {
      toast.error("Could not save document details. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {/* Desktop: Bold Buddy table */}
      <Card className="hidden gap-0 p-0 md:block">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[29%]">Name</TableHead>
              <TableHead className="w-[20%]">Type &amp; date</TableHead>
              <TableHead className="w-[9%]">Size</TableHead>
              <TableHead className="w-[14%]">Pages</TableHead>
              <TableHead className="w-[12%]">Status</TableHead>
              <TableHead className="w-[10%]">Uploaded</TableHead>
              {canManage ? (
                <TableHead className="w-[6%]">
                  <span className="sr-only">Actions</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((doc) => {
              const meta = getEffectiveMeta(doc);
              return (
                <TableRow key={doc.id}>
                  <TableCell>
                    <DocumentName document={doc} onPreview={openPreview} />
                  </TableCell>
                  <TableCell>
                    <DocumentHierarchyCell
                      docType={meta.docType}
                      effectiveDate={meta.effectiveDate}
                      canManage={canManage}
                      docName={doc.name}
                      onEdit={() => openEditDetails(doc)}
                    />
                  </TableCell>
                  <TableCell className="tabular-nums">{formatBytes(doc.sizeBytes)}</TableCell>
                  <TableCell className="tabular-nums">
                    <PagesCell document={doc} />
                  </TableCell>
                  <TableCell>
                    <DocumentStatusBadge state={documentState(doc)} />
                  </TableCell>
                  <TableCell>{doc.uploadedLabel}</TableCell>
                  {canManage ? (
                    <TableCell className="text-right">
                      <DocumentRowActions
                        documentId={doc.id}
                        name={doc.name}
                        canRetry={doc.status === "error"}
                        onEditDetails={() => openEditDetails(doc)}
                      />
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Mobile: stacked Bold Buddy cards */}
      <Card className="gap-0 divide-y-[3px] divide-border p-0 md:hidden">
        {documents.map((doc) => {
          const { main, details } = pageSummary(doc);
          const meta = getEffectiveMeta(doc);
          return (
            <div key={doc.id} className="relative flex flex-col gap-1.5 px-4 py-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 text-base">
                  <DocumentName document={doc} onPreview={openPreview} />
                </div>
                {canManage ? (
                  <DocumentRowActions
                    documentId={doc.id}
                    name={doc.name}
                    canRetry={doc.status === "error"}
                    onEditDetails={() => openEditDetails(doc)}
                  />
                ) : null}
              </div>
              <dl className="mt-1 grid grid-cols-[84px_minmax(0,1fr)] gap-y-1.5 text-sm">
                <dt className="self-start pt-0.5 text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">
                  Type
                </dt>
                <dd>
                  <DocumentHierarchyCell
                    docType={meta.docType}
                    effectiveDate={meta.effectiveDate}
                    canManage={canManage}
                    docName={doc.name}
                    onEdit={() => openEditDetails(doc)}
                  />
                </dd>
                <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">Size</dt>
                <dd className="tabular-nums">{formatBytes(doc.sizeBytes)}</dd>
                <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">Pages</dt>
                <dd className="tabular-nums">
                  <span>{main}</span>
                  {details.length ? (
                    <span className="block text-xs text-muted-foreground">{details.join(" · ")}</span>
                  ) : null}
                </dd>
                <dt className="self-center text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">
                  Status
                </dt>
                <dd>
                  <DocumentStatusBadge state={documentState(doc)} />
                </dd>
                <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">Uploaded</dt>
                <dd>{doc.uploadedLabel}</dd>
              </dl>
            </div>
          );
        })}
      </Card>

      {/* Edit document details dialog */}
      <Dialog
        open={Boolean(editingDoc)}
        onOpenChange={(open) => {
          if (!open && !saving) setEditingDoc(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit document details</DialogTitle>
            <DialogDescription>
              <span className="font-extrabold text-foreground">{editingDoc?.name}</span>
              <span className="mt-1 block">
                Set the governing document type and effective date so Bud can tell when newer amendments override
                older rules.
              </span>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveMetadata} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="doc-type-select">Document type</Label>
              <Select value={draftType} onValueChange={setDraftType} disabled={saving}>
                <SelectTrigger id="doc-type-select" className="w-full">
                  <SelectValue placeholder="Choose a document type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_TYPE_VALUE}>Not set</SelectItem>
                  {DOCUMENT_TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {suggestedType && draftType === NONE_TYPE_VALUE ? (
                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-bold text-muted-foreground">
                  <Sparkles className="size-3.5 shrink-0 text-foreground" aria-hidden="true" />
                  <span>Looks like:</span>
                  <button
                    type="button"
                    onClick={() => setDraftType(suggestedType)}
                    className="cursor-pointer rounded-[6px] border-2 border-border bg-[var(--bb-yellow)] px-2 py-0.5 text-xs font-extrabold text-[#152232] bb-press-sm"
                  >
                    Use {DOCUMENT_TYPE_META[suggestedType].label}
                  </button>
                </div>
              ) : null}
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="doc-effective-date">Effective date (optional)</Label>
                {draftDate ? (
                  <button
                    type="button"
                    onClick={() => setDraftDate("")}
                    disabled={saving}
                    className="cursor-pointer text-xs font-extrabold text-muted-foreground underline underline-offset-2 hover:text-foreground disabled:opacity-50"
                  >
                    Clear date
                  </button>
                ) : null}
              </div>
              <Input
                id="doc-effective-date"
                type="date"
                value={draftDate}
                onChange={(event) => setDraftDate(event.target.value)}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                The recording, adoption, or effective date printed on the document.
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingDoc(null)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : null}
                {saving ? "Saving…" : "Save details"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Shared Bold Buddy PDF viewer drawer for library previews */}
      {previewDoc ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#152232]/55"
          role="dialog"
          aria-modal="true"
          aria-label={previewDoc.name}
          onClick={(event) => {
            if (event.target === event.currentTarget) closePreview();
          }}
        >
          <div className="h-full w-full border-l-[4px] border-border bg-secondary md:w-[min(860px,82vw)]">
            <PdfViewer
              documentId={previewDoc.id}
              title={previewDoc.name}
              initialPage={1}
              isMobile={isMobile}
              mobileBackLabel="Back to documents"
              onClose={closePreview}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
