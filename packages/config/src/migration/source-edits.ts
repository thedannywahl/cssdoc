import { migrationIssue, type CssDocConfigMigrationIssue } from "./report.ts";
import type { SourceMigrationEdit, SourceMigrationIssue } from "./source.ts";

/** A source edit plan that cannot be applied without losing authored text. */
export class SourceMigrationEditError extends Error {
  constructor(path: string) {
    super(`Overlapping or invalid source migration edits in ${path}`);
    this.name = "SourceMigrationEditError";
  }
}

/** Applies non-overlapping edits, preserving the input order of insertions at one offset. */
export function applySourceMigration(
  source: string,
  edits: readonly SourceMigrationEdit[],
  issues: readonly SourceMigrationIssue[],
  path: string,
): { content: string; issues: CssDocConfigMigrationIssue[] } {
  const ordered = orderSourceEdits(source.length, edits, path);
  let content = source;
  for (const edit of ordered.toReversed()) {
    content = `${content.slice(0, edit.start)}${edit.text}${content.slice(edit.end)}`;
  }
  const fileIssues = issues.map(({ code, reason, start, end }) => {
    const mappedStart = mapMigrationOffset(ordered, start, false);
    const mappedEnd = start === end ? mappedStart : mapMigrationOffset(ordered, end, true);
    return migrationIssue(path, code, reason, { start: mappedStart, end: mappedEnd });
  });
  return { content, issues: fileIssues };
}

/** Validates edits and combines insertions at the same offset in their original order. */
function orderSourceEdits(
  sourceLength: number,
  edits: readonly SourceMigrationEdit[],
  path: string,
): SourceMigrationEdit[] {
  const ordered: SourceMigrationEdit[] = [];
  for (const edit of edits.toSorted((a, b) => a.start - b.start || a.end - b.end)) {
    const previous = ordered.at(-1);
    if (
      !validSourceEdit(edit, sourceLength) ||
      (previous !== undefined && edit.start < previous.end)
    ) {
      throw new SourceMigrationEditError(path);
    }
    appendSourceEdit(ordered, edit, previous, path);
  }
  return ordered;
}

/** Merges insertions at one boundary and rejects ambiguous replacement ordering. */
function appendSourceEdit(
  ordered: SourceMigrationEdit[],
  edit: SourceMigrationEdit,
  previous: SourceMigrationEdit | undefined,
  path: string,
): void {
  if (previous === undefined || edit.start !== previous.start) {
    ordered.push({ ...edit });
  } else if (previous.start === previous.end && edit.start === edit.end) {
    previous.text += edit.text;
  } else {
    throw new SourceMigrationEditError(path);
  }
}

/** Checks that a replacement is bounded by the original UTF-16 source. */
function validSourceEdit(edit: SourceMigrationEdit, sourceLength: number): boolean {
  return (
    Number.isInteger(edit.start) &&
    Number.isInteger(edit.end) &&
    edit.start >= 0 &&
    edit.end >= edit.start &&
    edit.end <= sourceLength
  );
}

/** Maps an issue boundary through source edits, retaining any intersecting replacement. */
function mapMigrationOffset(
  edits: readonly SourceMigrationEdit[],
  position: number,
  end: boolean,
): number {
  const shift = edits
    .filter(
      (edit) => edit.end < position || (edit.end === position && (edit.start < position || !end)),
    )
    .reduce((offset, edit) => offset + edit.text.length - (edit.end - edit.start), 0);
  const crossing = edits.find((edit) => edit.start < position && position < edit.end);
  return crossing === undefined
    ? position + shift
    : crossing.start + shift + (end ? crossing.text.length : 0);
}
