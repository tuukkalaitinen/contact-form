/**
 * Single-line fields: compose characters (NFC, so "ä" typed two ways is the same), collapse any
 * run of whitespace (including tabs and pasted line breaks) to one space, and trim.
 */
export function canonicalizeSingleLine(value: string): string {
  return value.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** The message: NFC and unified line endings, trimmed at the ends. Line breaks are kept. */
export function canonicalizeMultiLine(value: string): string {
  return value.normalize('NFC').replace(/\r\n?/g, '\n').trim();
}
