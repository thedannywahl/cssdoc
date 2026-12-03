import { RECORD_TAGS } from "@cssdoc/core/lite";
import type { createIndex, AuthoredDocTag } from "@cssdoc/index";

import type { CssDocConfigMigrationIssueCode, CssDocConfigMigrationRange } from "./report.ts";

/** Legacy prose tags with direct 1.0 remark-kind replacements. */
export const LEGACY_REMARK_TAGS: Readonly<Record<string, string>> = {
  usage: "usage",
  compat: "compat",
  a11y: "a11y",
  accessibility: "a11y",
  see: "see",
  todo: "todo",
};
/** Built-in tags that open a documented record. */
export const RECORD_TAG_NAME_SET: ReadonlySet<string> = new Set(Object.keys(RECORD_TAGS));

/** Unresolved issue from a source migration. */
export interface SourceMigrationIssue {
  code: CssDocConfigMigrationIssueCode;
  reason: string;
  start: number;
  end: number;
}

/** Safe source replacement for a directive or legacy doc tag. */
export interface SourceMigrationEdit {
  start: number;
  end: number;
  text: string;
}

/** Source syntax inspection, including whether the source was parseable as CSS. */
export interface SourceSyntaxInspection {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
  parseable: boolean;
}

/** Returns the first record-name token from a legacy record header. */
export function firstHeaderToken(value: string): string {
  const header = value.trimStart();
  let end = 0;
  while (end < header.length && header[end] !== " " && header[end] !== "\t") end++;
  return header.slice(0, end);
}

/** Collects independent edits and issues produced by inspecting authored tags. */
export function collectAuthoredTagMigrations(
  source: string,
  index: ReturnType<typeof createIndex>,
  inspect: (
    source: string,
    tag: AuthoredDocTag,
    record: ReturnType<typeof createIndex>["records"][number],
  ) => {
    edits: SourceMigrationEdit[];
    issues: SourceMigrationIssue[];
  },
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  for (const record of index.records) {
    for (const tag of record.authoredDocTags ?? []) {
      const result = inspect(source, tag, record);
      edits.push(...result.edits);
      issues.push(...result.issues);
    }
  }
  return { edits, issues };
}

/** Converts a 1-based source position into a UTF-16 offset. */
function sourceOffset(
  source: string,
  position: { line: number; column: number },
): number | undefined {
  if (!Number.isInteger(position.line) || !Number.isInteger(position.column)) return undefined;
  if (position.line < 1 || position.column < 1) return undefined;
  let lineStart = 0;
  for (let line = 1; line < position.line; line++) {
    const lineEnding = source.indexOf("\n", lineStart);
    if (lineEnding === -1) return undefined;
    lineStart = lineEnding + 1;
  }
  const lineEnding = source.indexOf("\n", lineStart);
  const lineEnd = lineEnding === -1 ? source.length : lineEnding;
  const offset = lineStart + position.column - 1;
  return offset <= lineEnd ? offset : undefined;
}

/** Maps an index source span into offsets in the original CSS file. */
export function sourceRangeForSpan(
  source: string,
  span: { start: { line: number; column: number }; end: { line: number; column: number } },
): CssDocConfigMigrationRange | undefined {
  const start = sourceOffset(source, span.start);
  const end = sourceOffset(source, span.end);
  return start === undefined || end === undefined ? undefined : { start, end };
}

/** Flattens the authored doc tags used by source migration inspections. */
export function authoredDocTags(index: ReturnType<typeof createIndex>): AuthoredDocTag[] {
  return index.records.flatMap((record) => record.authoredDocTags ?? []);
}
