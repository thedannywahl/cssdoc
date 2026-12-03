import { LINE_ENDING as REGEX_LINE_ENDING } from "@cssdoc/regex";

import type { LspPosition } from "./service-types.ts";

/** Returns a required named capture or throws when it did not participate. */
export function requiredCapture(value: string | undefined): string {
  if (value === undefined) {
    throw new Error("A required language-service regex capture did not participate");
  }
  return value;
}

/** Converts a document offset into a zero-based LSP position. */
export function positionAt(text: string, offset: number): LspPosition {
  const LINE_ENDING: RegExp = new RegExp(REGEX_LINE_ENDING, "gu");
  const upto = text.slice(0, offset).split(LINE_ENDING);
  return { line: upto.length - 1, character: upto.at(-1)!.length };
}
