import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const DEFAULT_PORTAL_BRAND_COLOR = "#4198CE";
export const PORTAL_SLUG_MIN_LENGTH = 3;
export const PORTAL_SLUG_MAX_LENGTH = 64;

const PORTAL_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const HEX_STRING_RE = /^[0-9a-fA-F]+$/;

const SCRYPT_PREFIX = "scrypt";
const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_SALT_BYTES = 16;
const SCRYPT_KEY_BYTES = 64;
const SCRYPT_MAX_N = 1 << 20;
const SCRYPT_MAX_R = 32;
const SCRYPT_MAX_P = 16;

/** Normalizes arbitrary community names or input strings into a clean portal URL slug. */
export function normalizePortalSlug(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, PORTAL_SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");
}

/** Validates that a portal slug is 3–64 lowercase alphanumeric chars with single internal hyphens. */
export function isValidPortalSlug(slug: string): boolean {
  if (typeof slug !== "string") return false;
  if (slug.length < PORTAL_SLUG_MIN_LENGTH || slug.length > PORTAL_SLUG_MAX_LENGTH) {
    return false;
  }
  return PORTAL_SLUG_RE.test(slug);
}

/** Hashes a resident portal passcode using Node's scrypt with a random 128-bit salt. */
export function hashPortalPasscode(passcode: string): string {
  if (typeof passcode !== "string" || passcode.length === 0) {
    throw new Error("Portal passcode must be a non-empty string.");
  }

  const salt = randomBytes(SCRYPT_SALT_BYTES);
  const derived = scryptSync(passcode, salt, SCRYPT_KEY_BYTES, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P
  });

  return [
    SCRYPT_PREFIX,
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("hex"),
    derived.toString("hex")
  ].join("$");
}

type ParsedPasscodeHash = {
  N: number;
  r: number;
  p: number;
  salt: Buffer;
  expected: Buffer;
};

function parseStoredPasscodeHash(
  passcode: string,
  storedHash: string | null | undefined
): ParsedPasscodeHash | null {
  if (
    typeof passcode !== "string" ||
    passcode.length === 0 ||
    typeof storedHash !== "string" ||
    storedHash.length === 0
  ) {
    return null;
  }

  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== SCRYPT_PREFIX) {
    return null;
  }

  const [, nRaw, rRaw, pRaw, saltHex, hashHex] = parts;
  const N = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);

  if (
    !Number.isInteger(N) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    N < 1024 ||
    N > SCRYPT_MAX_N ||
    (N & (N - 1)) !== 0 ||
    r < 1 ||
    r > SCRYPT_MAX_R ||
    p < 1 ||
    p > SCRYPT_MAX_P
  ) {
    return null;
  }

  if (
    saltHex.length === 0 ||
    saltHex.length % 2 !== 0 ||
    hashHex.length === 0 ||
    hashHex.length % 2 !== 0 ||
    !HEX_STRING_RE.test(saltHex) ||
    !HEX_STRING_RE.test(hashHex)
  ) {
    return null;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (salt.length === 0 || expected.length === 0) {
    return null;
  }

  return { N, r, p, salt, expected };
}

/** Verifies a candidate passcode against a stored scrypt hash in constant time. */
export function verifyPortalPasscode(
  passcode: string,
  storedHash: string | null | undefined
): boolean {
  const parsed = parseStoredPasscodeHash(passcode, storedHash);
  if (!parsed) return false;

  try {
    const derived = scryptSync(passcode, parsed.salt, parsed.expected.length, {
      N: parsed.N,
      r: parsed.r,
      p: parsed.p
    });
    return derived.length === parsed.expected.length && timingSafeEqual(derived, parsed.expected);
  } catch {
    return false;
  }
}

