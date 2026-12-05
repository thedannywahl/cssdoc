import { BACKTICK_CHAR } from "@cssdoc/regex";

/** Wraps text in a code fence longer than any backtick run in the text. */
export function fencedBlock(language: string, text: string): string[] {
  let longest = 2;
  let run = 0;
  for (const char of text) {
    run = char === BACKTICK_CHAR ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const fence = BACKTICK_CHAR.repeat(longest + 1);
  return [`${fence}${language}`, text, fence];
}
