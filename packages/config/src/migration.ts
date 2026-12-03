import { createIndex, type AuthoredDocTag } from "@cssdoc/index";
import { highlightDirectives, lintModel } from "@cssdoc/providers";

import {
  inspectLegacyAnnotationLegends,
  inspectLegacyExampleSyntax,
} from "./migration/examples.ts";
import {
  inspectLegacyMembers,
  inspectLegacyNames,
  inspectLegacyStructureRestrictions,
} from "./migration/members.ts";
import {
  inspectLegacyEffects,
  inspectLegacyModifierMetadata,
  inspectLegacyModifierSyntax,
} from "./migration/modifier.ts";
import { inspectPre020Tags } from "./migration/pre020.ts";
import {
  assertCssDocConfigSourceVersion,
  migrationOutcome,
  migrationIssue,
  priorDirectiveMigrationResult,
  sha256,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationRange,
  type CssDocConfigMigrationResult,
  type CssDocDirectiveMigrationOptions,
} from "./migration/report.ts";
import {
  AUTHOR_RULE_NAME_SET,
  LEGACY_RULE_ALIASES,
  LEGACY_SCOPED_RULE_ALIASES,
  LEGACY_TAG_RENAMES,
  LEGACY_REMOVED_TAG_SETTINGS,
} from "./migration/settings.ts";
import {
  firstHeaderToken,
  authoredDocTags,
  collectAuthoredTagMigrations,
  sourceRangeForSpan,
  sourceLineBounds,
  singleLineTagRemovalEdit,
  LEGACY_REMARK_TAGS,
  RECORD_TAG_NAME_SET,
  type SourceMigrationEdit,
  type SourceMigrationIssue,
  type SourceSyntaxInspection,
} from "./migration/source.ts";

/** Legacy prose-only tags that only need the 1.0 divider. */
const LEGACY_DIVIDER_TAGS: ReadonlySet<string> = new Set(["deprecated"]);

/** Exact legacy directive renames, indexed without inherited object properties. */
const DIRECTIVE_RULE_RENAMES = new Map(Object.entries(LEGACY_RULE_ALIASES));
/** Collects safe renames and source-mapped review issues from directive rule names. */
function inspectDirectiveRules(source: string): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
} {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  for (const token of highlightDirectives(source)) {
    if (token.role !== "directiveRule") continue;
    const rule = source.slice(token.start, token.end);
    const replacement = directiveRuleReplacement(rule);
    if (replacement !== undefined) {
      edits.push({ ...token, text: replacement });
      continue;
    }
    const open = rule.indexOf("(");
    if (!AUTHOR_RULE_NAME_SET.has(open === -1 ? rule : rule.slice(0, open))) {
      issues.push({
        code: "unsupported-legacy-syntax",
        reason: `Directive rule "${rule}" isn't a registered authoring rule; review it instead of changing its suppression scope.`,
        start: token.start,
        end: token.end,
      });
    }
  }
  issues.push(...inspectRemovedDirectiveTags(source));
  return { edits, issues };
}

/** Reports directive tag scopes that no longer exist in the 1.0 grammar. */
function inspectRemovedDirectiveTags(source: string): SourceMigrationIssue[] {
  const issues: SourceMigrationIssue[] = [];
  for (const token of highlightDirectives(source, true)) {
    if (token.role !== "directiveTag") continue;
    const tag = source.slice(token.start, token.end);
    const bare = tag.startsWith("@") ? tag.slice(1) : tag;
    if (!LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) continue;
    issues.push({
      code: "unsupported-legacy-syntax",
      reason: `Directive tag "${tag}" was removed; review the suppression scope.`,
      start: token.start,
      end: token.end,
    });
  }
  return issues;
}

/** Maps an exact legacy directive name to its equivalent 1.0 selector. */
function directiveRuleReplacement(rule: string): string | undefined {
  const replacement = DIRECTIVE_RULE_RENAMES.get(rule);
  if (replacement !== undefined) return replacement;
  const scoped = Object.hasOwn(LEGACY_SCOPED_RULE_ALIASES, rule)
    ? LEGACY_SCOPED_RULE_ALIASES[rule]
    : undefined;
  return scoped ? `${scoped.rule}(${scoped.tags.join(", ")})` : undefined;
}