/** Verifies a candidate passcode asynchronously so passcode bursts do not block the event loop. */
export async function verifyPortalPasscodeAsync(
  passcode: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  const parsed = parseStoredPasscodeHash(passcode, storedHash);
  if (!parsed) return false;

  try {
    const derived = await new Promise<Buffer>((resolve, reject) => {
      scrypt(
        passcode,
        parsed.salt,
        parsed.expected.length,
        { N: parsed.N, r: parsed.r, p: parsed.p },
        (error, derivedKey) => {
          if (error) reject(error);
          else resolve(derivedKey);
        }
      );
    });
    return derived.length === parsed.expected.length && timingSafeEqual(derived, parsed.expected);
  } catch {
    return false;
  }
}

/** Validates a strict 6-digit hex color code (#RRGGBB). */
export function isSafeHexColor(value: string): boolean {
  return typeof value === "string" && HEX_COLOR_RE.test(value);
}

/** Returns an uppercased valid 6-digit hex color or the default HOA Bud blue (#4198CE). */
export function resolvePortalBrandColor(value: string | null | undefined): string {
  if (typeof value !== "string") return DEFAULT_PORTAL_BRAND_COLOR;
  const trimmed = value.trim();
  return isSafeHexColor(trimmed) ? trimmed.toUpperCase() : DEFAULT_PORTAL_BRAND_COLOR;
}

export const portalSettingsUpdateSchema = z.object({
  enabled: z.boolean().optional(),
  slug: z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (value.length === 0) return null;
      const normalized = normalizePortalSlug(value);
      if (!isValidPortalSlug(normalized)) {
        ctx.addIssue({
          code: "custom",
          message: "Portal slug must be 3–64 lowercase letters, numbers, or hyphens."
        });
        return z.NEVER;
      }
      return normalized;
    })
    .nullable()
    .optional(),
  passcode: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || (value.length >= 4 && value.length <= 64), {
      message: "Passcode must be between 4 and 64 characters."
    })
    .nullable()
    .optional(),
  brandColor: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || isSafeHexColor(value), {
      message: "Brand color must be a valid 6-digit hex code like #4198CE."
    })
    .transform((value) => (value.length > 0 ? value.toUpperCase() : null))
    .nullable()
    .optional(),
  welcome: z
    .string()
    .trim()
    .max(500, "Welcome message must be 500 characters or fewer.")
    .transform((value) => (value.length > 0 ? value : null))
    .nullable()
    .optional(),
  showBranding: z.boolean().optional()
});

export type PortalSettingsUpdateInput = z.infer<typeof portalSettingsUpdateSchema>;

export const residentAskSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Please enter a question of at least 3 characters.")
    .max(1000, "Questions must be 1,000 characters or fewer."),
  passcode: z.string().max(128).optional()
});

export type ResidentAskInput = z.infer<typeof residentAskSchema>;

export const residentEscalateSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Please enter your question.")
    .max(2000, "Questions must be 2,000 characters or fewer."),
  senderName: z
    .string()
    .trim()
    .max(120, "Name must be 120 characters or fewer.")
    .nullable()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  senderContact: z
    .string()
    .trim()
    .min(3, "Please enter an email address or phone number so management can reply.")
    .max(200, "Contact info must be 200 characters or fewer."),
  passcode: z.string().max(128).optional()
});

export type ResidentEscalateInput = z.infer<typeof residentEscalateSchema>;

/** Builds a safe, responsive iframe embed snippet for a community's resident portal. */
export function buildPortalEmbedSnippet(origin: string, slug: string): string {
  const safeSlug = normalizePortalSlug(slug);
  if (!isValidPortalSlug(safeSlug)) {
    throw new Error("Portal slug must be 3–64 lowercase letters, numbers, or hyphens.");
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin.trim());
  } catch {
    throw new Error("Origin must be a valid http or https URL.");
  }

  if (parsedOrigin.protocol !== "http:" && parsedOrigin.protocol !== "https:") {
    throw new Error("Origin must use http or https.");
  }

  const src = `${parsedOrigin.origin}/c/${encodeURIComponent(safeSlug)}?embed=1`;
  return `<iframe src="${src}" title="Resident Q&A Portal" style="width:100%;min-height:640px;border:0;border-radius:16px;" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}
