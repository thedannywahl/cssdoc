/**
 * `@cssdoc/providers` — the host-agnostic language-service core. It exposes diagnostics (author-side
 * hygiene and consumer-side usage), completions, hover, and definitions over a `@cssdoc/index`, built
 * from modular aspect modules. Every adapter — the Stylelint and ESLint plugins, and the language
 * server — is a thin translation of these into its host's API.
 *
 * @module \@cssdoc/providers
 */
import type { ExampleFilter } from "@cssdoc/core";
import { parseCssDocPropertyName } from "@cssdoc/core/lite";
import type {
  ClassUsage,
  CssDocIndex,
  Location,
  PropertyAssignment,
  PropertyUsage,
} from "@cssdoc/index";

import {
  cssPart,
  customProperty,
  elementUsage,
  func,
  modifier,
  part,
  partUsage,
  record,
  stateUsage,
} from "./aspects.ts";
import {
  DEFAULT_RULE_SEVERITIES,
  type Completion,
  type Diagnostic,
  type Hover,
  type HoverDetail,
  type HoverPresentation,
  type HoverSectionOrder,
  type HoverSections,
  type ResolvedNaming,
  type RuleOptions,
  type RuleSeverities,
  type RuleSeverity,
  type UsageOptions,
  hasExplicitRuleSeverity,
} from "./types.ts";

/** SemVer 2.0.0, including valid prerelease and build identifiers. */
const SEMVER_VERSION: RegExp =
  /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
/** Splits a version identifier from any malformed trailing prose. */
const ARGUMENT_WHITESPACE: RegExp = /\s/u;

export * from "./types.ts";
export * from "./syntax.ts";
export {
  highlightDirectives,
  highlightDocComment,
  type DirectiveHighlight,
  type DocHighlight,
} from "./highlighting.ts";
export { linkSyntax, mdnUrlForType } from "./mdn.ts";
export { applyDirectives, parseDirectives } from "./directives.ts";
export {
  cssPart,
  customProperty,
  elementUsage,
  func,
  modifier,
  part,
  partUsage,
  record,
  releaseStageCompletions,
  selectorDefines,
  stateUsage,
} from "./aspects.ts";

/**
 * Apply resolved rule severities to a batch of diagnostics: drop `off` rules, and stamp the configured
 * severity onto the rest. This is the single place severity/enablement is decided — every host inherits
 * it. Aspects emit a placeholder `warning`; this overrides it.
 */
function applySeverities(diagnostics: Diagnostic[], severities: RuleSeverities): Diagnostic[] {
  const configuredSeverities: Readonly<Record<string, RuleSeverity | undefined>> = severities;
  const out: Diagnostic[] = [];
  for (const d of diagnostics) {
    const severity = configuredSeverities[d.rule] ?? "warn";
    if (severity === "off") continue;
    out.push({ ...d, severity: severity === "error" ? "error" : "warning" });
  }
  return out;
}

/** Constructs one grammar diagnostic with the index's authored source location. */
function grammarDiagnostic(
  rule: string,
  message: string,
  recordName: string,
  span: Diagnostic["span"],
): Diagnostic {
  return { aspect: "grammar", rule, message, record: recordName, span, severity: "warning" };
}

/** Maps an authored tag-text range to its original source positions. */
function authoredTagRange(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  start: number,
  end: number,
): Diagnostic["span"] {
  const base = tag.span;
  if (!base) return undefined;
  const positionAt = (offset: number) => {
    let { line } = base.start;
    let { column } = base.start;
    for (let index = 0; index < offset; index++) {
      if (tag.text[index] === "\r") {
        if (tag.text[index + 1] === "\n" && index + 1 < offset) index++;
        line++;
        column = 1;
      } else if (tag.text[index] === "\n") {
        line++;
        column = 1;
      } else {
        column++;
      }
    }
    return { line, column };
  };
  return { start: positionAt(start), end: positionAt(end) };
}

/** Returns the source range of an argument token, when it occurs in the authored header. */
function argumentTokenRange(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  token: string,
): Diagnostic["span"] {
  const start = tag.text.indexOf(token, tag.text.indexOf("@") + tag.name.length + 1);
  return start === -1 ? tag.span : authoredTagRange(tag, start, start + token.length);
}

