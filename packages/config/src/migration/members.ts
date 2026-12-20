import { matchSelectorSubject, selectorKey } from "@cssdoc/core/selectors";
import type { createIndex, AuthoredDocTag } from "@cssdoc/index";
import { parse as parsePostcss, type AtRule } from "postcss";

import type { CssDocConfigMigrationRange } from "./report.ts";
import {
  authoredDocTags,
  collectAuthoredTagMigrations,
  singleLineTagRemovalEdit,
  sourceOffsetFromTagText,
  sourceRangeForSpan,
  type SourceMigrationEdit,
  type SourceMigrationIssue,
} from "./source.ts";

/** Matches the legacy comma-separated member-name list. */
const LEGACY_MEMBER_NAMES: RegExp = /^[\w-]+(?:\s*,\s*[\w-]+)*$/u;
/** Matches a legacy trailing positional surface name. */
const LEGACY_SURFACE_ALIAS: RegExp = /(?<!\s)\s+[\w-]+$/u;
/** A final combinator belongs to the selector, not to an alias. */
const LEGACY_TRAILING_COMBINATOR: RegExp = /[>~+]\s*$/u;
/** Matches a supported nested @member prelude with its legacy trailing restriction marker. */
const LEGACY_STRUCTURE_MEMBER_ARGUMENT: RegExp =
  /^[\w-]+(?::[\w-]+)?(?::(?:one-or-more|more):max-\d+|:max-\d+|:(?:optional|opt|many|one-or-more|more))?\s+private$/u;
/** Renames a legacy parent-side list to the canonical @member tag. */
function legacyMembersEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const names = tag.argument
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const removal = singleLineTagRemovalEdit(source, range);
  if (
    tag.hasDivider ||
    tag.proseText.trim() !== "" ||
    names.length === 0 ||
    !LEGACY_MEMBER_NAMES.test(tag.argument.trim())
  ) {
    return { reason: "The legacy list is malformed or spans multiple lines." };
  }
  if (removal.edit === undefined) return { reason: removal.reason };

  const lineEnd = Math.min(
    ...["\n", "\r"]
      .map((newline) => source.indexOf(newline, range.start))
      .filter((offset) => offset !== -1),
    source.length,
  );
  const lineEnding = source.slice(lineEnd, removal.edit.end);
  const prefix = source.slice(removal.edit.start, range.start);
  const replacement = `${prefix}@member ${names.join(", ")}`;
  return { edit: { ...removal.edit, text: `${replacement}${lineEnding}` } };
}

/** Migrates legacy parent-side member lists to the canonical @member tag. */
export function inspectLegacyMembers(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  for (const tag of authoredDocTags(index)) {
    if (tag.name.toLowerCase() !== "members" || tag.span === undefined) continue;
    const range = sourceRangeForSpan(source, tag.span);
    if (range === undefined) continue;
    const result = legacyMembersEdit(source, tag, range);
    if (result.edit !== undefined) edits.push(result.edit);
    if (result.reason !== undefined) {
      issues.push({
        code: "unsupported-legacy-syntax",
        reason: `The legacy "@members" list couldn't be migrated safely. ${result.reason} Rewrite it as a comma-separated "@member" list.`,
        ...range,
      });
    }
  }
  return { edits, issues };
}

/** Replaces an unambiguous positional membership restriction with its inline marker. */
function legacyMembershipRestrictionEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const argument = tag.argument.trim();
  if (!argument.endsWith(" private")) return {};
  const subjects = argument.slice(0, -" private".length);
  if (tag.hasDivider || tag.proseText.trim() !== "" || !LEGACY_MEMBER_NAMES.test(subjects)) {
    return { reason: "The positional membership marker is combined with unsupported syntax." };
  }
  const argumentStart = source.indexOf(argument, range.start + tag.name.length + 1);
  const markerStart = argumentStart + argument.lastIndexOf("private");
  if (
    argumentStart === -1 ||
    markerStart < range.start ||
    source.slice(markerStart, markerStart + "private".length) !== "private"
  ) {
    return { reason: "The positional membership marker couldn't be mapped to its source." };
  }
  return {
    edit: {
      start: markerStart,
      end: markerStart + "private".length,
      text: "{@restricted}",
    },
  };
}

/** Migrates positional membership restrictions and reports prose that may contain one. */
function inspectLegacyMembershipRestrictions(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, inspectLegacyMembershipTag);
}

