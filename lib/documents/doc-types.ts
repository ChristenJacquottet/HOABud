export const DOCUMENT_TYPES = [
  "amendment",
  "declaration",
  "bylaws",
  "rules",
  "policy",
  "minutes",
  "other"
] as const;

export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export type DocumentTypeMeta = {
  value: DocumentType;
  label: string;
  shortLabel: string;
  description: string;
  /** Lower number = higher legal precedence in typical HOA document hierarchies. */
  hierarchyRank: number;
  /** Bold Buddy badge classes (strictly palette tokens, never red). */
  badgeClassName: string;
};

export const DOCUMENT_TYPE_META: Record<DocumentType, DocumentTypeMeta> = {
  amendment: {
    value: "amendment",
    label: "Amendment",
    shortLabel: "Amendment",
    description: "Recorded or adopted amendment that updates earlier governing documents.",
    hierarchyRank: 1,
    badgeClassName: "bg-[var(--bb-yellow)] text-[#152232]"
  },
  declaration: {
    value: "declaration",
    label: "CC&Rs / Declaration",
    shortLabel: "CC&Rs",
    description: "Covenants, Conditions & Restrictions or Master Deed establishing property rules.",
    hierarchyRank: 2,
    badgeClassName: "bg-[var(--bb-blue)] text-[#152232]"
  },
  bylaws: {
    value: "bylaws",
    label: "Bylaws",
    shortLabel: "Bylaws",
    description: "Association governance, board powers, meetings, voting, and quorum rules.",
    hierarchyRank: 3,
    badgeClassName: "bg-[var(--bb-green)] text-[#152232]"
  },
  rules: {
    value: "rules",
    label: "Rules & Regulations",
    shortLabel: "Rules",
    description: "Community rules, architectural guidelines, parking, pets, and amenity rules.",
    hierarchyRank: 4,
    badgeClassName: "bg-card text-card-foreground"
  },
  policy: {
    value: "policy",
    label: "Policy / Resolution",
    shortLabel: "Policy",
    description: "Board policies, fine schedules, collection or enforcement resolutions.",
    hierarchyRank: 5,
    badgeClassName: "bg-secondary text-secondary-foreground"
  },
  minutes: {
    value: "minutes",
    label: "Board Minutes",
    shortLabel: "Minutes",
    description: "Approved board or annual meeting minutes.",
    hierarchyRank: 6,
    badgeClassName: "bg-muted text-foreground"
  },
  other: {
    value: "other",
    label: "Other",
    shortLabel: "Other",
    description: "Supporting association document or reference packet.",
    hierarchyRank: 7,
    badgeClassName: "bg-card text-muted-foreground"
  }
};

/** Ordered options for dropdown selectors (legal hierarchy order). */
export const DOCUMENT_TYPE_OPTIONS: readonly DocumentTypeMeta[] = DOCUMENT_TYPES.map(
  (type) => DOCUMENT_TYPE_META[type]
);

/**
 * Helper shape for the new `documents` columns before `database.types.ts` is
 * regenerated after running the migration.
 */
export type DocumentHierarchyColumns = {
  doc_type: DocumentType | null;
  effective_date: string | null;
};

export type DocumentHierarchyRow = {
  id: string;
  doc_type: string | null;
  effective_date: string | null;
};

const DOCUMENT_TYPE_SET = new Set<string>(DOCUMENT_TYPES);

export function isDocumentType(value: unknown): value is DocumentType {
  return typeof value === "string" && DOCUMENT_TYPE_SET.has(value);
}

export function parseDocumentType(value: unknown): DocumentType | null {
  return isDocumentType(value) ? value : null;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Validates a YYYY-MM-DD calendar date (rejects impossible dates like 2024-02-30). */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const effectiveDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC"
});

/** Formats a YYYY-MM-DD effective date without local-timezone day shifting. */
export function formatEffectiveDate(isoDate: string | null | undefined): string | null {
  if (!isoDate || !isValidIsoDate(isoDate)) return null;
  const [year, month, day] = isoDate.split("-").map(Number);
  return effectiveDateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Best-effort document type guess from a filename. Checks higher-specificity
 * signals first (e.g. "First Amendment to CC&Rs.pdf" -> "amendment").
 * Returns null when the filename does not clearly match a governing doc type.
 */
export function inferDocumentTypeFromFilename(name: string): DocumentType | null {
  const normalized = name
    .replace(/\.pdf$/i, "")
    .replace(/[_\-.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (!normalized) return null;

  // Amendments / addenda / supplements take priority over the target doc they amend.
  // Note: "Amended and Restated Declaration" intentionally falls through to declaration.
  if (
    /\b(amendments?|addend(?:um|a)|supplements?|supplemental\s+declaration|modifications?|codicil)\b/.test(
      normalized
    ) ||
    /\b(?:1st|2nd|3rd|4th|5th|first|second|third|fourth|fifth)\s+amend\b/.test(normalized)
  ) {
    return "amendment";
  }

  // CC&Rs / Declaration / Covenants / Master Deed
  if (
    /\b(cc&rs?|ccrs?|cc\s+and\s+rs?|cc\s*&\s*r|c\s+c\s+r|covenants?|declarations?|master\s+deed|deed\s+restrictions?|conditions\s+and\s+restrictions)\b/.test(
      normalized
    )
  ) {
    return "declaration";
  }

  // Bylaws
  if (/\bby\s*laws?\b/.test(normalized)) {
    return "bylaws";
  }

  // Rules & Regulations / Guidelines
  if (
    /\b(rules?\s*(?:&|and)\s*reg(?:ulation)?s?|house\s+rules?|community\s+rules?|pool\s+rules?|parking\s+rules?|pet\s+rules?|rules?\s+handbook|architectural\s+guidelines?|arc\s+guidelines?|design\s+guidelines?|regulations?|\brules\b)\b/.test(
      normalized
    )
  ) {
    return "rules";
  }

  // Policies / Resolutions / Fine schedules
  if (
    /\b(polic(?:y|ies)|resolutions?|fine\s+schedule|enforcement\s+schedule|collection\s+schedule|charters?|procedures?)\b/.test(
      normalized
    )
  ) {
    return "policy";
  }

  // Board / Annual Meeting Minutes
  if (/\b(minutes?|board\s+meeting|annual\s+meeting)\b/.test(normalized)) {
    return "minutes";
  }

  return null;
}
