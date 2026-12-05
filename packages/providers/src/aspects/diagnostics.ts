import type { SourceSpan } from "@cssdoc/index";
import { ASTERISK_CHAR } from "@cssdoc/regex";

import type { Diagnostic } from "../types.ts";

/** Creates a diagnostic with warning severity. */
export const warn = (d: Omit<Diagnostic, "severity">): Diagnostic => ({
  ...d,
  severity: "warning",
});

/** Builds an insertion edit for a missing documentation line. */
export const scaffoldDocLine = (
  commentSpan: SourceSpan | undefined,
  line: string,
): Diagnostic["fix"] => {
  if (!commentSpan) return undefined;
  const column = Math.max(1, commentSpan.start.column);
  const indentation = " ".repeat(column - 1);
  const position = { line: commentSpan.end.line, column: 1 };
  return {
    edits: [
      {
        span: { start: position, end: position },
        text: `${indentation} ${ASTERISK_CHAR} ${line}\n`,
      },
    ],
  };
};