/** Collects independent membership and selector-name migrations. */
export function inspectLegacyNames(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const membership = inspectLegacyMembershipRestrictions(source, index);
  const surfaces = collectAuthoredTagMigrations(source, index, inspectLegacySurfaceAlias);
  return {
    edits: [...membership.edits, ...surfaces.edits],
    issues: [...membership.issues, ...surfaces.issues],
  };
}

/** Separates a legacy surface argument from trailing header metadata. */
function legacySurfaceArgument(
  tag: AuthoredDocTag,
): { argument: string; metadataSuffixValid: boolean } | undefined {
  const first = tag.headerMetadata.at(0);
  if (first === undefined) return { argument: tag.argument.trim(), metadataSuffixValid: true };
  const argumentOffset = tag.headerText.indexOf(tag.argument);
  if (argumentOffset === -1 || first.start < argumentOffset) return undefined;
  const argument = tag.argument.slice(0, first.start - argumentOffset).trim();
  let suffix = tag.headerText.slice(first.start);
  for (const metadata of tag.headerMetadata.toReversed()) {
    const start = metadata.start - first.start;
    const end = metadata.end - first.start;
    suffix = suffix.slice(0, start) + suffix.slice(end);
  }
  return { argument, metadataSuffixValid: suffix.trim() === "" };
}

/** Migrates positional surface names only when the CSS distinguishes them from descendants. */
function legacySurfaceAliasArgument(tag: AuthoredDocTag):
  | {
      kind: "part" | "wrapper" | "modifier";
      argument: string;
      selector: string;
      match: RegExpExecArray;
      metadataSuffixValid: boolean;
    }
  | undefined {
  if (tag.name !== "part" && tag.name !== "wrapper" && tag.name !== "modifier") {
    return undefined;
  }
  if (tag.headerMetadata.some((metadata) => metadata.tag === "as")) return undefined;
  const parsed = legacySurfaceArgument(tag);
  if (!parsed) return undefined;
  const { argument, metadataSuffixValid } = parsed;
  const match = LEGACY_SURFACE_ALIAS.exec(argument);
  if (!match) return undefined;
  const selector = argument.slice(0, match.index).trimEnd();
  if (!selector || LEGACY_TRAILING_COMBINATOR.test(selector)) return undefined;
  return { kind: tag.name, argument, selector, match, metadataSuffixValid };
}

/** Maps a confirmed legacy alias to its original source. */
function legacySurfaceAliasEdit(
  source: string,
  tag: AuthoredDocTag,
  argument: string,
  match: RegExpExecArray,
): SourceMigrationEdit | undefined {
  const offset = tag.headerText.lastIndexOf(argument);
  const start =
    offset === -1 ? undefined : sourceOffsetFromTagText(source, tag, offset + match.index);
  if (start === undefined || source.slice(start, start + match[0].length) !== match[0]) {
    return undefined;
  }
  return { start, end: start + match[0].length, text: ` {@as ${match[0].trim()}}` };
}

/** Reports interleaved legacy surface metadata. */
function legacySurfaceAliasMetadataIssue(range: CssDocConfigMigrationRange): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
} {
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason: "Surface metadata is interleaved with the subject; review the positional name.",
        ...range,
      },
    ],
  };
}

/** Checks CSS evidence and reports ambiguous positional surface names. */
function legacySurfaceFullMatch(
  candidate: NonNullable<ReturnType<typeof legacySurfaceAliasArgument>>,
  selectors: readonly string[],
): ReturnType<typeof matchSelectorSubject> {
  if (
    candidate.kind === "modifier" &&
    selectorKey(candidate.argument, candidate.kind).status === "invalid"
  ) {
    return "missing";
  }
  return matchSelectorSubject(candidate.argument, selectors, candidate.kind);
}

/** Checks CSS evidence and reports ambiguous positional surface names. */
function inspectLegacySurfaceAlias(
  source: string,
  tag: AuthoredDocTag,
  record: ReturnType<typeof createIndex>["records"][number],
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const empty = { edits: [], issues: [] };
  const candidate = legacySurfaceAliasArgument(tag);
  if (!candidate) return empty;
  const { kind, argument, selector, match } = candidate;
  const range = tag.span && sourceRangeForSpan(source, tag.span);
  if (!range) return empty;
  if (!candidate.metadataSuffixValid) {
    return legacySurfaceAliasMetadataIssue(range);
  }
  const selectors = record.selectorSources ?? [];
  const full = legacySurfaceFullMatch(candidate, selectors);
  const prefix = matchSelectorSubject(selector, selectors, kind);
  const edit =
    full === "missing" && prefix === "found"
      ? legacySurfaceAliasEdit(source, tag, argument, match)
      : undefined;
  if (edit) return { edits: [edit], issues: [] };
  if (full === "found" && prefix !== "found") return empty;
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason:
          "The trailing name may be a positional alias or a descendant selector. Review the CSS and use {@as name} only for an alias.",
        ...range,
      },
    ],
  };
}