/** Applies the effective `@since` format without changing the authored value. */
function sinceFormatDiagnostic(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  recordName: string,
  format: RuleOptions["sinceFormat"],
): Diagnostic | undefined {
  if (tag.canonicalName !== "since" || format === undefined || format === "any") return undefined;
  const identifier = tag.argument.split(ARGUMENT_WHITESPACE, 1)[0];
  if (!identifier) return undefined;
  const pattern = format === "semver" ? SEMVER_VERSION : new RegExp(`^(?:${format.pattern})$`, "u");
  if (pattern.test(identifier)) return undefined;
  return grammarDiagnostic(
    "since-format",
    `@since value ${JSON.stringify(identifier)} does not match the configured format.`,
    recordName,
    argumentTokenRange(tag, identifier),
  );
}

/** Enforces the configured spelling and namespace for one documented custom property. */
function invalidPropertySubjectDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  subject: string,
): Diagnostic {
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Invalid custom-property subject ${JSON.stringify(subject)}.`,
    recordName,
    argumentTokenRange(tag, subject),
  );
}

/** Checks a custom property's authored prefix against the configured name form. */
function propertyFormDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  property: NonNullable<ReturnType<typeof parseCssDocPropertyName>>,
  form: RuleOptions["propertyNameForm"],
): Diagnostic | undefined {
  if ((form === "prefixed" && property.prefixed) || (form === "bare" && !property.prefixed)) {
    return undefined;
  }
  if (form === undefined || form === "either") return undefined;
  const requiredForm = form === "prefixed" ? "include" : "omit";
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Custom-property subject ${JSON.stringify(property.authoredName)} must ${requiredForm} the leading "--".`,
    recordName,
    argumentTokenRange(tag, property.authoredName),
  );
}

/** Checks whether a decoded property name has a configured namespace and nonempty suffix. */
function matchesPropertyNamespace(name: string, namespace: string): boolean {
  const prefix = `--${namespace}-`;
  return name.startsWith(prefix) && name.length > prefix.length;
}

/** Reports a custom property outside the configured decoded namespaces. */
function propertyNamespaceDiagnostic(
  tag: AuthoredTag,
  recordName: string,
  property: NonNullable<ReturnType<typeof parseCssDocPropertyName>>,
  options: RuleOptions | undefined,
): Diagnostic | undefined {
  const namespaces = options?.propertyNamespaces ?? [];
  if (
    namespaces.length === 0 ||
    namespaces.some((namespace) => matchesPropertyNamespace(property.canonicalName, namespace))
  ) {
    return undefined;
  }
  return grammarDiagnostic(
    "invalid-surface-subject",
    `Custom-property subject ${JSON.stringify(property.canonicalName)} must use one of the configured namespaces: ${namespaces.join(", ")}.`,
    recordName,
    argumentTokenRange(tag, property.authoredName),
  );
}

/** Enforces the configured spelling and namespace for one documented custom property. */
function propertySubjectDiagnostics(
  tag: AuthoredTag,
  recordName: string,
  options: RuleOptions | undefined,
): Diagnostic[] {
  if (tag.canonicalName !== "cssproperty") return [];
  const property = parseCssDocPropertyName(tag.argument);
  if (!property) {
    const subject = tag.argument.split(ARGUMENT_WHITESPACE, 1)[0] ?? "";
    return [invalidPropertySubjectDiagnostic(tag, recordName, subject)];
  }

  const formDiagnostic = propertyFormDiagnostic(
    tag,
    recordName,
    property,
    options?.propertyNameForm,
  );
  const namespaceDiagnostic = propertyNamespaceDiagnostic(tag, recordName, property, options);
  const diagnostics: Diagnostic[] = [];
  if (formDiagnostic) diagnostics.push(formDiagnostic);
  if (namespaceDiagnostic) diagnostics.push(namespaceDiagnostic);
  return diagnostics;
}

