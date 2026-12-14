/** Inline citation labels the model writes, e.g. "[S2]" or "[S1, S3]". */
const CITATION_GROUP = /\[(S\d+(?:\s*[,;]\s*S\d+)*)\](?!\()/g;

export const CITATION_HREF_PREFIX = "#cite-";

/** Turns "[S1, S2]" into markdown links the chat renders as clickable markers. */
export function linkCitations(text: string) {
  return text.replace(CITATION_GROUP, (_match, group: string) =>
    group
      .split(/\s*[,;]\s*/)
      .map((label) => `[${label}](${CITATION_HREF_PREFIX}${label})`)
      .join("")
  );
}

/** Labels cited anywhere in the text, in order of first use. */
export function citedLabels(text: string) {
  const labels = new Set<string>();
  for (const match of text.matchAll(CITATION_GROUP)) {
    for (const label of match[1].split(/\s*[,;]\s*/)) labels.add(label);
  }
  return labels;
}

/** Source titles are "[S1] Name, p. 2"; returns "S1". */
export function sourceLabel(title: string | undefined) {
  return title?.match(/^\[(S\d+)\]/)?.[1] ?? null;
}