/** Applies non-overlapping source edits and moves unresolved ranges with earlier edits. */
function applySourceMigration(
  source: string,
  edits: readonly SourceMigrationEdit[],
  issues: readonly SourceMigrationIssue[],
  path: string,
): { content: string; issues: CssDocConfigMigrationIssue[] } {
  const ordered = edits.toSorted((a, b) => a.start - b.start || a.end - b.end);
  for (const [index, edit] of ordered.entries()) {
    const previous = ordered[index - 1];
    if (
      edit.start < 0 ||
      edit.end < edit.start ||
      edit.end > source.length ||
      (previous !== undefined && (edit.start < previous.end || edit.start === previous.start))
    ) {
      throw new Error(`Overlapping or invalid source migration edits in ${path}`);
    }
  }
  let content = source;
  for (const edit of ordered.toReversed()) {
    content = `${content.slice(0, edit.start)}${edit.text}${content.slice(edit.end)}`;
  }
  const fileIssues = issues.map(({ code, reason, start, end }) => {
    const mappedStart = mapMigrationOffset(ordered, start, false);
    const mappedEnd = mapMigrationOffset(ordered, end, true);
    return migrationIssue(path, code, reason, { start: mappedStart, end: mappedEnd });
  });
  return { content, issues: fileIssues };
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

/** Whether a remarks tag needs author review. */
function hasAmbiguousLegacyRemark(tag: AuthoredDocTag): boolean {
  if (tag.canonicalName !== "remarks") return false;
  const undividedProse = !tag.hasDivider && Boolean(tag.argument.trim() || tag.proseText.trim());
  const unrecognizedKind = tag.remarkKind !== undefined && tag.remarkKindKnown === false;
  return undividedProse || unrecognizedKind;
}

/** Explains why a legacy remark block needs author review. */
function ambiguousRemarkReason(tag: AuthoredDocTag): string {
  const kind = tag.remarkKind;
  if (kind !== undefined && tag.remarkKindKnown === false) {
    return `The 1.0 parser doesn't recognize remark kind "${kind}"; verify it is configured as a custom kind or rewrite the legacy prose explicitly.`;
  }
  return 'An undivided "@remarks" block is ambiguous between legacy prose and a 1.0 remark kind; review whether to use "@remarks - prose" or "@remarks <kind> - prose".';
}

/** Collects source ranges and issues for ambiguous legacy remarks. */
function inspectAmbiguousRemarks(
  source: string,
  index: ReturnType<typeof createIndex>,
): { issues: SourceMigrationIssue[]; ranges: CssDocConfigMigrationRange[] } {
  const issues: SourceMigrationIssue[] = [];
  const ranges: CssDocConfigMigrationRange[] = [];

  for (const tag of authoredDocTags(index)) {
    if (!hasAmbiguousLegacyRemark(tag) || tag.span === undefined) continue;
    const range = sourceRangeForSpan(source, tag.span);
    if (range === undefined) continue;
    ranges.push(range);
    issues.push({
      code: "ambiguous-legacy-syntax",
      reason: ambiguousRemarkReason(tag),
      ...range,
    });
  }
  return { issues, ranges };
}

/** Identifies property syntax that needs an author decision. */
function legacyPropertySyntaxReason(tag: AuthoredDocTag): string | undefined {
  const name = tag.name.toLowerCase();
  if (name === "defaultvalue") {
    return 'Review the legacy "@defaultValue": a documented default may differ from a CSS registered initial value.';
  }
  if (name !== "cssproperty" && name !== "property") return undefined;
  const argument = tag.argument.trim();
  const tail = argument.slice(firstHeaderToken(argument).length).trimStart();
  return tail.startsWith("<")
    ? "Review the positional property syntax and migrate it to explicit header metadata."
    : undefined;
}

/** Reports legacy element profile prefixes rather than treating them as element names. */
function legacyElementProfileReason(tag: AuthoredDocTag): string | undefined {
  if (tag.name.toLowerCase() !== "element") return undefined;
  const argument = tag.argument.trim();
  const colon = argument.indexOf(":");
  if (colon < 1) return undefined;
  const profile = argument.slice(0, colon).trim();
  if (firstHeaderToken(profile) !== profile || !argument.slice(colon + 1).trim()) return undefined;
  return "Review the legacy element profile prefix and move it to {@profile name} metadata.";
}

/** Reports removed demo integration and legacy property syntax needing author review. */
function inspectLegacyUnsupportedTag(source: string, tag: AuthoredDocTag): SourceMigrationIssue[] {
  const demo = tag.name.toLowerCase() === "demo";
  const reason = demo
    ? 'The legacy "@demo" tag and its automatic preview integration were removed; migrate the content to "@example" and update any consumer preview hook manually.'
    : (legacyPropertySyntaxReason(tag) ?? legacyElementProfileReason(tag));
  if (!reason || tag.span === undefined) return [];
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return [];
  return [
    { code: demo ? "manual-integration-update" : "unsupported-legacy-syntax", reason, ...range },
  ];
}

/** Reports removed integration and unsupported legacy tag syntax. */
function inspectLegacyUnsupportedTags(
  source: string,
  index: ReturnType<typeof createIndex>,
): SourceMigrationIssue[] {
  return authoredDocTags(index).flatMap((tag) => inspectLegacyUnsupportedTag(source, tag));
}

/** Returns the safe 1.0 header replacement for a legacy prose tag. */
function legacyProseTagReplacement(tag: AuthoredDocTag): string | undefined {
  const name = tag.name.toLowerCase();
  if (Object.hasOwn(LEGACY_TAG_RENAMES, name)) return `@${LEGACY_TAG_RENAMES[name]}`;
  if (!tag.argument.trim() && !tag.proseText.trim()) return undefined;
  const remarkKind = LEGACY_REMARK_TAGS[name];
  if (remarkKind !== undefined) return appendLegacyDivider(`@remarks ${remarkKind}`, tag);
  if (name === "privateremarks") return appendLegacyDivider("@remarks {@private}", tag);
  return legacyDividerTagReplacement(tag);
}

/** Adds the target prose divider only when the legacy tag lacked one. */
function appendLegacyDivider(header: string, tag: AuthoredDocTag): string {
  return tag.hasDivider ? header : `${header} -`;
}

/** Converts legacy prose-only tags whose target form requires a divider. */
function legacyDividerTagReplacement(tag: AuthoredDocTag): string | undefined {
  const canonicalName = tag.canonicalName?.toLowerCase() ?? "";
  return !tag.hasDivider && LEGACY_DIVIDER_TAGS.has(canonicalName) ? `@${tag.name} -` : undefined;
}

/** Collects safe, source-preserving edits for legacy prose tags. */
function inspectSafeLegacyProseTags(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; ranges: CssDocConfigMigrationRange[] } {
  const edits: SourceMigrationEdit[] = [];
  const ranges: CssDocConfigMigrationRange[] = [];
  for (const tag of authoredDocTags(index)) {
    const replacement = legacyProseTagReplacement(tag);
    if (replacement === undefined || tag.span === undefined) continue;
    const range = sourceRangeForSpan(source, tag.span);
    if (range === undefined) continue;
    const nameEnd = range.start + tag.name.length + 1;
    if (source.slice(range.start, nameEnd) !== `@${tag.name}`) continue;
    edits.push({ start: range.start, end: nameEnd, text: replacement });
    ranges.push(range);
  }
  return { edits, ranges };
}

/** Identifies the legacy record-summary tag through its authored or canonical name. */
function isLegacySummaryTag(tag: AuthoredDocTag): boolean {
  return tag.canonicalName?.toLowerCase() === "summary" || tag.name.toLowerCase() === "summary";
}

/** Whether summary prose is nonempty and can be moved without line-structure changes. */
function isSingleLineSummary(summary: string | undefined): summary is string {
  return Boolean(summary?.trim()) && !summary?.includes("\n") && !summary?.includes("\r");
}

/** Returns the author-review reason when a record contains multiple legacy summaries. */
function duplicateSummaryReason(tags: readonly AuthoredDocTag[]): string | undefined {
  return tags.length === 1 ? undefined : 'Multiple "@summary" tags need manual consolidation.';
}

/** Returns the exact one-line legacy summary body when its source span is clear. */
function legacySummaryText(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): string | undefined {
  const start = range.start + tag.name.length + 1;
  const summary = source.slice(start, range.end).trim();
  if (!isSingleLineSummary(summary)) return undefined;
  if (tag.hasDivider && !tag.argument.trim()) return summary.slice(1).trimStart();
  return summary;
}

/** Returns a validated insertion point after the record header's metadata. */
function summaryInsertionPoint(
  source: string,
  tag: AuthoredDocTag,
): { position?: number; reason?: string } {
  if (tag.span === undefined || tag.hasDivider) {
    return { reason: "The record already has a summary or its opener cannot be mapped." };
  }
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) {
    return { reason: 'The record opener for "@summary" has no source range.' };
  }
  const headerEnd = range.start + tag.headerText.length;
  if (source.slice(range.start, headerEnd) !== tag.headerText) {
    return { reason: 'The record opener for "@summary" could not be mapped to its source.' };
  }
  const subject = firstHeaderToken(tag.argument);
  const tagNameEnd = range.start + tag.name.length + 1;
  const subjectStart = source.indexOf(subject, tagNameEnd);
  const subjectEnd = subjectStart + subject.length;
  const headerTail = source.slice(subjectEnd, headerEnd).trim();
  if (
    !subject ||
    subjectStart < tagNameEnd ||
    subjectEnd > headerEnd ||
    source.slice(tagNameEnd, subjectStart).trim() !== "" ||
    (headerTail !== "" && headerTail !== "{@private}")
  ) {
    return {
      reason:
        "The record opener has additional header content; review the summary placement manually.",
    };
  }
  return { position: headerEnd };
}

