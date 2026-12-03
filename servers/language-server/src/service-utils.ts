import type { SourceSpan } from "@cssdoc/index";
import { LINE_ENDING as REGEX_LINE_ENDING } from "@cssdoc/regex";

import type { LspPosition, LspRange } from "./service-types.ts";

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

/** Builds an LSP range from document offsets. */
export function rangeOf(text: string, start: number, end: number): LspRange {
  return { start: positionAt(text, start), end: positionAt(text, end) };
}

/** Builds a one-based source span from document offsets. */
export function spanFromOffsets(text: string, start: number, end: number): SourceSpan {
  const s = positionAt(text, start);
  const e = positionAt(text, end);
  return {
    start: { line: s.line + 1, column: s.character + 1 },
    end: { line: e.line + 1, column: e.character + 1 },
  };
}