/** Classifies unknown and disabled tags and remark kinds without changing the parsed model. */
function authoredTagSupportDiagnostics(
  tag: NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number],
  recordName: string,
): Diagnostic[] {
  if (!tag.known) {
    return [
      grammarDiagnostic(
        "unknown-block-tag",
        `Unknown block tag "@${tag.name}".`,
        recordName,
        tag.span,
      ),
    ];
  }
  if (!tag.enabled) {
    return [
      grammarDiagnostic(
        "disabled-block-tag",
        `Block tag "@${tag.name}" is disabled.`,
        recordName,
        tag.span,
      ),
    ];
  }
  if (tag.canonicalName !== "remarks" || tag.remarkKind === undefined) return [];
  if (!tag.remarkKindKnown) {
    return [
      grammarDiagnostic(
        "unknown-remark-kind",
        `Unknown remark kind "${tag.remarkKind}".`,
        recordName,
        tag.span,
      ),
    ];
  }
  if (tag.remarkKindEnabled === false) {
    return [
      grammarDiagnostic(
        "disabled-remark-kind",
        `Remark kind "${tag.remarkKind}" is disabled.`,
        recordName,
        tag.span,
      ),
    ];
  }
  return [];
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
          ),
        );
      } else {
        singletonTags.add(tag.canonicalName);
      }
    }
    diagnostics.push(...authoredTagSupportDiagnostics(tag, recordInfo.entry.name));
  }
  return diagnostics;
}

/** The source-preserved representation of one authored block tag. */
type AuthoredTag = NonNullable<CssDocIndex["records"][number]["authoredDocTags"]>[number];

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

/** Resolves the configured tag-order position for one authored occurrence. */
function tagOrderPosition(
  tag: AuthoredTag,
  positions: ReadonlyMap<string, number>,
): { position?: number; ambiguous?: readonly string[]; span?: Diagnostic["span"] } {
  if (!tag.known || !tag.enabled) return {};
  if (tag.canonicalName === "remarks") {
    return { position: remarkOrderPosition(tag, positions) };
  }
  if (tag.canonicalName === "example") return exampleOrderPosition(tag, positions);
  return {};
}

/** Checks ordering across configured remark kinds and example labels. */
function tagOrderDiagnostics(
  recordInfo: CssDocIndex["records"][number],
  configuredOrder: readonly string[],
): Diagnostic[] {
  const positions = new Map(configuredOrder.map((entry, index) => [entry, index]));
  const diagnostics: Diagnostic[] = [];
  let previous: { position: number; description: string } | undefined;
  for (const tag of recordInfo.authoredDocTags ?? []) {
    const current = tagOrderPosition(tag, positions);
    if (current.ambiguous) {
      diagnostics.push(
        grammarDiagnostic(
          "tag-order",
          `Example labels ${current.ambiguous.map((label) => JSON.stringify(label)).join(", ")} match different configured positions.`,
          recordInfo.entry.name,
          current.span,
        ),
      );
      continue;
    }
    if (current.position === undefined) continue;
    const description =
      tag.canonicalName === "remarks" && tag.remarkKind !== undefined
        ? `@remarks ${tag.remarkKind}`
        : tag.canonicalName === "example" && tag.exampleLabels?.length
          ? `@example ${tag.exampleLabels.join(", ")}`
          : `@${tag.name}`;
    if (previous !== undefined && current.position < previous.position) {
      diagnostics.push(
        grammarDiagnostic(
          "tag-order",
          `Block tag "${description}" is out of the configured order after "${previous.description}".`,
          recordInfo.entry.name,
          tag.span,
        ),
      );
    }
    previous = { position: current.position, description };
  }
  return diagnostics;
}