/** Creates an unresolved summary result with its original source range. */
function summaryMigrationFailure(range: CssDocConfigMigrationRange, reason: string) {
  return {
    edits: [],
    issue: {
      code: "ambiguous-legacy-syntax" as const,
      reason,
      ...range,
    },
    range,
  };
}

/** Builds safe header and deletion edits for a source-mapped summary. */
function migrateLegacySummary(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
) {
  const summary = legacySummaryText(source, tag, range);
  if (!isSingleLineSummary(summary)) {
    return summaryMigrationFailure(
      range,
      'The "@summary" prose is empty or spans multiple lines; move it into the record header manually.',
    );
  }
  if (tag.inlineTagCandidates.some(({ name }) => name.toLowerCase() === "private")) {
    return summaryMigrationFailure(
      range,
      'The "@summary" prose contains a private marker; review its visibility before moving it into the record header.',
    );
  }
  const recordTag = (record.authoredDocTags ?? []).find((candidate) =>
    RECORD_TAG_NAME_SET.has(candidate.name.toLowerCase()),
  );
  const insertion =
    recordTag === undefined
      ? { reason: 'The record opener for "@summary" could not be located.' }
      : summaryInsertionPoint(source, recordTag);
  const removal = singleLineTagRemovalEdit(source, range);
  const reason = insertion.reason ?? removal.reason;
  if (reason !== undefined || insertion.position === undefined) {
    return summaryMigrationFailure(range, reason ?? "The record opener is ambiguous.");
  }
  const { position } = insertion;
  return {
    edits: [{ start: position, end: position, text: ` - ${summary.trim()}` }, removal.edit].filter(
      (edit): edit is SourceMigrationEdit => edit !== undefined,
    ),
    range,
  };
}

