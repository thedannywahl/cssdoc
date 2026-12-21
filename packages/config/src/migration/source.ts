import { dirname, resolve } from "node:path";

import {
  RECORD_TAGS,
  collectDocCommentBlocks,
  maskLeadingBom,
  type CssDocConfiguration,
} from "@cssdoc/core/lite";
import type { createIndex, AuthoredDocTag } from "@cssdoc/index";
import { parse as parsePostcss, type Comment } from "postcss";

import { createConfigLoader, CssDocConfigError } from "../config/loader.ts";
import type {
  CssDocConfigMigrationIssueCode,
  CssDocConfigMigrationRange,
  CssDocConfigMigrationOptions,
  CssDocConfigMigrationResult,
  CssDocDirectiveMigrationOptions,
} from "./report.ts";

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

/** Default path for the source migration report. */
export const DEFAULT_SOURCE_REPORT_PATH = ".cssdoc-source-migration-report.json";
/** Default path for the pending source migration journal. */
export const DEFAULT_SOURCE_JOURNAL_PATH = ".cssdoc-source-migration-journal.json";

/** Recognizes custom record openers without treating ordinary custom tags as records. */
export function isRecordTag(name: string, configuration?: CssDocConfiguration): boolean {
  return (
    RECORD_TAG_NAME_SET.has(name.toLowerCase()) ||
    configuration?.tryGetTagDefinition(name)?.syntaxKind === "record"
  );
}

/** Supplies each file migration with a caller-owned governing configuration lookup. */
export function withSourceConfiguration(
  root: string,
  migrate: (
    source: string,
    options: CssDocDirectiveMigrationOptions,
  ) => CssDocConfigMigrationResult,
): (source: string, options: CssDocConfigMigrationOptions) => CssDocConfigMigrationResult {
  const loadConfig = createConfigLoader();
  return (source, options) => {
    let config: ReturnType<typeof loadConfig>;
    try {
      config = loadConfig(dirname(resolve(root, options.path)));
    } catch (error) {
      if (!(error instanceof CssDocConfigError)) throw error;
      return migrate(source, { ...options, configurationError: error.message });
    }
    return migrate(source, {
      ...options,
      ...(config.fileNotFound ? {} : { configuration: config.toConfiguration() }),
    });
  };
}

/** Reads a doc comment with validated original source offsets. */
export function sourceComment(
  source: string,
  comment: Comment,
): { start: number; end: number; raw: string } {
  const start = comment.source?.start?.offset;
  const end = comment.source?.end?.offset;
  if (start === undefined || end === undefined) throw new Error("Missing CSS comment offsets.");
  const raw = source.slice(start, end);
  return { start, end, raw };
}

/** Visits only documentation comments while retaining original source offsets. */
export function forEachSourceDocComment(
  source: string,
  visit: (doc: { start: number; raw: string }) => void,
): void {
  parsePostcss(maskLeadingBom(source)).walkComments((comment) => {
    const doc = sourceComment(source, comment);
    if (doc.raw.startsWith("/**")) visit(doc);
  });
}

/** Reports legacy blocks outside recognized records rather than silently skipping their syntax. */
export function inspectUnindexedLegacyTags(
  source: string,
  index: ReturnType<typeof createIndex>,
  configuration?: CssDocConfiguration,
): SourceMigrationIssue[] {
  const indexedStarts = new Set(
    authoredDocTags(index).flatMap((tag) => {
      const range = sourceRangeForSpan(source, tag.span);
      return range ? [range.start] : [];
    }),
  );
  const issues: SourceMigrationIssue[] = [];
  forEachSourceDocComment(source, ({ start, raw }) => {
    for (const block of collectDocCommentBlocks(raw, configuration)) {
      const token = firstHeaderToken(block.text.split("\n", 1)[0]);
      const name = token.slice(1).toLowerCase();
      if (
        !["summary", "example", "part", "modifier", ...Object.keys(LEGACY_REMARK_TAGS)].includes(
          name,
        ) ||
        indexedStarts.has(start + block.start)
      ) {
        continue;
      }
      issues.push({
        code: "unsupported-legacy-syntax",
        reason: `The legacy ${token} block is outside a recognized record. Supply the governing custom record configuration or review the annotation manually.`,
        start: start + block.start,
        end: start + block.end,
      });
    }
  });
  return issues;
}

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

