"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DocumentRowActions } from "./document-row-actions";
import { DocumentStatusBadge } from "./document-status-badge";
import { documentState, formatBytes, type LibraryDocument } from "./types";

function DocumentName({
  document,
  onPreview
}: {
  document: LibraryDocument;
  onPreview?: (doc: LibraryDocument) => void;
}) {
  if (document.status !== "ready") {
    return <b className="block truncate font-extrabold">{document.name}</b>;
  }
  if (onPreview) {
    return (
      <button
        type="button"
        onClick={() => onPreview(document)}
        className="block max-w-full cursor-pointer truncate text-left font-extrabold underline decoration-2 underline-offset-3 hover:opacity-80"
        title={`Preview ${document.name}`}
      >
        {document.name}
      </button>
    );
  }
  return (
    <a
      href={`/api/documents/${document.id}/view`}
      target="_blank"
      rel="noopener noreferrer"
      className="block max-w-full truncate font-extrabold underline decoration-2 underline-offset-3 hover:opacity-80"
      title={`Open ${document.name}`}
    >
      {document.name}
    </a>
  );
}

function pageSummary(document: LibraryDocument) {
  if (document.status !== "ready" || document.totalPages === null) return { main: "—", details: [] as string[] };
  const details: string[] = [];
  if (document.ocrPages) details.push(`${document.ocrPages} via OCR`);
  if (document.unreadablePages) details.push(`${document.unreadablePages} unreadable`);
  return {
    main: `${document.totalPages} ${document.totalPages === 1 ? "page" : "pages"}`,
    details
  };
}

function PagesCell({ document }: { document: LibraryDocument }) {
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
  initialPreviewId,
  onPreviewDocument
}: {
  documents: LibraryDocument[];
  canManage: boolean;
  initialPreviewId?: string;
  onPreviewDocument?: (doc: LibraryDocument) => void;
}) {
  // Placeholder hook until Step 5 wires the shared PDF viewer modal/drawer here.
  const [selectedId] = useState<string | null>(initialPreviewId ?? null);
  void selectedId;

  return (
    <>
      {/* Desktop: Bold Buddy table */}
      <Card className="hidden gap-0 p-0 md:block">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[38%]">Name</TableHead>
              <TableHead className="w-[11%]">Size</TableHead>
              <TableHead className="w-[17%]">Pages</TableHead>
              <TableHead className="w-[14%]">Status</TableHead>
              <TableHead className="w-[13%]">Uploaded</TableHead>
              {canManage ? (
                <TableHead className="w-[7%]">
                  <span className="sr-only">Actions</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((document) => (
              <TableRow key={document.id}>
                <TableCell>
                  <DocumentName document={document} onPreview={onPreviewDocument} />
                </TableCell>
                <TableCell className="tabular-nums">{formatBytes(document.sizeBytes)}</TableCell>
                <TableCell className="tabular-nums">
                  <PagesCell document={document} />
                </TableCell>
                <TableCell>
                  <DocumentStatusBadge state={documentState(document)} />
                </TableCell>
                <TableCell>{document.uploadedLabel}</TableCell>
                {canManage ? (
                  <TableCell className="text-right">
                    <DocumentRowActions
                      documentId={document.id}
                      name={document.name}
                      canRetry={document.status === "error"}
                    />
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Mobile: stacked Bold Buddy cards */}
      <Card className="gap-0 divide-y-[3px] divide-border p-0 md:hidden">
        {documents.map((document) => {
          const { main, details } = pageSummary(document);
          return (
            <div key={document.id} className="relative flex flex-col gap-1.5 px-4 py-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 text-base">
                  <DocumentName document={document} onPreview={onPreviewDocument} />
                </div>
                {canManage ? (
                  <DocumentRowActions
                    documentId={document.id}
                    name={document.name}
                    canRetry={document.status === "error"}
                  />
                ) : null}
              </div>
              <dl className="mt-1 grid grid-cols-[84px_minmax(0,1fr)] gap-y-1 text-sm">
                <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">Size</dt>
                <dd className="tabular-nums">{formatBytes(document.sizeBytes)}</dd>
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
                  <DocumentStatusBadge state={documentState(document)} />
                </dd>
                <dt className="text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">Uploaded</dt>
                <dd>{document.uploadedLabel}</dd>
              </dl>
            </div>
          );
        })}
      </Card>
    </>
  );
}
