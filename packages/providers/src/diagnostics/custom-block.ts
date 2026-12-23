import type { CssDocCustomBlockOccurrence } from "@cssdoc/core";
import type { CssDocIndex } from "@cssdoc/index";

import type { Diagnostic } from "../types.ts";
import {
  authoredGrammarDiagnostics,
  authoredTagRange,
  grammarDiagnostic,
  type AuthoredTag,
} from "./grammar.ts";

/** Maps one typed block's issues onto its matching authored tag. */
function occurrenceDiagnostics(
  occurrence: Exclude<CssDocCustomBlockOccurrence, { state: "untyped" }>,
  tag: AuthoredTag,
  recordName: string,
): Diagnostic[] {
  const { range } = occurrence;
  const displayedValue =
    typeof occurrence.value === "string" ? occurrence.value : JSON.stringify(occurrence.value);
  if (!range) return [];
  const existing = authoredGrammarDiagnostics(tag, recordName);
  return occurrence.issues.flatMap((issue) => {
    const start = issue.range.start - range.start;
    const end = issue.range.end - range.start;
    const metadata = issue.reason === "metadata";
    const span = authoredTagRange(tag, start, end);
    if (
      metadata &&
      span &&
      existing.some(
        (diagnostic) =>
          (diagnostic.rule === "invalid-inline-tag" ||
            diagnostic.rule === "duplicate-singleton-metadata") &&
          diagnostic.span?.start.line === span.start.line &&
          diagnostic.span.start.column === span.start.column &&
          diagnostic.span.end.line === span.end.line &&
          diagnostic.span.end.column === span.end.column,
      )
    ) {
      return [];
    }
    return [
      grammarDiagnostic(
        metadata ? "invalid-inline-tag" : "invalid-custom-block-value",
        `Invalid @${tag.name} ${metadata ? "metadata" : `value "${displayedValue ?? ""}"`} (${issue.reason}).`,
        recordName,
        span,
        occurrence.canonicalName,
      ),
    ];
  });
}

/** Reports source-ranged issues retained by the typed custom-block parser. */
export function customBlockDiagnostics(record: CssDocIndex["records"][number]): Diagnostic[] {
  const occurrences = record.entry.customBlockData?.occurrences ?? [];
  const diagnostics: Diagnostic[] = [];
  let next = 0;
  for (const tag of record.authoredDocTags ?? []) {
    const occurrence = occurrences.at(next);
    if (!occurrence || occurrence.tagName !== tag.name) continue;
    next++;
    if (occurrence.state === "untyped") continue;
    diagnostics.push(...occurrenceDiagnostics(occurrence, tag, record.entry.name));
  }
  return diagnostics;
}