/** Migrates one record summary or returns a review issue. */
function inspectLegacySummary(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
): {
  edits: SourceMigrationEdit[];
  issue?: SourceMigrationIssue;
  range?: CssDocConfigMigrationRange;
} {
  const tags = (record.authoredDocTags ?? []).filter((candidate) => isLegacySummaryTag(candidate));
  const tag = tags[0];
  const range = tag?.span === undefined ? undefined : sourceRangeForSpan(source, tag.span);
  if (tag === undefined || range === undefined) return { edits: [] };
  const duplicateReason = duplicateSummaryReason(tags);
  return duplicateReason === undefined
    ? migrateLegacySummary(source, record, tag, range)
    : summaryMigrationFailure(range, duplicateReason);
}

/** Collects record-level edits, issues, and source ranges in document order. */
function collectRecordMigrations(
  index: ReturnType<typeof createIndex>,
  inspect: (record: ReturnType<typeof createIndex>["records"][number]) => {
    edits: SourceMigrationEdit[];
    issue?: SourceMigrationIssue;
    range?: CssDocConfigMigrationRange;
  },
): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
  ranges: CssDocConfigMigrationRange[];
} {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  const ranges: CssDocConfigMigrationRange[] = [];
  for (const record of index.records) {
    const result = inspect(record);
    edits.push(...result.edits);
    if (result.issue !== undefined) issues.push(result.issue);
    if (result.range !== undefined) ranges.push(result.range);
  }
  return { edits, issues, ranges };
}

