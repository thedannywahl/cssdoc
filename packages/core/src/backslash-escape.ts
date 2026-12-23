import { BACKSLASH_CHAR } from "@cssdoc/regex";

/** Whether the character at an offset follows an odd run of backslashes. */
export function isBackslashEscaped(text: string, offset: number): boolean {
  let count = 0;
  for (let index = offset - 1; index >= 0 && text[index] === BACKSLASH_CHAR; index--) count++;
  return count % 2 !== 0;
}
