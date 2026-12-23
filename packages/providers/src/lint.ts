import {
  markdownSyntaxRanges,
  unclosedMarkdownFenceRange,
  unsafeMarkdownLinkRanges,
} from "@cssdoc/core/prose";
import type {
  ClassUsage,
  CssDocIndex,
  PropertyAssignment,
  PropertyUsage,
  ReferenceLookup,
} from "@cssdoc/index";

import { cssPart, elementUsage, part, partUsage, record, stateUsage } from "./aspects.ts";
import { customProperty } from "./aspects/custom-property.ts";
import { modifier } from "./aspects/modifier.ts";
import { diagnosticSeverity } from "./diagnostic-severity.ts";
import { customBlockDiagnostics } from "./diagnostics/custom-block.ts";
import { elementNameDiagnostics } from "./diagnostics/element.ts";
import {
  authoredGrammarDiagnostics,
  authoredTagRange,
  authoredTagSupportDiagnostics,
  enabledAuthoredGrammarTag,
  grammarDiagnostic,
  malformedTagHeaderDiagnostic,
  missingProseDividerDiagnostic,
  propertySubjectDiagnostics,
  sinceFormatDiagnostic,
  sourceTextRange,
  withAuthoredTag,
  type AuthoredTag,
} from "./diagnostics/grammar.ts";
import {
  conflictingTokenDescriptionDiagnostics,
  consumedTokenSurfaceDiagnostics,
  propertyDescriptorConflictDiagnostics,
  invalidPropertySyntaxDiagnostics,
  conditionSurfaceDiagnostics,
  scopeSurfaceDiagnostics,
  modifierGuidanceDiagnostics,
  publicRefToPrivateAnnotationDiagnostics,
  conflictingAnnotationDefinitionDiagnostics,
} from "./diagnostics/surface.ts";
import {
  DEFAULT_RULE_SEVERITIES,
  type Diagnostic,
  type ResolvedNaming,
  type RuleOptions,
  type RuleSeverities,
  type RuleSeveritiesByTag,
  type RuleSeverity,
  type UsageOptions,
  hasExplicitRuleSeverity,
} from "./types.ts";

/**
 * Apply resolved rule severities to a batch of diagnostics: drop `off` rules, and stamp the configured
 * severity onto the rest. This is the single place severity/enablement is decided — every host inherits
 * it. Aspects emit a placeholder `warning`; this overrides it.
 */
function applySeverities(
  diagnostics: Diagnostic[],
  severities: RuleSeverities,
  tagSeverities?: RuleSeveritiesByTag,
  tagForDiagnostic?: (diagnostic: Diagnostic) => string | undefined,
): Diagnostic[] {
  const configuredSeverities: Readonly<Record<string, RuleSeverity | undefined>> = severities;
  const out: Diagnostic[] = [];
  for (const d of diagnostics) {
    const tag = d.tag ?? tagForDiagnostic?.(d);
    const severity =
      (tag && tagSeverities?.[tag]?.[d.rule]) ?? configuredSeverities[d.rule] ?? "warn";
    if (severity === "off") continue;
    out.push({ ...d, severity: diagnosticSeverity(severity) });
  }
  return out;
}

/** Orders source positions for source-preserving diagnostic-to-tag association. */
function compareSourcePositions(
  left: NonNullable<Diagnostic["span"]>["start"],
  right: NonNullable<Diagnostic["span"]>["start"],
): number {
  return left.line - right.line || left.column - right.column;
}

/** Finds the canonical authored block tag containing a diagnostic's source position. */
function authoredTagForDiagnostic(index: CssDocIndex, diagnostic: Diagnostic): string | undefined {
  const start = diagnostic.span?.start;
  if (!start) return undefined;
  for (const recordInfo of index.records) {
    if (diagnostic.record !== undefined && recordInfo.entry.name !== diagnostic.record) continue;
    const tag = recordInfo.authoredDocTags?.find((candidate) =>
      tagContainsPosition(candidate, start),
    );
    if (tag) return tag.canonicalName;
  }
  return undefined;
}

