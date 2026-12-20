import type { AuthoredDocTag } from "@cssdoc/index";

import type { SourceMigrationEdit } from "./source.ts";
import { firstHeaderToken, sourceRangeForSpan } from "./source.ts";

/** Locates where a record-header privacy marker can be inserted safely. */
export function privateMarkerEdit(
  source: string,
  tag: AuthoredDocTag,
): { edit?: SourceMigrationEdit; reason?: string } {
  if (tag.span === undefined) {
    return { reason: 'The record opener for "@visibility" has no source range.' };
  }
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) {
    return { reason: 'The record opener for "@visibility" has no source range.' };
  }
  const headerEnd = range.start + tag.headerText.length;
  if (source.slice(range.start, headerEnd) !== tag.headerText) {
    return { reason: 'The record opener for "@visibility" could not be mapped to its source.' };
  }
  return privateMarkerNameEdit(source, range, tag, headerEnd);
}

/** Maps a privacy marker record name to a safe insertion position. */
function privateMarkerNameEdit(
  source: string,
  range: { start: number; end: number },
  tag: AuthoredDocTag,
  headerEnd: number,
): { edit?: SourceMigrationEdit; reason?: string } {
  const recordName = firstHeaderToken(tag.argument);
  const tagNameEnd = range.start + tag.name.length + 1;
  const nameStart = source.indexOf(recordName, tagNameEnd);
  const nameEnd = nameStart + recordName.length;
  if (
    !recordName ||
    nameStart < tagNameEnd ||
    nameEnd > headerEnd ||
    source.slice(tagNameEnd, nameStart).trim() !== "" ||
    (nameEnd < headerEnd && source[nameEnd] !== " " && source[nameEnd] !== "\t")
  ) {
    return { reason: 'The record name for "@visibility" could not be mapped safely.' };
  }
  return tag.headerText.includes("{@private}")
    ? {}
    : { edit: { start: nameEnd, end: nameEnd, text: " {@private}" } };
}
