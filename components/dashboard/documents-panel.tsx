import { deleteDocument, retryDocumentIngestion } from "@/app/dashboard/actions";
import { AutoRefresh } from "@/components/dashboard/auto-refresh";
import { DocumentUpload } from "@/components/document-upload";
import type { DocumentRow, Property } from "@/lib/dashboard/data";

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusDetail(document: DocumentRow) {
  const job = document.latestJob;
  if (document.status === "processing" && job) {
    if (job.status === "pending" && job.attempts > 0) {
      return `Retrying (attempt ${job.attempts + 1} of ${job.maxAttempts})`;
    }
    return job.status === "running" ? "Reading and indexing pages" : "Queued";
  }
  if (document.status === "ready") {
    const ocrPages = Number(document.metadata.ocr_pages ?? 0);
    const unreadable = Number(document.metadata.unreadable_pages ?? 0);
    const parts = [`${document.chunkCount} passages`];
    if (ocrPages) parts.push(`${ocrPages} pages via OCR`);
    if (unreadable) parts.push(`${unreadable} scanned pages skipped (OCR off)`);
    return parts.join(" · ");
  }
  return null;
}

export function DocumentsPanel({
  property,
  documents,
  canManage
}: {
  property: Property;
  documents: DocumentRow[];
  canManage: boolean;
}) {
  const isIndexing = documents.some((document) => document.status === "processing");

  return (
    <div className="panel">
      <AutoRefresh active={isIndexing} />
      <div className="panel-header">
        <div>
          <h2>{property.name}</h2>
          <p className="muted">
            {canManage
              ? "Upload CC&Rs, bylaws, rules, and amendments to build a searchable, citation-ready index."
              : "Documents your workspace has indexed for this property."}
          </p>
        </div>
      </div>

      {canManage ? <DocumentUpload propertyId={property.id} /> : null}

      <table className="table">
        <thead>
          <tr>
            <th>Document</th>
            <th>Status</th>
            <th>Details</th>
            <th>Uploaded</th>
            {canManage ? <th>Actions</th> : null}
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => {
            const error = document.errorMessage ?? document.latestJob?.errorMessage;
            const detail = statusDetail(document);
            return (
              <tr key={document.id}>
                <td>
                  {document.status === "ready" ? (
                    <a href={`/api/documents/${document.id}/view`} target="_blank" rel="noopener">
                      {document.name}
                    </a>
                  ) : (
                    document.name
                  )}
                  <div className="muted">{formatBytes(document.sizeBytes)}</div>
                </td>
                <td>
                  <span className={`status-pill ${document.status}`}>{document.status}</span>
                </td>
                <td>
                  {document.status === "error" && error ? (
                    <span className="error-text">{error}</span>
                  ) : detail ? (
                    <span className="muted">{detail}</span>
                  ) : (
                    <span className="muted">-</span>
                  )}
                </td>
                <td>{new Date(document.createdAt).toLocaleDateString()}</td>
                {canManage ? (
                  <td>
                    <div className="inline-form">
                      {document.status === "error" ? (
                        <form action={retryDocumentIngestion}>
                          <input name="documentId" type="hidden" value={document.id} />
                          <button className="button secondary" type="submit">
                            Retry
                          </button>
                        </form>
                      ) : null}
                      {document.status !== "processing" ? (
                        <form action={deleteDocument}>
                          <input name="documentId" type="hidden" value={document.id} />
                          <button className="button ghost" type="submit">
                            Delete
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </td>
                ) : null}
              </tr>
            );
          })}
          {!documents.length ? (
            <tr>
              <td className="muted" colSpan={canManage ? 5 : 4}>
                No documents indexed yet.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