/** Tests whether a named authored tag contains a diagnostic position. */
function tagContainsPosition(
  tag: AuthoredTag,
  start: NonNullable<Diagnostic["span"]>["start"],
): boolean {
  return Boolean(
    tag.canonicalName &&
    tag.span &&
    compareSourcePositions(tag.span.start, start) <= 0 &&
    compareSourcePositions(start, tag.span.end) < 0,
  );
}

/** Checks repeated canonical tags and accumulates support diagnostics for one record. */
function authoredTagDiagnosticsForRecord(recordInfo: CssDocIndex["records"][number]): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const singletonTags = new Set<string>();
  for (const tag of recordInfo.authoredDocTags ?? []) {
    if (tag.known && tag.enabled && tag.allowMultiple === false && tag.canonicalName) {
      if (singletonTags.has(tag.canonicalName)) {
        diagnostics.push(
          grammarDiagnostic(
            "duplicate-singleton-tag",
            `Block tag "@${tag.name}" repeats singleton "@${tag.canonicalName}".`,
            recordInfo.entry.name,
            tag.span,
            tag.canonicalName,
          ),
        );
      } else {
        singletonTags.add(tag.canonicalName);
      }
    }
    diagnostics.push(
      ...withAuthoredTag(
        [
          ...authoredTagSupportDiagnostics(tag, recordInfo.entry.name),
          ...authoredGrammarDiagnostics(tag, recordInfo.entry.name),
          ...elementNameDiagnostics(tag, recordInfo.entry.name),
          ...markdownInPlainProseDiagnostics(tag, recordInfo.entry.name),
          ...unsafeProseLinkDiagnostics(tag, recordInfo.entry.name),
          ...unclosedMarkdownFenceDiagnostics(tag, recordInfo.entry.name),
          ...(tag.inlineTagCandidates ?? [])
            .filter(({ known }) => !known)
            .map(({ name, start, end }) =>
              grammarDiagnostic(
                "unknown-inline-tag",
                `Unknown inline tag "{@${name}}".`,
                recordInfo.entry.name,
                authoredTagRange(tag, start, end),
              ),
            ),
        ],
        tag,
      ),
    );
  }
  return diagnostics;
}

/** Reports unsafe Markdown destinations in the prose body, never in example code. */
function unsafeProseLinkDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const { prose } = tag;
  if (!tag.known || !tag.enabled || prose?.mode !== "markdown") return [];
  return unsafeMarkdownLinkRanges(prose.text).map(({ start, end }) =>
    grammarDiagnostic(
      "unsafe-prose-link",
      "Markdown link destination isn't allowed for public output.",
      recordName,
      sourceTextRange(prose.text, prose.span?.start, start, end),
    ),
  );
}

/** Reports an unclosed fenced code block with the authored prose block's source span. */
function unclosedMarkdownFenceDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const { prose } = tag;
  if (!tag.known || !tag.enabled || !prose) return [];
  if (!unclosedMarkdownFenceRange(prose.text)) return [];
  return [
    grammarDiagnostic(
      "markdown-unclosed-fence",
      "Fenced Markdown code block isn't closed.",
      recordName,
      tag.span ?? prose.span,
    ),
  ];
}

/** Reports Markdown formatting in prose configured for plain-text rendering. */
function markdownInPlainProseDiagnostics(tag: AuthoredTag, recordName: string): Diagnostic[] {
  const { prose } = tag;
  if (!tag.known || !tag.enabled || prose?.mode !== "plain") return [];
  return markdownSyntaxRanges(prose.text).map(({ start, end, kind }) =>
    grammarDiagnostic(
      "markdown-in-plain-prose",
      `Markdown ${kind} syntax appears in prose configured for plain-text rendering.`,
      recordName,
      sourceTextRange(prose.text, prose.span?.start, start, end),
    ),
  );
}

