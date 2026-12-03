import type { ChildNode } from "postcss";

import type { SourceSpan } from "./model-types.ts";

/** Reads a PostCSS node's one-based source span when available. */
export const spanOf = (node: ChildNode): SourceSpan | undefined => {
  const { source } = node;
  if (!source?.start) return undefined;
  const end = source.end ?? source.start;
  return {
    start: { line: source.start.line, column: source.start.column },
    end: { line: end.line, column: end.column },
  };
};
