"use client";

import { FileText } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DocumentRowActions } from "./document-row-actions";
import { DocumentStatusBadge } from "./document-status-badge";
import { documentState, formatBytes, type LibraryDocument } from "./types";

function DocumentName({ document }: { document: LibraryDocument }) {
  const content = (
    <>
      <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="truncate">{document.name}</span>
    </>
  );
  if (document.status !== "ready") {
    return <span className="flex min-w-0 items-center gap-2 font-medium">{content}</span>;
  }
  return (
    <a
      href={`/api/documents/${document.id}/view`}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-w-0 items-center gap-2 rounded-sm font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      title={`Open ${document.name} in a new tab`}
    >
      {content}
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
      <div className={main === "—" ? "text-muted-foreground" : undefined}>{main}</div>
      {details.length ? (
        <div
          className="mt-0.5 text-xs text-muted-foreground"
          title={document.unreadablePages ? "Unreadable pages were skipped and cannot be cited." : undefined}
        >
          {details.join(" · ")}
        </div>
      ) : null}
    </div>
  );
}

export function DocumentLibrary({ documents, canManage }: { documents: LibraryDocument[]; canManage: boolean }) {
  return (
    <>
      {/* Desktop: table */}
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[40%] pl-4">Name</TableHead>
              <TableHead className="w-[10%]">Size</TableHead>
              <TableHead className="w-[15%]">Pages</TableHead>
              <TableHead className="w-[17%]">Status</TableHead>
              <TableHead className="w-[12%]">Uploaded</TableHead>
              {canManage ? (
                <TableHead className="w-[6%] pr-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((document) => (
              <TableRow key={document.id}>
                <TableCell className="pl-4">
                  <DocumentName document={document} />
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">{formatBytes(document.sizeBytes)}</TableCell>
                <TableCell className="tabular-nums">
                  <PagesCell document={document} />
                </TableCell>
                <TableCell>
                  <DocumentStatusBadge state={documentState(document)} />
                </TableCell>
                <TableCell className="text-muted-foreground">{document.uploadedLabel}</TableCell>
                {canManage ? (
                  <TableCell className="pr-4 text-right">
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
      </div>

      {/* Mobile: cards */}
      <ul className="flex flex-col gap-2 md:hidden">
        {documents.map((document) => {
          const { main, details } = pageSummary(document);
          return (
            <li key={document.id} className="rounded-xl border bg-card p-3">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1 text-sm">
                  <DocumentName document={document} />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[formatBytes(document.sizeBytes), main === "—" ? null : main, ...details, document.uploadedLabel]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {canManage ? (
                  <DocumentRowActions
                    documentId={document.id}
                    name={document.name}
                    canRetry={document.status === "error"}
                  />
                ) : null}
              </div>
              <div className="mt-2">
                <DocumentStatusBadge state={documentState(document)} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