/** Resolves a supported remark occurrence's specific or parent order position. */
function remarkOrderPosition(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): number | undefined {
  if (tag.remarkKind !== undefined && (!tag.remarkKindKnown || tag.remarkKindEnabled === false)) {
    return undefined;
  }
  const specific = tag.remarkKind === undefined ? undefined : `remarks.${tag.remarkKind}`;
  return (specific === undefined ? undefined : positions.get(specific)) ?? positions.get("remarks");
}

/** Collects configured positions matched by an example's labels. */
function exampleOrderMatches(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): Array<{ label: string; position: number }> {
  const labels = tag.exampleLabels ?? [];
  return labels
    .map((label) => ({ label, position: positions.get(`example.${label}`) }))
    .filter((match): match is { label: string; position: number } => match.position !== undefined);
}

/** Marks an example whose labels resolve to multiple order positions. */
function ambiguousExampleOrder(
  tag: AuthoredTag,
  matches: ReadonlyArray<{ label: string; position: number }>,
): { ambiguous: readonly string[]; span?: Diagnostic["span"] } {
  const afterTag = tag.text.indexOf("@") + tag.name.length + 1;
  const starts = matches.map(({ label }) => tag.text.indexOf(label, afterTag));
  if (starts.some((start) => start < 0)) {
    return { ambiguous: matches.map(({ label }) => label), span: tag.span };
  }
  const start = Math.min(...starts);
  const end = Math.max(...matches.map(({ label }, index) => starts[index] + label.length));
  return {
    ambiguous: matches.map(({ label }) => label),
    span: authoredTagRange(tag, start, end),
  };
}

/** Resolves a supported example's specific or parent order position. */
function exampleOrderPosition(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): { position?: number; ambiguous?: readonly string[]; span?: Diagnostic["span"] } {
  const matches = exampleOrderMatches(tag, positions);
  const distinctPositions = new Set(matches.map(({ position }) => position));
  if (distinctPositions.size > 1) return ambiguousExampleOrder(tag, matches);
  return {
    position: matches[0]?.position ?? positions.get("example"),
  };
}

/** Resolves the configured tag-order position and label for one authored occurrence. */
function tagOrderPosition(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): {
  description: string;
  position?: number;
  ambiguous?: readonly string[];
  span?: Diagnostic["span"];
} {
  const description = `@${tag.name}`;
  if (!tag.known || !tag.enabled) return { description };
  if (tag.canonicalName === "remarks") {
    return {
      position: remarkOrderPosition(tag, positions),
      description: tag.remarkKind === undefined ? description : `@remarks ${tag.remarkKind}`,
    };
  }
  if (tag.canonicalName === "example") {
    return {
      ...exampleOrderPosition(tag, positions),
      description: tag.exampleLabels?.length
        ? `@example ${tag.exampleLabels.join(", ")}`
        : description,
    };
  }
  return { description };
}

/** Whether malformed grammar prevents reliable tag-order classification. */
function hasUnusableTagOrderHeader(tag: AuthoredTag, recordName: string): boolean {
  return Boolean(
    malformedTagHeaderDiagnostic(tag, recordName) ?? missingProseDividerDiagnostic(tag, recordName),
  );
}

/** Tracks the state needed to compare one ordered tag with its predecessor. */
interface TagOrderState {
  diagnostics: Diagnostic[];
  previous?: { position: number; description: string };
}

/** Adds order diagnostics for one reliably identified authored tag. */
function appendTagOrderDiagnostics(
  tag: AuthoredTag,
  recordName: string,
  positions: ReadonlyMap<string, number>,
  state: TagOrderState,
): void {
  if (hasUnusableTagOrderHeader(tag, recordName)) return;
  const current = tagOrderPosition(tag, positions);
  if (current.ambiguous) {
    state.diagnostics.push(
      grammarDiagnostic(
        "tag-order",
        `Example labels ${current.ambiguous.map((label) => JSON.stringify(label)).join(", ")} match different configured positions.`,
        recordName,
        current.span,
        tag.canonicalName,
      ),
    );
    return;
  }
  if (current.position === undefined) return;
  if (state.previous !== undefined && current.position < state.previous.position) {
    state.diagnostics.push(
      grammarDiagnostic(
        "tag-order",
        `Block tag "${current.description}" is out of the configured order after "${state.previous.description}".`,
        recordName,
        tag.span,
        tag.canonicalName,
      ),
    );
  }
  state.previous = { position: current.position, description: current.description };
}

