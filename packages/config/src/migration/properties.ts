import { parseCssDocPropertyName } from "@cssdoc/core/lite";
import type { AuthoredDocTag, createIndex } from "@cssdoc/index";

import {
  collectAuthoredTagMigrations,
  sourceOffsetFromTagText,
  sourceRangeForSpan,
  type SourceMigrationEdit,
  type SourceMigrationIssue,
} from "./source.ts";

/** Matches one positional CSS value-type descriptor. */
const LEGACY_PROPERTY_SYNTAX: RegExp = /^\s+<[\w-]+>/u;

/** Reports a descriptor that cannot be rewritten safely. */
function propertySyntaxReview(source: string, tag: AuthoredDocTag): SourceMigrationIssue[] {
  const range = tag.span === undefined ? undefined : sourceRangeForSpan(source, tag.span);
  return range
    ? [
        {
          code: "unsupported-legacy-syntax",
          reason:
            "Review the positional property syntax and migrate it to explicit header metadata.",
          ...range,
        },
      ]
    : [];
}

/** Migrates unambiguous legacy positional property syntax to header metadata. */
export function inspectLegacyPropertySyntax(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, migratePropertySyntax);
}

/** Rewrites one source-mapped positional descriptor or reports an ambiguity. */
function migratePropertySyntax(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (!["property", "cssproperty"].includes(tag.name.toLowerCase())) {
    return { edits: [], issues: [] };
  }
  const property = parseCssDocPropertyName(tag.argument);
  if (!property) return { edits: [], issues: [] };
  const tail = tag.argument.slice(property.authoredName.length);
  const match = LEGACY_PROPERTY_SYNTAX.exec(tail);
  return migratePropertySyntaxMatch(source, tag, property, tail, match);
}

/** Applies or reviews a legacy property syntax match. */
function migratePropertySyntaxMatch(
  source: string,
  tag: AuthoredDocTag,
  property: ReturnType<typeof parseCssDocPropertyName>,
  tail: string,
  match: RegExpExecArray | null,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (!property) return { edits: [], issues: [] };
  if (!match) {
    return {
      edits: [],
      issues: tail.trimStart().startsWith("<") ? propertySyntaxReview(source, tag) : [],
    };
  }
  const syntax = match[0].trim();
  const argumentStart = tag.headerText.indexOf(tag.argument);
  const descriptorStart = argumentStart + property.authoredName.length + match[0].indexOf("<");
  const start =
    argumentStart === -1 ? undefined : sourceOffsetFromTagText(source, tag, descriptorStart);
  const end = start === undefined ? undefined : start + syntax.length;
  if (
    start === undefined ||
    end === undefined ||
    source.slice(start, end) !== syntax ||
    tag.headerMetadata.some((metadata) => metadata.tag === "syntax")
  ) {
    return { edits: [], issues: propertySyntaxReview(source, tag) };
  }
  return { edits: [{ start, end, text: `{@syntax "${syntax}"}` }], issues: [] };
}
