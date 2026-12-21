import { modifiersMatchingSelector, selectorKey } from "@cssdoc/core/selectors";
import { memberKey, type AuthoredDocTag, type createIndex } from "@cssdoc/index";
import {
  CSSDOC_ALIAS_ANNOTATION,
  CSSDOC_DEPRECATED_ANNOTATION,
  CSSDOC_LEGACY_INLINE_LINK,
} from "@cssdoc/regex";

import type { CssDocConfigMigrationRange } from "./report.ts";
import {
  authoredDocTags,
  collectAuthoredTagMigrations,
  sourceRangeForSpan,
  type SourceMigrationEdit,
  type SourceMigrationIssue,
} from "./source.ts";

/** Identifies modifier flags that the legacy parser recognized at the start of prose. */
const LEGACY_MODIFIER_FLAG: RegExp = /^@(?:interaction|global)\b/u;
/** Reports legacy standalone modifier metadata that needs a CSS-backed target. */
export function inspectLegacyModifierMetadata(
  source: string,
  index: ReturnType<typeof createIndex>,
): SourceMigrationIssue[] {
  return authoredDocTags(index).flatMap((tag) => {
    const name = tag.name.toLowerCase();
    if ((name !== "interaction" && name !== "alias") || tag.span === undefined) return [];
    const range = sourceRangeForSpan(source, tag.span);
    return range === undefined ? [] : [legacyModifierMetadataIssue(name, range)];
  });
}

/** Builds the review issue for one unsupported standalone modifier metadata tag. */
function legacyModifierMetadataIssue(
  name: string,
  range: CssDocConfigMigrationRange,
): SourceMigrationIssue {
  return {
    code: "ambiguous-legacy-syntax",
    reason:
      name === "interaction"
        ? 'The standalone "@interaction" tag has no CSS-backed modifier target; review and move the hook metadata onto a matching "@modifier" as "{@interaction}".'
        : 'The standalone "@alias" tag does not establish a CSS-backed modifier relationship; review its endpoints before moving it to "{@alias target}" on a matching "@modifier".',
    ...range,
  };
}

/** Migrates unambiguous legacy modifier flags while preserving the original prose. */
function inspectLegacyModifierFlag(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const empty = { edits: [], issues: [] };
  const marker = LEGACY_MODIFIER_FLAG.exec(tag.proseText.trimStart())?.[0];
  if (!marker) return empty;
  return migrateLegacyModifierFlag(source, tag, marker);
}

/** Maps a modifier flag and its header to source edits. */
function migrateLegacyModifierFlag(
  source: string,
  tag: AuthoredDocTag,
  marker: string,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const range = sourceRangeForSpan(source, tag.span);
  const proseRange = sourceRangeForSpan(source, tag.prose?.span);
  if (!range || !proseRange) {
    return legacyModifierFlagIssue(marker, range ?? { start: 0, end: source.length });
  }
  const headerEnd = range.start + tag.headerText.length;
  const insertion = range.start + tag.headerText.trimEnd().length;
  const markerEnd = proseRange.start + marker.length;
  if (
    source.slice(range.start, headerEnd) !== tag.headerText ||
    source.slice(proseRange.start, markerEnd) !== marker
  ) {
    return legacyModifierFlagIssue(marker, range);
  }
  return modifierFlagEdits(source, tag, marker, insertion, proseRange.start);
}

/** Reports a modifier flag whose source cannot be mapped safely. */
function legacyModifierFlagIssue(
  marker: string,
  range: CssDocConfigMigrationRange,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason: `The legacy ${marker} modifier marker could not be migrated safely.`,
        ...range,
      },
    ],
  };
}

/** Finds a modifier header and prose range whose source text is unchanged. */
function modifierRelationshipRange(
  source: string,
  tag: AuthoredDocTag,
  prose: string,
): CssDocConfigMigrationRange | undefined {
  const tagRange = sourceRangeForSpan(source, tag.span);
  const proseRange = sourceRangeForSpan(source, tag.prose?.span);
  if (
    !tagRange ||
    !proseRange ||
    source.slice(tagRange.start, tagRange.start + tag.headerText.length) !== tag.headerText ||
    source.slice(proseRange.start, proseRange.end) !== prose
  ) {
    return undefined;
  }
  return { start: tagRange.start + tag.headerText.trimEnd().length, end: proseRange.end };
}

