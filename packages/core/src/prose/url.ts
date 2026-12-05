import { BACKSLASH_CHAR, FORWARD_SLASH_CHAR } from "@cssdoc/regex";

/** Rejects empty, padded, protocol-relative, and backslash-containing destinations. */
function hasUnsafeUrlShape(value: string): boolean {
  return (
    !value ||
    value !== value.trim() ||
    value.startsWith(FORWARD_SLASH_CHAR.repeat(2)) ||
    value.includes(BACKSLASH_CHAR)
  );
}

/** Detects C0, DEL, and C1 control characters in public input strings. */
export function hasControlCharacters(value: string): boolean {
  for (const char of value) {
    const codePoint = char.codePointAt(0)!;
    if (codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f)) return true;
  }
  return false;
}

/** Allows web URLs and, for links only, mailto destinations. */
function isAllowedProtocol(protocol: string, image: boolean): boolean {
  return protocol === "https:" || protocol === "http:" || (!image && protocol === "mailto:");
}

/**
 * Check whether a decoded Markdown destination is safe for public output.
 *
 * @param value - The decoded destination.
 * @param image - Restrict images to relative or HTTP(S) destinations.
 * @returns Whether the destination is allowed.
 */
export function safeProseUrl(value: string, image = false): boolean {
  if (hasUnsafeUrlShape(value) || hasControlCharacters(value)) return false;
  try {
    return isAllowedProtocol(new URL(value, "https://cssdoc.invalid/").protocol, image);
  } catch (error) {
    if (error instanceof TypeError) return false;
    throw error;
  }
}
