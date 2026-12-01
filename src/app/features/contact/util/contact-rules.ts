/**
 * The validation rules for the six fields: allowlist patterns and length limits.
 *
 * Allowlist patterns: each says what a valid value looks like, and everything else is rejected.
 * They test canonicalised values (see canonicalize-text.ts). Every pattern is a single character
 * class repeated once, so matching time is linear: no catastrophic backtracking (ReDoS).
 */

/** Letters in any language, then letters, combining marks, spaces, hyphens, ' and ’. */
export const NAME_PATTERN = /^\p{L}[\p{L}\p{M}'’ -]*$/u;

/** As names, plus "." for names like "St. Petersburg". */
export const CITY_PATTERN = /^\p{L}[\p{L}\p{M}'’. -]*$/u;

/** Finnish postal code: exactly five ASCII digits. A text input, so 00100 keeps its zeros. */
export const POSTAL_CODE_PATTERN = /^[0-9]{5}$/;

/**
 * Pragmatic email check, stricter than Angular's built-in `email` validator (which accepts
 * "a@b"): one @, no spaces or angle brackets, dot-separated domain labels, a TLD of 2+ letters.
 */
export const EMAIL_PATTERN =
  /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:".]+(?:\.[^\s@<>()[\]\\,;:".]+)*\.[A-Za-z]{2,}$/;

/**
 * Not allowed in the message: angle brackets, control characters other than line feed and tab,
 * and Unicode bidi overrides and isolates (which can make text display differently from what it
 * contains, e.g. "evil‮txt.exe"). Emoji and other symbols are fine.
 */
export const FORBIDDEN_IN_MESSAGE = /[<>‪-‮⁦-⁩]|[^\P{Cc}\n\t]/u;

/** Maximum lengths, as the maxlength attribute and as the schema's .max() check. */
export const FIELD_LIMITS = {
  firstName: 50,
  lastName: 50,
  city: 85,
  postalCode: 5,
  email: 254,
  message: 1000,
} as const;
