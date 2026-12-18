import { ALPHA, ALPHANUMERIC_EXTENDED, DOT, TOKEN_REF_NUMBER } from "@cssdoc/regex";

/** A TextMate pattern used inside a reference header context. */
interface ReferenceHeaderPattern {
  include?: string;
  match?: string;
  captures?: Record<string, { name: string }>;
}

/** Builds the TextMate subject patterns for numeric and named references. */
export function referenceHeaderPatterns(): ReferenceHeaderPattern[] {
  const namedReferenceId = `${ALPHA.source}(?:${ALPHANUMERIC_EXTENDED.source}|${DOT.source})*`;

  return [
    { include: "#inline-code" },
    { include: "#header-metadata" },
    {
      match: `(${TOKEN_REF_NUMBER.source})|(${namedReferenceId})`,
      captures: {
        "1": { name: "constant.numeric.cssdoc" },
        "2": { name: "variable.parameter.cssdoc" },
      },
    },
  ];
}