/** Allows a migrated replacement only when it agrees with CSS-owned canonical metadata. */
function legacyReplacementMatchesCss(
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  sourceSelector: string,
  targetSelector: string,
): boolean {
  const matches = modifiersMatchingSelector(record.entry.modifiers, sourceSelector, (name) =>
    index.matcher.selectorFor(name),
  );
  const replacement = matches[0]?.deprecated;
  if (replacement?.canonicalSource !== "css") return true;
  const cssTarget =
    replacement.target ??
    (replacement.canonical ? index.matcher.selectorFor(replacement.canonical) : undefined);
  if (!cssTarget) return false;
  const cssKey = selectorKey(cssTarget, "modifier");
  const targetKey = selectorKey(targetSelector, "modifier");
  return cssKey.status === "valid" && targetKey.status === "valid" && cssKey.key === targetKey.key;
}

/** Validates both CSS-backed endpoints and any CSS-owned replacement. */
function legacyModifierLinkMatchesCss(
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  source: string,
  target: string,
  deprecated: boolean,
): boolean {
  const sourceSelector = legacyEffectSource(index, record, source);
  const targetSelector = legacyEffectSource(index, record, target);
  if (!sourceSelector || !targetSelector) return false;
  return !deprecated || legacyReplacementMatchesCss(index, record, sourceSelector, targetSelector);
}

/** Converts a relationship consisting solely of a legacy, unlabelled target link. */
function legacyModifierLinkEdit(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
  prose: string,
): SourceMigrationEdit | undefined {
  const marker = prose.startsWith("@deprecated ") ? "@deprecated" : "@alias";
  const remainder = prose.slice(marker.length).trim();
  const link = CSSDOC_LEGACY_INLINE_LINK.exec(remainder);
  if (link?.[0] !== remainder || !link.groups.reference) return undefined;
  if (
    !legacyModifierLinkMatchesCss(
      index,
      record,
      tag.argument.trim(),
      link.groups.reference,
      marker === "@deprecated",
    )
  ) {
    return undefined;
  }
  const range = modifierRelationshipRange(source, tag, prose);
  if (!range) return undefined;
  const metadata =
    marker === "@deprecated"
      ? `{@deprecated} {@replacement ${link.groups.reference}}`
      : `{@alias ${link.groups.reference}}`;
  return { ...range, text: ` ${metadata}` };
}

/** Reports legacy relationship prose that needs an explicit 1.0 header and guidance. */
function inspectLegacyModifierRelationship(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const empty = { edits: [], issues: [] };
  const prose = tag.proseText.trim();
  if (!CSSDOC_DEPRECATED_ANNOTATION.test(prose) && !CSSDOC_ALIAS_ANNOTATION.test(prose)) {
    return empty;
  }
  if (prose === "@deprecated") return migrateLegacyModifierFlag(source, tag, "@deprecated");
  const edit = legacyModifierLinkEdit(source, index, record, tag, prose);
  if (edit && !prose.startsWith("@alias ")) return { edits: [edit], issues: [] };
  const range = sourceRangeForSpan(source, tag.span) ?? {
    start: 0,
    end: source.length,
  };
  if (edit) {
    return {
      edits: [edit],
      issues: [
        {
          code: "ambiguous-legacy-syntax",
          reason:
            "The migrated alias is an authored relationship, not CSS-proven equivalence. Review its endpoints and published output.",
          ...range,
        },
      ],
    };
  }
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason:
          "Legacy modifier relationship prose needs explicit header metadata and review of its guidance.",
        ...range,
      },
    ],
  };
}

/** Collects independent modifier flag and relationship migrations. */
export function inspectLegacyModifierSyntax(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "modifier" || !tag.hasDivider || tag.headerMetadata.length > 0) {
    return { edits: [], issues: [] };
  }
  const flag = inspectLegacyModifierFlag(source, tag);
  const relationship = inspectLegacyModifierRelationship(source, index, record, tag);
  return {
    edits: [...flag.edits, ...relationship.edits],
    issues: [...flag.issues, ...relationship.issues],
  };
}

/** Migrates a legacy inline effect only when both CSS-backed endpoints are unambiguous. */
export function inspectLegacyEffects(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, (text, tag, record) =>
    inspectLegacyEffectTag(text, index, record, tag),
  );
}

/** Inspects one modifier tag for an old inline effect. */
function inspectLegacyEffectTag(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "modifier" || tag.headerMetadata.length > 0 || !tag.hasDivider) {
    return { edits: [], issues: [] };
  }
  const prose = tag.proseText.trim();
  if (prose !== "@affects" && !prose.startsWith("@affects ")) return { edits: [], issues: [] };
  const edit = legacyEffectEdit(source, index, record, tag, prose);
  if (edit) return { edits: [edit], issues: [] };
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason:
          "Review the legacy @affects source and target before converting it to a typed @affects block.",
        ...(sourceRangeForSpan(source, tag.span) ?? { start: 0, end: source.length }),
      },
    ],
  };
}