/** Locates a record subject only when its authored header maps unambiguously to the source. */
export function recordHeaderSubjectEnd(
  source: string,
  start: number,
  tag: AuthoredDocTag,
  headerEnd: number,
): number | undefined {
  const subject = firstHeaderToken(tag.argument);
  const tagNameEnd = start + tag.name.length + 1;
  const subjectStart = source.indexOf(subject, tagNameEnd);
  const subjectEnd = subjectStart + subject.length;
  if (
    !subject ||
    subjectStart < tagNameEnd ||
    subjectEnd > headerEnd ||
    source.slice(tagNameEnd, subjectStart).trim() !== ""
  ) {
    return undefined;
  }
  return subjectEnd;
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
  span:
    | { start: { line: number; column: number }; end: { line: number; column: number } }
    | undefined,
): CssDocConfigMigrationRange | undefined {
  if (span === undefined) return undefined;
  const start = sourceOffset(source, span.start);
  const end = sourceOffset(source, span.end);
  return start === undefined || end === undefined ? undefined : { start, end };
}

/** Flattens the authored doc tags used by source migration inspections. */
export function authoredDocTags(index: ReturnType<typeof createIndex>): AuthoredDocTag[] {
  return index.records.flatMap((record) => record.authoredDocTags ?? []);
}

/** Finds the UTF-16 offset at the start of a 1-based line, accepting all CSS line endings. */
function lineStartOffset(source: string, line: number): number | undefined {
  if (!Number.isInteger(line) || line < 1) return undefined;
  let start = 0;
  for (let current = 1; current < line; current++) {
    const ending = nextLineEnding(source, start);
    if (ending === -1) return undefined;
    start = ending + (source[ending] === "\r" && source[ending + 1] === "\n" ? 2 : 1);
  }
  return start;
}

/** Finds the first CR or LF offset, or -1 when the source has no further line ending. */
function nextLineEnding(source: string, start: number): number {
  const lf = source.indexOf("\n", start);
  const cr = source.indexOf("\r", start);
  return lf === -1 ? cr : cr === -1 ? lf : Math.min(lf, cr);
}

/** Finds the offset of the next CSS line ending or the end of the source. */
function lineEndOffset(source: string, start: number): number {
  const ending = nextLineEnding(source, start);
  return ending === -1 ? source.length : ending;
}

/** Returns the physical line containing an offset and the offset after its ending. */
export function sourceLineBounds(
  source: string,
  offset: number,
): { start: number; end: number; after: number } {
  const lineStart =
    Math.max(source.lastIndexOf("\n", offset - 1), source.lastIndexOf("\r", offset - 1)) + 1;
  const end = lineEndOffset(source, offset);
  const after =
    source[end] === "\r" && source[end + 1] === "\n"
      ? end + 2
      : end < source.length
        ? end + 1
        : end;
  return { start: lineStart, end, after };
}

/** Maps an offset inside an authored tag's text to the original CSS source. */
export function sourceOffsetFromTagText(
  source: string,
  tag: AuthoredDocTag,
  tagTextOffset: number,
): number | undefined {
  if (
    tag.span === undefined ||
    !Number.isInteger(tagTextOffset) ||
    tagTextOffset < 0 ||
    tagTextOffset > tag.text.length
  ) {
    return undefined;
  }
  const precedingText = tag.text.slice(0, tagTextOffset);
  const lineIndex = (precedingText.match(/\r\n|\r|\n/gu) ?? []).length;
  const tagLineStart =
    Math.max(precedingText.lastIndexOf("\n"), precedingText.lastIndexOf("\r")) + 1;
  const tagLineEnd = lineEndOffset(tag.text, tagLineStart);
  const tagLine = tag.text.slice(tagLineStart, tagLineEnd);
  const sourceLine = tag.span.start.line + lineIndex;
  const sourceLineStart = lineStartOffset(source, sourceLine);
  if (sourceLineStart === undefined) return undefined;
  const sourceLineEnd = lineEndOffset(source, sourceLineStart);
  const sourceLineText = source.slice(sourceLineStart, sourceLineEnd);
  const tagColumn = sourceLineText.indexOf(tagLine);
  if (tagColumn === -1) return undefined;
  const offset = sourceLineStart + tagColumn + tagTextOffset - tagLineStart;
  return offset <= sourceLineEnd ? offset : undefined;
}

/** Removes one source-mapped tag line when the block has no continuation lines. */
export function singleLineTagRemovalEdit(
  source: string,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const { start: lineStart, end: lineEnd, after } = sourceLineBounds(source, range.start);
  const prefix = source.slice(lineStart, range.start).trimEnd();
  if (
    range.end > lineEnd ||
    !prefix.endsWith("*") ||
    prefix.slice(0, -1).trim() !== "" ||
    source.slice(range.end, lineEnd).trim() !== ""
  ) {
    return { reason: "The tag isn't an isolated single-line block; review it manually." };
  }
  return { edit: { start: lineStart, end: after, text: "" } };
}