/** Inspects one membership tag for a positional restriction marker or ambiguity. */
function inspectLegacyMembershipTag(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "member" && tag.canonicalName !== "memberOf") {
    return { edits: [], issues: [] };
  }
  if (tag.span === undefined) return { edits: [], issues: [] };
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return { edits: [], issues: [] };
  const result = legacyMembershipRestrictionEdit(source, tag, range);
  const reason = result.reason ?? positionalMembershipProseReason(tag);
  return {
    edits: result.edit === undefined ? [] : [result.edit],
    issues:
      reason === undefined
        ? []
        : [
            {
              code: "ambiguous-legacy-syntax",
              reason: `${reason} Review the relationship and use "{@restricted}" when it is a usage constraint.`,
              ...range,
            },
          ],
  };
}

/** Returns a warning for prose that resembles a legacy positional restriction. */
function positionalMembershipProseReason(tag: AuthoredDocTag): string | undefined {
  return tag.proseText.trimEnd().endsWith(" private")
    ? "A trailing `private` in membership prose is ambiguous between authored text and legacy metadata."
    : undefined;
}

/** Creates a source-mapped migration issue for one nested structure restriction. */
function structureRestrictionIssue(
  range: CssDocConfigMigrationRange,
  reason: string,
): SourceMigrationIssue {
  return {
    code: "unsupported-legacy-syntax",
    reason,
    start: range.start,
    end: range.end,
  };
}

/** Rewrites a supported legacy marker on one nested structure member reference. */
function legacyStructureRestrictionEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
  rule: AtRule,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  const params = rule.params.trimEnd();
  if (!params.endsWith(" private")) return {};
  if (!LEGACY_STRUCTURE_MEMBER_ARGUMENT.test(params)) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction uses unsupported syntax; rewrite it with the trailing `restricted` keyword.",
      ),
    };
  }
  const start = rule.source?.start?.offset;
  if (start === undefined) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction couldn't be mapped to its source.",
      ),
    };
  }
  const paramsStart = start + 1 + rule.name.length + (rule.raws.afterName?.length ?? 0);
  const rawParams = tag.text.slice(paramsStart, paramsStart + rule.params.length);
  const markerStart = params.lastIndexOf("private");
  if (
    rawParams !== rule.params ||
    tag.text.slice(paramsStart + markerStart, paramsStart + markerStart + 7) !== "private"
  ) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction couldn't be mapped to its source.",
      ),
    };
  }
  const sourceStart = sourceOffsetFromTagText(source, tag, paramsStart + markerStart);
  if (sourceStart === undefined) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction couldn't be mapped to its source.",
      ),
    };
  }
  return {
    edit: {
      start: sourceStart,
      end: sourceStart + "private".length,
      text: "restricted",
    },
  };
}

/** Inspects one structure tag for safely migratable nested restriction markers. */
function inspectLegacyStructureRestrictionTag(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "structure" || tag.span === undefined) {
    return { edits: [], issues: [] };
  }
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return { edits: [], issues: [] };
  try {
    const edits: SourceMigrationEdit[] = [];
    const issues: SourceMigrationIssue[] = [];
    parsePostcss(tag.text).walkAtRules((rule) => {
      if (rule.name.toLowerCase() !== "member") return;
      const result = legacyStructureRestrictionEdit(source, tag, range, rule);
      if (result.edit !== undefined) edits.push(result.edit);
      if (result.issue !== undefined) issues.push(result.issue);
    });
    return { edits, issues };
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
    return tag.text.includes("private")
      ? {
          edits: [],
          issues: [
            structureRestrictionIssue(
              range,
              "The @structure body couldn't be parsed to locate a legacy restriction safely.",
            ),
          ],
        }
      : { edits: [], issues: [] };
  }
}

/** Migrates legacy restriction markers on nested @member structure references. */
export function inspectLegacyStructureRestrictions(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, inspectLegacyStructureRestrictionTag);
}