/** Locates where a record-header privacy marker can be inserted safely. */
function privateMarkerEdit(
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

/** Removes a standalone visibility line without touching comment framing or adjacent prose. */
function visibilityLineEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const { start: lineStart, end: lineEnd, after } = sourceLineBounds(source, range.start);
  const commentPrefix = source.slice(lineStart, range.start).trimEnd();
  const afterHeader = source.slice(range.start + tag.headerText.length, lineEnd).trim();
  const emptyDivider = tag.hasDivider && (afterHeader === "-" || afterHeader === "—");
  if (
    !commentPrefix.endsWith("*") ||
    commentPrefix.slice(0, -1).trim() !== "" ||
    (afterHeader !== "" && !emptyDivider)
  ) {
    return {
      reason: 'The "@visibility" tag isn\'t an isolated comment line; review it manually.',
    };
  }
  return { edit: { start: lineStart, end: after, text: "" } };
}

/** Validates one record's legacy visibility value and ensures it has no attached explanation. */
function validateVisibilityTags(
  tags: readonly AuthoredDocTag[],
): { visibility: "public" | "internal" } | { code: SourceMigrationIssue["code"]; reason: string } {
  const tag = tags[0];
  if (tags.length !== 1) {
    return {
      code: "ambiguous-legacy-syntax",
      reason: 'Multiple "@visibility" tags conflict; resolve the record visibility manually.',
    };
  }
  if (tag === undefined) {
    return {
      code: "unsupported-legacy-syntax",
      reason: 'The legacy "@visibility" tag could not be read; review it manually.',
    };
  }
  const visibility = tag?.argument.trim();
  if (visibility !== "public" && visibility !== "internal") {
    return {
      code: "unsupported-legacy-syntax",
      reason: `The legacy "@visibility" value "${visibility ?? ""}" isn't supported; review it manually.`,
    };
  }
  if (tag?.proseText.trim()) {
    return {
      code: "ambiguous-legacy-syntax",
      reason:
        'The legacy "@visibility" tag has an explanation; preserve or rewrite it separately before removing the tag.',
    };
  }
  return { visibility };
}

/** Resolves the record opener and privacy-marker edit for one visibility value. */
function recordVisibilityMarkerEdit(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
  visibility: "public" | "internal",
): { edit?: SourceMigrationEdit; issue?: { code: SourceMigrationIssue["code"]; reason: string } } {
  const recordTag = (record.authoredDocTags ?? []).find((candidate) =>
    RECORD_TAG_NAME_SET.has(candidate.name.toLowerCase()),
  );
  if (recordTag === undefined) {
    return {
      issue: {
        code: "unsupported-legacy-syntax",
        reason: 'The record opener for "@visibility" could not be located safely.',
      },
    };
  }
  if (visibility === "public" && recordTag.headerText.includes("{@private}")) {
    return {
      issue: {
        code: "conflicting-declarations",
        reason:
          'The record has both "@visibility public" and "{@private}"; resolve its visibility manually.',
      },
    };
  }
  if (visibility === "public") return {};
  const marker = privateMarkerEdit(source, recordTag);
  return marker.reason === undefined
    ? { edit: marker.edit }
    : {
        issue: { code: "unsupported-legacy-syntax", reason: marker.reason },
      };
}

