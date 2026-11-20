export const DOCUMENTS_BUCKET = "hoa-documents";

/** Matches the bucket's file_size_limit in the initial migration. */
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export function sanitizeFileName(name: string) {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return (cleaned || "document.pdf").slice(0, 140);
}

/**
 * Storage paths start with the org id: storage RLS policies authorize by the
 * first folder segment.
 */
export function documentStoragePath({
  orgId,
  propertyId,
  documentId,
  fileName
}: {
  orgId: string;
  propertyId: string;
  documentId: string;
  fileName: string;
}) {
  return `${orgId}/${propertyId}/${documentId}/${sanitizeFileName(fileName)}`;
}

export function isPdfUpload(fileName: string, mimeType: string | null | undefined) {
  return mimeType === "application/pdf" || fileName.toLowerCase().endsWith(".pdf");
}
