/**
 * Inline citation labels the model writes, e.g. "[S2]", "[S1, S3]", or
 * occasionally annotated forms like "[S1, pdfPage 16]" / "[S2, p. 82; S3, p. 82]".
 */
const CITATION_GROUP =
  /\[(S\d+(?:\s*[,;]\s*(?:S\d+|(?:pdf\s*)?p(?:age|\.)?\s*\d+))*)\](?!\()/gi;

export const CITATION_HREF_PREFIX = "#cite-";

function extractGroupLabels(group: string) {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const match of group.matchAll(/\b(S\d+)\b/gi)) {
    const normalized = match[1].toUpperCase();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      labels.push(normalized);
    }
  }
  return labels;
}

/** Turns "[S1, S2]" (or "[S1, pdfPage 16]") into markdown links the chat renders as clickable markers. */
export function linkCitations(text: string) {
  return text.replace(CITATION_GROUP, (_match, group: string) =>
    extractGroupLabels(group)
      .map((label) => `[${label}](${CITATION_HREF_PREFIX}${label})`)
      .join("")
  );
}

/** Labels cited anywhere in the text, in order of first use. */
export function citedLabels(text: string) {
  const labels = new Set<string>();
  for (const match of text.matchAll(CITATION_GROUP)) {
    for (const label of extractGroupLabels(match[1])) labels.add(label);
  }
  return labels;
}

/** Source titles are "[S1] Name, p. 2"; returns "S1". */
export function sourceLabel(title: string | undefined) {
  return title?.match(/^\[(S\d+)\]/)?.[1] ?? null;
}