/** Checks ordering across configured remark kinds and example labels. */
function tagOrderDiagnostics(
  recordInfo: CssDocIndex["records"][number],
  configuredOrder: readonly string[],
): Diagnostic[] {
  const state: TagOrderState = { diagnostics: [] };
  const positions = new Map(configuredOrder.map((entry, index) => [entry, index]));
  for (const tag of recordInfo.authoredDocTags ?? []) {
    appendTagOrderDiagnostics(tag, recordInfo.entry.name, positions, state);
  }
  return state.diagnostics;
}

/** Collects source-preserving diagnostics for unknown or disabled authored block tags. */
function authoredTagDiagnostics(index: CssDocIndex, ruleOptions?: RuleOptions): Diagnostic[] {
  const ruleOptionDiagnostics = index.records.flatMap((recordInfo) =>
    (recordInfo.authoredDocTags ?? []).flatMap((tag) => {
      if (!enabledAuthoredGrammarTag(tag)) return [];
      const formatDiagnostic = sinceFormatDiagnostic(
        tag,
        recordInfo.entry.name,
        ruleOptions?.sinceFormat,
      );
      const malformedHeader = malformedTagHeaderDiagnostic(tag, recordInfo.entry.name);
      return withAuthoredTag(
        [
          ...(formatDiagnostic ? [formatDiagnostic] : []),
          ...(malformedHeader
            ? []
            : propertySubjectDiagnostics(tag, recordInfo.entry.name, ruleOptions)),
        ],
        tag,
      );
    }),
  );
  return [
    ...index.records.flatMap((recordInfo) =>
      recordInfo.docPreludeSpan
        ? [
            grammarDiagnostic(
              "unattached-prose",
              "Text before the first block tag isn't attached to documentation.",
              recordInfo.entry.name,
              recordInfo.docPreludeSpan,
            ),
          ]
        : [],
    ),
    ...index.records.flatMap(authoredTagDiagnosticsForRecord),
    ...index.records.flatMap(customBlockDiagnostics),
    ...index.records.flatMap(consumedTokenSurfaceDiagnostics),
    ...index.records.flatMap(conflictingTokenDescriptionDiagnostics),
    ...index.records.flatMap(propertyDescriptorConflictDiagnostics),
    ...index.records.flatMap(invalidPropertySyntaxDiagnostics),
    ...index.records.flatMap(publicRefToPrivateAnnotationDiagnostics),
    ...index.records.flatMap(conflictingAnnotationDefinitionDiagnostics),
    ...conditionSurfaceDiagnostics(index),
    ...scopeSurfaceDiagnostics(index),
    ...modifierGuidanceDiagnostics(index),
    ...ruleOptionDiagnostics,
    ...(ruleOptions?.tagOrder?.length
      ? index.records.flatMap((recordInfo) =>
          tagOrderDiagnostics(recordInfo, ruleOptions.tagOrder ?? []),
        )
      : []),
  ];
}

/**
 * Check the indexed model for author-side hygiene issues, including missing summaries, undocumented
 * members, drift, and invalid defaults. Rules set to `off` are omitted; the remaining diagnostics
 * carry the configured severity.
 *
 * @param index - The records to check.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @param naming - Optional resolved naming conventions for records and parts.
 * @param structureIgnore - Class names or glob patterns exempt from structure selector checks.
 * @param siblingIndex - Project-wide records used for sibling references; defaults to `index`.
 * @param ruleOptions - Additional rule-specific options.
 * @param tagSeverities - Optional tag-scoped rule overrides, keyed by canonical tag name.
 * @param referenceLookup - Explicit workspace and provider scopes for inheritance references.
 * @returns Diagnostics for the indexed records.
 */