/** Migrates one record's legacy visibility declaration or returns a review issue. */
function inspectVisibilityRecord(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
): {
  edits: SourceMigrationEdit[];
  issue?: SourceMigrationIssue;
  range?: CssDocConfigMigrationRange;
} {
  const tags = (record.authoredDocTags ?? []).filter(
    (tag) =>
      tag.canonicalName?.toLowerCase() === "visibility" || tag.name.toLowerCase() === "visibility",
  );
  const tag = tags[0];
  if (tag?.span === undefined) return { edits: [] };
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return { edits: [] };
  const fail = (code: SourceMigrationIssue["code"], reason: string) => ({
    edits: [],
    issue: { code, reason, ...range },
    range,
  });
  const validation = validateVisibilityTags(tags);
  if ("code" in validation) return fail(validation.code, validation.reason);
  const marker = recordVisibilityMarkerEdit(source, record, validation.visibility);
  const removal = visibilityLineEdit(source, tag, range);
  const reason = marker.issue?.reason ?? removal.reason;
  if (reason !== undefined) {
    return fail(marker.issue?.code ?? "ambiguous-legacy-syntax", reason);
  }
  const edits = [marker.edit, removal.edit].filter(
    (edit): edit is SourceMigrationEdit => edit !== undefined,
  );
  return { edits, range };
}

/** Reports 1.0 missing-divider diagnostics that do not belong to an ambiguous remarks block. */
function inspectMissingProseDividers(
  source: string,
  index: ReturnType<typeof createIndex>,
  reviewedOrMigratedTags: readonly CssDocConfigMigrationRange[],
): SourceMigrationIssue[] {
  const issues: SourceMigrationIssue[] = [];
  for (const diagnostic of lintModel(index)) {
    if (diagnostic.rule !== "missing-prose-divider" || diagnostic.span === undefined) continue;
    const range = sourceRangeForSpan(source, diagnostic.span);
    if (range === undefined) continue;
    if (
      reviewedOrMigratedTags.some(
        ({ start, end }) =>
          range.start >= start && (range.start < end || (start === end && range.start === start)),
      )
    ) {
      continue;
    }
    issues.push({
      code: "unsupported-legacy-syntax",
      reason: `The 1.0 parser requires an explicit prose divider here: ${diagnostic.message}`,
      ...range,
    });
  }
  return issues;
}

/** Reports legacy modifier annotations that no longer contribute to the resolved CSS surface. */
function inspectUnbackedLegacyModifiers(
  source: string,
  index: ReturnType<typeof createIndex>,
): SourceMigrationIssue[] {
  return lintModel(index).flatMap((diagnostic) => {
    if (
      diagnostic.rule !== "surface-not-found" ||
      diagnostic.tag !== "modifier" ||
      diagnostic.span === undefined
    ) {
      return [];
    }
    const range = sourceRangeForSpan(source, diagnostic.span);
    return range
      ? [
          {
            code: "unsupported-legacy-syntax" as const,
            reason:
              "This modifier has no matching CSS selector and will no longer appear in the resolved 1.0 surface. Review the annotation and its published output.",
            ...range,
          },
        ]
      : [];
  });
}

