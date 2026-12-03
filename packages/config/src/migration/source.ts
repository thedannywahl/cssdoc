import { RECORD_TAGS } from "@cssdoc/core/lite";

import type { CssDocConfigMigrationIssueCode } from "./report.ts";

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