export function lintModel(
  index: CssDocIndex,
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
  naming?: ResolvedNaming,
  structureIgnore?: readonly string[],
  // The project-wide index, when linting one file of a multi-file set: lets `@structure` reference a
  // sibling component defined elsewhere. Defaults (in `record.model`) to `index` — single-sheet linting.
  siblingIndex?: CssDocIndex,
  ruleOptions?: RuleOptions,
  tagSeverities?: RuleSeveritiesByTag,
  referenceLookup?: ReferenceLookup,
): Diagnostic[] {
  const effectiveSeverities = { ...severities };
  if (
    ruleOptions?.tagOrder?.length &&
    !hasExplicitRuleSeverity(severities, "tag-order") &&
    effectiveSeverities["tag-order"] === "off"
  ) {
    effectiveSeverities["tag-order"] = "warn";
  }
  return applySeverities(
    [
      ...authoredTagDiagnostics(index, ruleOptions),
      ...record.model(
        index,
        naming,
        structureIgnore ?? ruleOptions?.structureIgnore,
        siblingIndex,
        ruleOptions,
        referenceLookup,
      ),
      ...modifier.model(index),
      ...part.model(index, naming),
      ...cssPart.model(index),
      ...customProperty.model(index),
    ],
    effectiveSeverities,
    tagSeverities,
    tagSeverities && Object.keys(tagSeverities).length > 0
      ? (diagnostic) => authoredTagForDiagnostic(index, diagnostic)
      : undefined,
  );
}

/**
 * Check custom-property assignments against the syntax of registered properties.
 *
 * @param assignments - Assignment sites to check.
 * @param index - The index containing property registrations.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @returns Enabled diagnostics with their resolved severity.
 */
export function checkPropertyAssignments(
  assignments: readonly PropertyAssignment[],
  index: CssDocIndex,
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
): Diagnostic[] {
  return applySeverities(
    assignments.flatMap((a) => customProperty.assignment(a, index)),
    severities,
  );
}

/**
 * Consumer-side diagnostics for class-attribute usage: unknown/deprecated modifiers, plus unknown
 * state classes (`statePrefixes`) and unknown BEM element classes, routed by the token's kind.
 *
 * @param usages - Class or attribute usage sites to check.
 * @param index - The index used to resolve components and their members.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @returns Enabled diagnostics with their resolved severity.
 */
export function checkClassUsage(
  usages: readonly ClassUsage[],
  index: CssDocIndex,
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
): Diagnostic[] {
  return applySeverities(
    usages.flatMap((usage) => {
      const elementDiags = elementUsage(usage, index);
      const kind = usage.base ? index.matcher.usageKind(usage.token, usage.base) : undefined;
      if (kind === "state") return [...elementDiags, ...stateUsage(usage, index)];
      if (kind === "element") return [...elementDiags, ...partUsage(usage, index)];
      return [...elementDiags, ...modifier.classUsage(usage, index)]; // modifier (self-guards for anything else)
    }),
    severities,
  );
}

/**
 * Check `var(--…)` references and their fallback values. Unknown-property checks are opt-in through
 * {@link UsageOptions}; fallback validation also uses the property's registered syntax when available.
 *
 * @param usages - Custom-property reference sites to check.
 * @param index - The index containing property registrations.
 * @param options - Consumer usage options, including the namespaces for unknown-property checks.
 * @param severities - Resolved rule severities; defaults to {@link DEFAULT_RULE_SEVERITIES}.
 * @returns Enabled diagnostics with their resolved severity.
 */
export function checkPropertyUsage(
  usages: readonly PropertyUsage[],
  index: CssDocIndex,
  options: UsageOptions = {},
  severities: RuleSeverities = DEFAULT_RULE_SEVERITIES,
): Diagnostic[] {
  return applySeverities(
    usages.flatMap((usage) => customProperty.propertyUsage(usage, index, options)),
    severities,
  );
}
