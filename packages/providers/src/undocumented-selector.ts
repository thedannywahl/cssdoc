import { sourcePositionAt } from "@cssdoc/index";

import { diagnosticSeverity } from "./diagnostic-severity.ts";
import type { Diagnostic, RuleSeverities } from "./types.ts";

/** Host evidence for a reference to an undocumented local component template. */
export interface UndocumentedSelectorReference {
  /** Local name of the referenced component template. */
  name: string;
  /** Inclusive UTF-16 source offset. */
  start: number;
  /** Exclusive UTF-16 source offset. */
  end: number;
}

/** Convert parser-independent host evidence into severity-aware authoring diagnostics. */
export function checkUndocumentedSelectorReferences(
  source: string,
  references: readonly UndocumentedSelectorReference[],
  severities: RuleSeverities,
): Diagnostic[] {
  const severity = severities["undocumented-template-selector"];
  if (severity === "off") return [];
  return references.map(({ name, start, end }) => {
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      end <= start ||
      end > source.length
    ) {
      throw new TypeError("Undocumented selector references must have valid source ranges.");
    }
    return {
      aspect: "record",
      rule: "undocumented-template-selector",
      message: `Component template "${name}" used as a selector has no documentation record.`,
      span: {
        start: sourcePositionAt(source, start, { line: 1, column: 1 }),
        end: sourcePositionAt(source, end, { line: 1, column: 1 }),
      },
      severity: diagnosticSeverity(severity),
    };
  });
}
