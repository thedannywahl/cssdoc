import { collectDocCommentBlocks, maskLeadingBom } from "@cssdoc/core/lite";
import type { createIndex, AuthoredDocTag } from "@cssdoc/index";
import { CSSDOC_EXAMPLE_LABEL } from "@cssdoc/regex";
import { parse as parsePostcss } from "postcss";

import type { CssDocConfigMigrationRange } from "./report.ts";
import {
  collectAuthoredTagMigrations,
  firstHeaderToken,
  sourceRangeForSpan,
  type SourceMigrationEdit,
  type SourceMigrationIssue,
} from "./source.ts";

/** Validates the label list carried by a legacy 0.20.x example header. */
const LEGACY_EXAMPLE_LABEL_LIST = new RegExp(
  String.raw`^${CSSDOC_EXAMPLE_LABEL.source}(?:[ \t]*,[ \t]*${CSSDOC_EXAMPLE_LABEL.source})*$`,
  "u",
);

/** Returns the raw label list from a legacy example header when its shape is exact. */
function legacyExampleLabelValues(argument: string): string | undefined {
  const header = argument.trim();
  if (!header.startsWith("labels=[") || !header.endsWith("]")) return undefined;
  const labels = header.slice("labels=[".length, -1);
  return LEGACY_EXAMPLE_LABEL_LIST.test(labels) ? labels : undefined;
}

/** Returns a safe example-tag edit or a reportable unresolved header. */
function inspectLegacyExampleTag(
  source: string,
  tag: AuthoredDocTag,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  if (tag.canonicalName !== "example") return {};
  if (tag.span === undefined) return {};
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return {};
  const argument = tag.argument.trim();
  if (argument.startsWith("labels=")) return inspectLegacyExampleLabels(source, tag, range);
  if (tag.hasDivider) return {};
  return addExampleProseDivider(source, tag, range);
}

/** Converts recognized legacy labels or explains why their header needs review. */
function inspectLegacyExampleLabels(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  const labels = legacyExampleLabelValues(tag.argument);
  const headerEnd = range.start + tag.headerText.length;
  const sourceMatches = source.slice(range.start, headerEnd) === tag.headerText;
  if (labels === undefined || tag.hasDivider || !sourceMatches) {
    return {
      issue: {
        code: "unsupported-legacy-syntax",
        reason: tag.hasDivider
          ? 'The "@example labels=[…] -" header was not recognized as legacy label metadata; review its current body semantics before converting it.'
          : 'The legacy "@example labels=[…]" header could not be converted safely; review its labels and header metadata.',
        ...range,
      },
    };
  }
  return {
    edit: {
      start: range.start,
      end: headerEnd,
      text: `@example ${labels} -`,
    },
  };
}

/** Adds the required divider to an unambiguous legacy example header. */
function addExampleProseDivider(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  const nameEnd = range.start + tag.name.length + 1;
  if (source.slice(range.start, nameEnd) !== `@${tag.name}`) {
    return {
      issue: {
        code: "unsupported-legacy-syntax",
        reason:
          'The legacy "@example" source range could not be mapped safely; review it manually.',
        ...range,
      },
    };
  }
  return {
    edit: {
      start: nameEnd,
      end: nameEnd,
      text: " -",
    },
  };
}

/** Reports removed inline tags that need a manual rewrite. */
function inspectRemovedInlineTags(source: string, tag: AuthoredDocTag): SourceMigrationIssue[] {
  if (tag.span === undefined) return [];
  const range = sourceRangeForSpan(source, tag.span);
  if (!range) return [];
  const names = new Set(tag.inlineTagCandidates.map(({ name }) => name.toLowerCase()));
  return [
    ...(names.has("label")
      ? [
          {
            code: "unsupported-legacy-syntax" as const,
            reason:
              'The removed "{@label}" inline tag needs manual conversion to positional @example labels.',
            ...range,
          },
        ]
      : []),
    ...(names.has("inheritdoc")
      ? [
          {
            code: "unsupported-legacy-syntax" as const,
            reason:
              'The removed "{@inheritDoc}" inline tag needs manual review; use record-level "@extends" only when it preserves the intended inheritance.',
            ...range,
          },
        ]
      : []),
  ];
}

/** Migrates legacy example-label headers and reports removed inline label tags. */
export function inspectLegacyExampleSyntax(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, inspectLegacyExampleTagMigration);
}

/** Reports removed numbered legends without guessing their attachment or precedence. */
export function inspectLegacyAnnotationLegends(source: string): SourceMigrationIssue[] {
  const issues: SourceMigrationIssue[] = [];
  try {
    parsePostcss(maskLeadingBom(source)).walkComments((comment) => {
      const start = comment.source?.start?.offset;
      const end = comment.source?.end?.offset;
      if (start === undefined || end === undefined) throw new Error("Missing CSS comment offsets.");
      const raw = source.slice(start, end);
      if (!raw.startsWith("/**")) {
        const firstLine = comment.text.trimStart().split("\n", 1)[0].trimEnd();
        if (firstHeaderToken(firstLine).toLowerCase() === "@annotations") {
          issues.push(annotationLegendIssue(start, end));
        }
        return;
      }
      for (const block of collectDocCommentBlocks(raw)) {
        const firstLine = block.text.split("\n", 1)[0].trimEnd();
        if (firstHeaderToken(firstLine).toLowerCase() !== "@annotations") continue;
        issues.push(annotationLegendIssue(start + block.start, start + block.end));
      }
    });
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
  }
  return issues;
}

/** Builds the review issue for an annotation legend. */
function annotationLegendIssue(start: number, end: number): SourceMigrationIssue {
  return {
    code: "unsupported-legacy-syntax",
    reason:
      'The legacy "@annotations" legend was removed; convert its rows to "@annotation ID - text" and review references and precedence.',
    start,
    end,
  };
}

/** Combines example-header edits with removed-inline-label diagnostics for one tag. */
function inspectLegacyExampleTagMigration(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const exampleTag = inspectLegacyExampleTag(source, tag);
  const inlineIssues = inspectRemovedInlineTags(source, tag);
  return {
    edits: exampleTag.edit === undefined ? [] : [exampleTag.edit],
    issues: [...(exampleTag.issue === undefined ? [] : [exampleTag.issue]), ...inlineIssues],
  };
}
