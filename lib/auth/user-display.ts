type UserWithMetadata = {
  user_metadata?: Record<string, unknown> | null;
};

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function extractAlphanumeric(token: string): string {
  return token.match(/[\p{L}\p{N}]/gu)?.join("") ?? "";
}

function firstChar(value: string): string {
  return Array.from(value)[0] ?? "";
}

function firstTwoChars(value: string): string {
  return Array.from(value).slice(0, 2).join("");
}

/**
 * Extracts a human display name from Supabase user metadata across common
 * OAuth providers (Google, Apple, Microsoft/Azure, Facebook) and email signups.
 */
export function getUserDisplayName(user: UserWithMetadata | null | undefined): string | null {
  const meta = user?.user_metadata;
  if (!meta) return null;

  const fullName = nonEmptyString(meta.full_name);
  if (fullName) return fullName;

  const name = nonEmptyString(meta.name);
  if (name) return name;

  const givenName = nonEmptyString(meta.given_name);
  const familyName = nonEmptyString(meta.family_name);
  const combined = [givenName, familyName].filter((part): part is string => part !== null).join(" ");
  return combined.length > 0 ? combined : null;
}

function parseSafeAvatarUrl(value: unknown): string | null {
  const candidate = nonEmptyString(value);
  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extracts a safe http(s) profile photo URL from Supabase user metadata.
 * Rejects non-http(s) protocols such as `javascript:` or `data:`.
 */
export function getUserAvatarUrl(user: UserWithMetadata | null | undefined): string | null {
  const meta = user?.user_metadata;
  if (!meta) return null;

  return parseSafeAvatarUrl(meta.avatar_url) ?? parseSafeAvatarUrl(meta.picture);
}

/**
 * Computes compact uppercase initials (typically 2 letters, e.g. "CJ") from a
 * display name, falling back to the email local part, and finally "U".
 */
export function getUserInitials(
  displayName: string | null | undefined,
  email: string | null | undefined
): string {
  const trimmedName = nonEmptyString(displayName);
  if (trimmedName) {
    const words = trimmedName
      .split(/\s+/)
      .map(extractAlphanumeric)
      .filter((word) => word.length > 0);

    if (words.length >= 2) {
      return `${firstChar(words[0])}${firstChar(words[words.length - 1])}`.toUpperCase();
    }
    if (words.length === 1) {
      return firstTwoChars(words[0]).toUpperCase();
    }
  }

  const trimmedEmail = nonEmptyString(email);
  if (trimmedEmail) {
    const localPart = trimmedEmail.split("@")[0] ?? "";
    const segments = localPart
      .split(/[._+-]+/)
      .map(extractAlphanumeric)
      .filter((segment) => segment.length > 0);

    if (segments.length >= 2) {
      return `${firstChar(segments[0])}${firstChar(segments[segments.length - 1])}`.toUpperCase();
    }
    if (segments.length === 1) {
      return firstTwoChars(segments[0]).toUpperCase();
    }
  }

  return "U";
}