/** Builds an edit only when source ranges and both effect endpoints are reliable. */
function legacyEffectEdit(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
  prose: string,
): SourceMigrationEdit | undefined {
  const range = sourceRangeForSpan(source, tag.span);
  const proseRange = sourceRangeForSpan(source, tag.prose?.span);
  if (!range || !proseRange || source.slice(proseRange.start, proseRange.end) !== prose) {
    return undefined;
  }
  return legacyEffectEditForRanges(source, index, record, tag, prose, range, proseRange);
}

/** Builds a legacy affects edit after source ranges have been validated. */
function legacyEffectEditForRanges(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
  prose: string,
  range: { start: number; end: number },
  proseRange: { start: number; end: number },
): SourceMigrationEdit | undefined {
  const selector = legacyEffectSource(index, record, tag.argument.trim());
  const target = legacyEffectTarget(index, prose.slice("@affects".length).trim());
  const lineStart = source.lastIndexOf("\n", range.start - 1) + 1;
  const prefix = source.slice(lineStart, range.start);
  if (
    !selector ||
    !target ||
    prefix.trim() !== "*" ||
    source.slice(range.start, range.start + tag.headerText.length) !== tag.headerText
  ) {
    return undefined;
  }
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  return {
    start: range.start + tag.headerText.trimEnd().length,
    end: proseRange.end,
    text: `${newline}${prefix}@affects modifier(${selector}) -> ${target}`,
  };
}

/** Resolves the modifier selector against the current CSS-backed record. */
function legacyEffectSource(
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  subject: string,
): string | undefined {
  const selector =
    subject.startsWith(".") || subject.startsWith("[") || subject.startsWith("#")
      ? subject
      : index.matcher.selectorFor(subject);
  const key = selectorKey(selector, "modifier");
  if (key.status !== "valid") return undefined;
  const matches = modifiersMatchingSelector(record.entry.modifiers, key.key, (name) =>
    index.matcher.selectorFor(name),
  );
  return matches.length === 1 ? selector : undefined;
}

/** Resolves the old record.member spelling and retains its effect prose. */
function legacyEffectTarget(
  index: ReturnType<typeof createIndex>,
  text: string,
): string | undefined {
  const emDash = text.indexOf(" — ");
  const hyphen = text.indexOf(" - ");
  const divider = emDash === -1 ? hyphen : hyphen === -1 ? emDash : Math.min(emDash, hyphen);
  const target = (divider === -1 ? text : text.slice(0, divider)).trim();
  const split = target.indexOf(".");
  if (split <= 0) return undefined;
  const records = index.records.filter(
    (candidate) => candidate.entry.name === target.slice(0, split),
  );
  if (records.length !== 1) return undefined;
  const members = legacyEffectTargets(records[0], target.slice(split + 1));
  if (members.length !== 1) return undefined;
  const description = divider === -1 ? "" : text.slice(divider + 3).trim();
  return `${target.slice(0, split)}#${members[0]}${description ? ` - ${description}` : ""}`;
}

/** Finds typed legacy targets without guessing when surface names collide. */
function legacyEffectTargets(
  record: ReturnType<typeof createIndex>["records"][number],
  name: string,
): string[] {
  const parts = record.entry.parts.filter((part) => part.name === name);
  const pseudos = record.entry.pseudoElements.filter((item) => item.name === name);
  const states = record.entry.states.filter((item) => item.name === name);
  if (
    (parts.length > 0 && !record.memberSpans.has(memberKey("part", name))) ||
    (pseudos.length > 0 && !record.memberSpans.has(memberKey("pseudo-element", name))) ||
    (states.length > 0 && !record.memberSpans.has(memberKey("state", name)))
  ) {
    return [];
  }
  return [
    ...parts.map((part) => `part(${part.selector ?? `.${part.name}`})`),
    ...pseudos.map((item) => `pseudo-element(::${item.name})`),
    ...states.map((item) => {
      const selector =
        item.selector ??
        (item.kind === "pseudo-class"
          ? `:${item.name}`
          : item.kind === "custom"
            ? `:state(${item.name})`
            : `.${item.name}`);
      return `state(${selector})`;
    }),
  ];
}

/** Builds source-preserving edits for a verified modifier flag. */
function modifierFlagEdits(
  source: string,
  tag: AuthoredDocTag,
  marker: string,
  insertion: number,
  proseStart: number,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const markerEnd = proseStart + marker.length;
  const after = source[markerEnd];
  const end = after === " " || after === "\t" ? markerEnd + 1 : markerEnd;
  const markerOnly = tag.proseText.trim() === marker;
  if (markerOnly) {
    return {
      edits: [{ start: insertion, end, text: ` {${marker}}` }],
      issues: [],
    };
  }
  return {
    edits: [
      { start: insertion, end: insertion, text: ` {${marker}}` },
      { start: proseStart, end, text: "" },
    ],
    issues: [],
  };
}