/** Collects source-preserving diagnostics for unknown or disabled authored block tags. */
function authoredTagDiagnostics(index: CssDocIndex, ruleOptions?: RuleOptions): Diagnostic[] {
  const ruleOptionDiagnostics = index.records.flatMap((recordInfo) =>
    (recordInfo.authoredDocTags ?? []).flatMap((tag) => {
      if (!tag.known || !tag.enabled) return [];
      if (
        tag.canonicalName === "remarks" &&
        tag.remarkKind !== undefined &&
        (!tag.remarkKindKnown || tag.remarkKindEnabled === false)
      ) {
        return [];
      }
      const formatDiagnostic = sinceFormatDiagnostic(
        tag,
        recordInfo.entry.name,
        ruleOptions?.sinceFormat,
      );
      return [
        ...(formatDiagnostic ? [formatDiagnostic] : []),
        ...propertySubjectDiagnostics(tag, recordInfo.entry.name, ruleOptions),
      ];
    }),
  );
  return [
    ...index.records.flatMap(authoredTagDiagnosticsForRecord),
    ...ruleOptionDiagnostics,
    ...(ruleOptions?.tagOrder?.length
      ? index.records.flatMap((recordInfo) =>
          tagOrderDiagnostics(recordInfo, ruleOptions.tagOrder ?? []),
        )
      : []),
  ];
}

/** The aspect names covered, in a stable order (the extension point for future aspects). */
export const ASPECTS = [
  "record",
  "modifier",
  "part",
  "css-part",
  "custom-property",
  "structure",
  "function",
  "state",
  "condition",
] as const;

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
      ...record.model(index, naming, structureIgnore, siblingIndex, ruleOptions),
      ...modifier.model(index),
      ...part.model(index, naming),
      ...cssPart.model(index),
      ...customProperty.model(index),
    ],
    effectiveSeverities,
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
 * @param options - Consumer usage options, including the prefix for unknown-property checks.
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

/** Completions for a class attribute: modifiers of `base` when given, else the component classes. */
export function completeClasses(base: string | undefined, index: CssDocIndex): Completion[] {
  return base ? modifier.completions(base, index) : record.completions(index);
}

/** Completions for `var(--…)`: the declared custom properties. */
export function completeCustomProperties(index: CssDocIndex): Completion[] {
  return customProperty.completions(index);
}

/** Completions for a value position: the custom functions. */
export function completeFunctions(index: CssDocIndex): Completion[] {
  return func.completions(index);
}

/**
 * Hover for a class token: the modifier's docs, else the component's card.
 *
 * Component cards default to VS Code styling for compatibility. Pass `"markdown"` for portable
 * Markdown without VS Code icons or theme HTML.
 */
export function hoverForClass(
  base: string,
  token: string,
  index: CssDocIndex,
  detail: HoverDetail = "full",
  sections?: HoverSections,
  sectionOrder?: HoverSectionOrder,
  exampleFilter?: ExampleFilter | null,
  presentation?: HoverPresentation,
): Hover | undefined {
  return (
    modifier.hover(base, token, index) ??
    record.hover(base, index, detail, sections, sectionOrder, exampleFilter, presentation)
  );
}

/**
 * Hover for a `var(--…)` custom property. `valueIndex` (default `index`) supplies the value graph for
 * `var()` resolution — pass a project-wide index so a chain that runs through other sheets resolves.
 *
 * @param name - The custom-property name, including its `--` prefix.
 * @param index - The index containing the property documentation.
 * @param valueIndex - The index containing values to resolve; defaults to `index`.
 * @returns Hover content, or `undefined` if the property is neither documented nor in the value graph.
 */
export function hoverForCustomProperty(
  name: string,
  index: CssDocIndex,
  valueIndex: CssDocIndex = index,
): Hover | undefined {
  return customProperty.hover(name, index, valueIndex);
}

/** Hover for a custom function. */
export function hoverForFunction(name: string, index: CssDocIndex): Hover | undefined {
  return func.hover(name, index);
}

/** Definition of a class token: the modifier's rule, else the component's. */
export function definitionForClass(
  base: string,
  token: string,
  index: CssDocIndex,
): Location | undefined {
  return modifier.definition(base, token, index) ?? record.definition(base, index);
}

/** Definition of a custom property (its `@property` rule). */
export function definitionForCustomProperty(
  name: string,
  index: CssDocIndex,
): Location | undefined {
  return customProperty.definition(name, index);
}

/** Definition of a custom function (its `@function` rule). */
export function definitionForFunction(name: string, index: CssDocIndex): Location | undefined {
  return func.definition(name, index);
}