/** Reports source grammar that the 1.0 parser cannot safely migrate automatically. */
function inspectLegacyTagSyntax(source: string): SourceSyntaxInspection {
  try {
    const index = createIndex(source);
    const ambiguous = inspectAmbiguousRemarks(source, index);
    const safeTags = inspectSafeLegacyProseTags(source, index);
    const summaries = collectRecordMigrations(index, (record) =>
      inspectLegacySummary(source, record),
    );
    const visibility = collectRecordMigrations(index, (record) =>
      inspectVisibilityRecord(source, record),
    );
    const members = inspectLegacyMembers(source, index);
    const names = inspectLegacyNames(source, index);
    const structureRestrictions = inspectLegacyStructureRestrictions(source, index);
    const examples = inspectLegacyExampleSyntax(source, index);
    const modifiers = collectAuthoredTagMigrations(source, index, (text, tag, record) =>
      inspectLegacyModifierSyntax(text, index, record, tag),
    );
    const effects = inspectLegacyEffects(source, index);
    return {
      parseable: true,
      edits: [
        ...safeTags.edits,
        ...summaries.edits,
        ...visibility.edits,
        ...members.edits,
        ...names.edits,
        ...structureRestrictions.edits,
        ...examples.edits,
        ...modifiers.edits,
        ...effects.edits,
      ],
      issues: [
        ...ambiguous.issues,
        ...inspectLegacyUnsupportedTags(source, index),
        ...inspectLegacyModifierMetadata(source, index),
        ...inspectUnbackedLegacyModifiers(source, index),
        ...summaries.issues,
        ...visibility.issues,
        ...members.issues,
        ...names.issues,
        ...structureRestrictions.issues,
        ...examples.issues,
        ...modifiers.issues,
        ...effects.issues,
        ...inspectMissingProseDividers(source, index, [
          ...ambiguous.ranges,
          ...safeTags.ranges,
          ...summaries.ranges,
          ...visibility.ranges,
          ...examples.edits,
          ...examples.issues,
        ]),
      ],
    };
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
    return unparseableLegacyTagSyntax(source);
  }
}

/** Reports a source file that cannot be parsed for safe doc-tag migration. */
function unparseableLegacyTagSyntax(source: string): SourceSyntaxInspection {
  return {
    parseable: false,
    edits: [],
    issues: [
      {
        code: "unsupported-legacy-syntax",
        reason: "The CSS source could not be parsed for 1.0 doc-tag migration; review it manually.",
        start: 0,
        end: source.length,
      },
    ],
  };
}

/** Reports source-local grammar errors without assuming project reference completeness. */
function migratedGrammarIssues(source: string, path: string): CssDocConfigMigrationIssue[] {
  const index = createIndex(source);
  const grammarErrors = new Set([
    "malformed-tag-header",
    "missing-prose-divider",
    "duplicate-singleton-tag",
    "duplicate-singleton-metadata",
    "invalid-surface-subject",
  ]);
  return lintModel(index).flatMap((diagnostic) => {
    if (!grammarErrors.has(diagnostic.rule)) return [];
    const range = diagnostic.span && sourceRangeForSpan(source, diagnostic.span);
    if (range === undefined) {
      throw new Error(`Cannot map migrated diagnostic ${diagnostic.rule} in ${path}.`);
    }
    return [
      migrationIssue(
        path,
        "unsupported-legacy-syntax",
        `The migrated source fails the 1.0 ${diagnostic.rule} rule: ${diagnostic.message}`,
        range,
      ),
    ];
  });
}

/** Migrates safe source edits and reports legacy grammar requiring author review. */
export function migrateCssDocDirectivesText(
  source: string,
  options: CssDocDirectiveMigrationOptions,
): CssDocConfigMigrationResult {
  assertCssDocConfigSourceVersion(options.sourceVersion);
  const previous = priorDirectiveMigrationResult(source, options);
  if (previous !== undefined) return previous;
  const { path, sourceVersion } = options;
  const beforeSha256 = sha256(source);
  const pre020 = sourceVersion === "0.20.x" ? { edits: [], issues: [] } : inspectPre020Tags(source);
  const initial = applySourceMigration(source, pre020.edits, pre020.issues, path);
  const initialIssues = initial.issues.map((issue) => {
    if (!issue.range) throw new Error(`Missing legacy migration issue range in ${path}.`);
    return { code: issue.code, reason: issue.reason, ...issue.range };
  });
  const { edits: directiveEdits, issues: directiveIssues } = inspectDirectiveRules(initial.content);
  const syntax = inspectLegacyTagSyntax(initial.content);
  const migrated = applySourceMigration(
    initial.content,
    [...directiveEdits, ...syntax.edits],
    [
      ...initialIssues,
      ...directiveIssues,
      ...syntax.issues,
      ...inspectLegacyAnnotationLegends(initial.content),
    ],
    path,
  );
  const issues = syntax.parseable
    ? [...migrated.issues, ...migratedGrammarIssues(migrated.content, path)]
    : migrated.issues;
  return migrationOutcome(source, migrated.content, path, sourceVersion, beforeSha256, issues);
}
