/**
 * `@cssdoc/lint-core` — the author-side doc-comment-hygiene checks, as a thin façade over
 * `@cssdoc/providers`. It builds a `@cssdoc/index` from the CSS and maps the providers' author-side
 * (`lintModel`) diagnostics into a flat {@link Violation} list, which the Stylelint and ESLint adapters
 * translate into their host diagnostics. The rule logic itself lives in the aspect modules.
 *
 * @module \@cssdoc/lint-core
 */
import type {
  AuthorRuleId,
  CssDocConfiguration,
  CssDocEntry,
  CssInterpolationRange,
  CssParse,
  ModifierConventionInput,
} from "@cssdoc/core";
import { AUTHOR_RULE_NAMES, RULE_CATALOG } from "@cssdoc/core/lite";
import {
  createIndex,
  cssValueSites,
  indexFromEntries,
  replaceReferenceSource,
  type CssDocIndex,
  type CssValueSites,
  type ReferenceLookup,
  type SourceSpan,
} from "@cssdoc/index";
import {
  applyDirectives,
  checkPropertyAssignments,
  checkPropertyUsage,
  checkUndocumentedSelectorReferences,
  lintModel,
  resolveNaming,
  resolveRuleSeverities,
  validateRuleNames,
  type Diagnostic,
  type NamingRules,
  type RuleOptions,
  type ResolvedNaming,
  type RuleSeverities,
  type RuleSeverity,
  type RuleSeveritiesByTag,
  type Severity,
  type UndocumentedSelectorReference,
} from "@cssdoc/providers";

export type {
  NamingRules,
  RuleId,
  RuleOptions,
  RuleSeverities,
  RuleSeveritiesByTag,
  RuleSeverity,
  Severity,
} from "@cssdoc/providers";

/** The rules this package surfaces (doc-comment hygiene plus registered-property value checks). */
export type RuleName = AuthorRuleId;

/** Every rule name, in a stable order. */
export const RULE_NAMES: readonly RuleName[] = AUTHOR_RULE_NAMES;

/** One rule violation. */
export interface Violation {
  /** Which rule fired. */
  rule: RuleName;
  /** A human-readable message. */
  message: string;
  /** The record (component/utility/…) the violation is about. */
  record: string;
  /** Canonical authored tag scope for generic tag-aware rules. */
  tag?: string;
  /** The 1-based source line of the violation. */
  line: number;
  /** The full source range, when known — lets a host highlight just the offending span. */
  span?: SourceSpan;
  /** The resolved severity (`error` or `warning`). */
  severity: Severity;
  /** A deterministic source edit, when the rule can be repaired safely. */
  fix?: Diagnostic["fix"];
}

/** Options for {@link lintCssDocs}. */
export interface LintOptions {
  /** The tag configuration to parse with (custom tags, etc.). */
  configuration?: CssDocConfiguration;
  /** The modifier convention (BEM by default; `rscss`, `bare`, or a custom object). */
  modifierConvention?: ModifierConventionInput;
  /**
   * Per-rule severity (`off`/`warn`/`error`). Rules default to `warn`, except `missing-summary`,
   * which defaults to `off`.
   */
  rules?: Partial<Record<RuleName, RuleSeverity>>;
  /** Tag-scoped rule severities from the resolved cssdoc configuration. */
  ruleSeveritiesByTag?: RuleSeveritiesByTag;
  /** Rule-specific behavior options. */
  ruleOptions?: RuleOptions;
  /** Membership claim conflict and reciprocity policies. */
  membership?: NonNullable<RuleOptions["membership"]>;
  /** Name-case conventions to enforce (`component`/`part`); drives the `*-name-case` rules. */
  naming?: NamingRules;
  /** Class names exempt from the `structure-unknown-selector` rule (literal names or `*` globs). */
  structureIgnore?: readonly string[];
  /**
   * Components from upstream `providers` this scope consumes — added to the sibling set so a consumer
   * stylesheet can compose them without a false `structure-unknown-selector`. Resolve via
   * `resolveProviders` in `@cssdoc/config`.
   */
  providerEntries?: readonly CssDocEntry[];
  /** Other project records visible to relationship checks. */
  siblingEntries?: readonly CssDocEntry[];
  /** Explicit project and provider scopes for documentation inheritance diagnostics. */
  referenceLookup?: ReferenceLookup;
  /** Portable project key of this source, when the lookup includes it. */
  currentSourceKey?: string;
  /** Whether the implicit source-local reference scope is complete; defaults to true. */
  referenceScopeComplete?: boolean;
  /** The PostCSS parser (inject a dialect parser for `.scss`/`.less`; default `postcss.parse`). */
  parse?: CssParse;
  /** Dynamic ranges in the source projection. */
  interpolations?: readonly CssInterpolationRange[];
  /** Exclusive source offsets ending embedded record scopes. */
  recordEndOffsets?: readonly number[];
  /** Doc-comment offsets identifying generated template roots. */
  generatedRootOffsets?: readonly number[];
  /** Deferred host evidence, evaluated only when the corresponding rule is enabled. */
  undocumentedSelectorReferences?: (
    entries: readonly CssDocEntry[],
  ) => readonly UndocumentedSelectorReference[];
}

/** Inputs for linting an already indexed source with resolved host policy. */
export interface IndexedLintOptions {
  /** Source-local index used for authoring diagnostics. */
  index: CssDocIndex;
  /** Effective tag definitions used to validate directive scopes. */
  configuration?: CssDocConfiguration;
  /** Project and provider records visible to relationship checks. */
  siblingIndex: CssDocIndex;
  /** Effective rule severities, including explicit-rule metadata. */
  severities: RuleSeverities;
  /** Effective naming policy. */
  naming: ResolvedNaming;
  /** Optional ignored structure selectors. */
  structureIgnore?: readonly string[];
  /** Effective rule behavior. */
  ruleOptions?: RuleOptions;
  /** Tag-specific severity settings. */
  ruleSeveritiesByTag?: RuleSeveritiesByTag;
  /** Explicit project and provider lookup scopes. */
  referenceLookup?: ReferenceLookup;
  /** Whether all configured providers loaded successfully. */
  providerScopeComplete?: boolean;
  /** Parser used for the indexed CSS. */
  parse?: CssParse;
  /** Dynamic ranges in the indexed source projection. */
  interpolations?: readonly CssInterpolationRange[];
  /** Precomputed value sites for the same source and parser as the index. */
  valueSites?: CssValueSites;
  /** Deferred host evidence, evaluated only when the corresponding rule is enabled. */
  undocumentedSelectorReferences?: (
    entries: readonly CssDocEntry[],
  ) => readonly UndocumentedSelectorReference[];
}

/** Rules that cannot conclude a missing reference when a provider failed to load. */
const INCOMPLETE_PROVIDER_SCOPE_RULES: ReadonlySet<string> = new Set([
  "structure-unknown-selector",
  "missing-membership-reciprocity",
  "reference-not-found",
]);

/** An unknown structure selector cannot be decided when its name contains an interpolation. */
function hasDynamicStructureName(
  diagnostic: Diagnostic,
  css: string,
  interpolations: readonly CssInterpolationRange[] | undefined,
): boolean {
  if (diagnostic.rule !== "structure-unknown-selector") return false;
  const name = diagnostic.data?.maskedName;
  if (!name || !interpolations?.length) return false;
  let start = css.indexOf(name);
  while (start !== -1) {
    const position = start;
    if (
      interpolations.some((range) => range.start < position + name.length && range.end > position)
    ) {
      return true;
    }
    start = css.indexOf(name, start + 1);
  }
  return false;
}

/**
 * Run the shared authoring diagnostics and directives against an existing source index.
 *
 * @param css - Source corresponding to the index.
 * @param options - Indexes, parser, and resolved lint policy.
 * @returns Provider diagnostics, retaining their original spans and structured payloads.
 */
export function lintIndexedCssDocs(css: string, options: IndexedLintOptions): Diagnostic[] {
  const { index, siblingIndex, severities, naming, parse } = options;
  const { assignments, usages } =
    options.valueSites ?? cssValueSites(css, { parse, interpolations: options.interpolations });
  const model = lintModel(
    index,
    severities,
    naming,
    options.structureIgnore,
    siblingIndex,
    options.ruleOptions,
    options.ruleSeveritiesByTag,
    options.referenceLookup,
  );
  const scopedModel = model.filter(
    (diagnostic) =>
      (options.providerScopeComplete !== false ||
        !INCOMPLETE_PROVIDER_SCOPE_RULES.has(diagnostic.rule)) &&
      !hasDynamicStructureName(diagnostic, css, options.interpolations),
  );
  return applyDirectives(
    [
      ...scopedModel,
      ...checkPropertyAssignments(assignments, index, severities),
      ...checkPropertyUsage(
        usages,
        index,
        { propertyNamespaces: options.ruleOptions?.propertyNamespaces },
        severities,
      ),
      ...(severities["undocumented-template-selector"] !== "off" &&
      options.undocumentedSelectorReferences
        ? checkUndocumentedSelectorReferences(
            css,
            options.undocumentedSelectorReferences(index.entries),
            severities,
          )
        : []),
    ],
    css,
    severities["cssdoc-directive"],
    options.configuration,
  );
}

/** Configuration-file operations needed to resolve lint policy without depending on its loader. */
export interface LintPolicySource {
  /** Parser and tag configuration. */
  toConfiguration: () => CssDocConfiguration;
  /** Global explicit rule severities. */
  readonly ruleSeverities: Readonly<Record<string, RuleSeverity>>;
  /** Global rule behavior options. */
  readonly ruleOptions: Readonly<RuleOptions>;
  /** Global naming policies. */
  readonly naming: Readonly<NamingRules>;
  /** Project membership policy. */
  readonly membership: NonNullable<RuleOptions["membership"]>;
  /** Effective rule severities for a source file. */
  ruleSeveritiesForFile: (filePath: string) => Record<string, RuleSeverity>;
  /** Effective rule and naming policy for a source file. */
  lintPolicyForFile: (filePath: string) => { naming: NamingRules; ruleOptions: RuleOptions };
  /** Effective tag severities, with host rule severities taking precedence. */
  ruleSeveritiesByTagForFile: (
    filePath?: string,
    hostRules?: Readonly<Record<string, RuleSeverity | undefined>>,
  ) => Record<string, Record<string, RuleSeverity>>;
}

/** Rejects parser policy in host-level overrides. */
function validateHostParserPolicy(host: {
  ruleOptions?: Omit<RuleOptions, "structureIgnore">;
}): void {
  if (
    "modifierConvention" in host ||
    "structureIgnore" in host ||
    (host.ruleOptions && "structureIgnore" in host.ruleOptions)
  ) {
    throw new TypeError("Configure modifierConvention and structureIgnore in cssdoc.json.");
  }
}

/**
 * Resolve one file's configuration and host overrides into lint options.
 *
 * @param config - Effective configuration and file-override resolver.
 * @param filePath - Source path, or undefined when the host has no filename.
 * @param host - Host options applied after file configuration.
 * @returns Options for the shared authoring lint pipeline.
 */
export function lintOptionsForFile(
  config: LintPolicySource,
  filePath?: string,
  host: Omit<
    LintOptions,
    "configuration" | "modifierConvention" | "structureIgnore" | "ruleOptions"
  > & { ruleOptions?: Omit<RuleOptions, "structureIgnore"> } = {},
): LintOptions {
  validateHostParserPolicy(host);
  const configuration = config.toConfiguration();
  const policy = filePath
    ? config.lintPolicyForFile(filePath)
    : { naming: config.naming, ruleOptions: config.ruleOptions };
  const ruleOptions = {
    ...policy.ruleOptions,
    ...host.ruleOptions,
    ...(host.ruleOptions?.values
      ? { values: { ...policy.ruleOptions.values, ...host.ruleOptions.values } }
      : {}),
    ...(host.ruleOptions?.sealed
      ? { sealed: { ...policy.ruleOptions.sealed, ...host.ruleOptions.sealed } }
      : {}),
  };
  return {
    ...host,
    configuration,
    rules: {
      ...(filePath ? config.ruleSeveritiesForFile(filePath) : config.ruleSeverities),
      ...host.rules,
    },
    ruleSeveritiesByTag: mergeTagSeverities(
      configuration,
      config.ruleSeveritiesByTagForFile(filePath, host.rules),
      host.ruleSeveritiesByTag,
    ),
    ruleOptions,
    membership: { ...config.membership, ...host.ruleOptions?.membership, ...host.membership },
    modifierConvention: configuration.modifierConvention,
    naming: { ...policy.naming, ...host.naming },
    structureIgnore: ruleOptions.structureIgnore,
  };
}

/**
 * Merge host tag severities over configuration after resolving tag aliases.
 *
 * @param configuration - The effective tag vocabulary.
 * @param base - Canonical severities from the configuration.
 * @param override - Host-provided severities.
 * @returns Merged severities keyed by canonical tag name.
 * @throws If a host tag or rule is unknown, or a canonical tag is named twice.
 */
export function mergeTagSeverities(
  configuration: CssDocConfiguration,
  base: RuleSeveritiesByTag,
  override?: RuleSeveritiesByTag,
): RuleSeveritiesByTag {
  const merged: Record<string, Record<string, RuleSeverity | undefined>> = {};
  for (const [tag, rules] of Object.entries(base)) merged[tag] = { ...rules };
  const seen = new Set<string>();
  for (const [tag, rules] of Object.entries(override ?? {})) {
    const definition = configuration.tryGetTagDefinition(tag);
    if (!definition || definition.syntaxKind === "inline") {
      throw new TypeError(`Unknown block tag ${JSON.stringify(tag)} in ruleSeveritiesByTag.`);
    }
    const canonical = definition.canonicalName;
    if (seen.has(canonical)) {
      throw new TypeError(
        `Duplicate tag ${JSON.stringify(canonical)} in ruleSeveritiesByTag after alias resolution.`,
      );
    }
    seen.add(canonical);
    validateRuleNames(rules, `ruleSeveritiesByTag.${tag}`);
    validateHostTagRules(canonical, rules);
    merged[canonical] = { ...merged[canonical], ...rules };
  }
  return merged;
}

/** Rejects host severity settings that cannot apply to the selected block tag. */
function validateHostTagRules(
  tag: string,
  rules: Readonly<Record<string, RuleSeverity | undefined>>,
): void {
  const catalog: Readonly<
    Record<string, { severity: RuleSeverity; tags?: "*" | readonly string[] }>
  > = RULE_CATALOG;
  for (const rule of Object.keys(rules)) {
    const applicable = catalog[rule]?.tags;
    if (applicable === undefined) {
      throw new TypeError(`Rule ${JSON.stringify(rule)} doesn't support tag-scoped severities.`);
    }
    if (applicable !== "*" && !applicable.includes(tag)) {
      throw new TypeError(`Rule ${JSON.stringify(rule)} doesn't report for "@${tag}".`);
    }
  }
}

/**
 * Check a CSS string for doc-comment hygiene and registered-property value problems. Inline cssdoc
 * directives filter the resulting diagnostics. Parse errors from the selected CSS parser propagate.
 *
 * @param css - The CSS source.
 * @param options - Parser, rule severity, naming, and provider options.
 * @returns Enabled violations, with 1-based lines and source spans when available.
 */
export function lintCssDocs(css: string, options: LintOptions = {}): Violation[] {
  const index = createIndex(css, {
    file: options.currentSourceKey,
    configuration: options.configuration,
    modifierConvention: options.modifierConvention,
    parse: options.parse,
    interpolations: options.interpolations,
    recordEndOffsets: options.recordEndOffsets,
    generatedRootOffsets: options.generatedRootOffsets,
  });
  const severities = resolveRuleSeverities(options.rules);
  const naming = resolveNaming(options.naming);
  const extraEntries = [...(options.siblingEntries ?? []), ...(options.providerEntries ?? [])];
  const siblingIndex =
    extraEntries.length > 0
      ? indexFromEntries([...index.entries, ...extraEntries], undefined, undefined, index.matcher)
      : index;
  const diagnostics = lintIndexedCssDocs(css, {
    index,
    configuration: options.configuration,
    siblingIndex,
    severities,
    naming,
    structureIgnore: options.structureIgnore,
    ruleOptions: {
      ...options.ruleOptions,
      ...(options.membership ? { membership: options.membership } : {}),
    },
    ruleSeveritiesByTag: options.ruleSeveritiesByTag,
    referenceLookup: currentReferenceLookup(index, options),
    parse: options.parse,
    interpolations: options.interpolations,
    undocumentedSelectorReferences: options.undocumentedSelectorReferences,
  });
  return diagnostics.map((d) => {
    const rule = RULE_NAMES.find((name) => name === d.rule);
    if (rule === undefined) throw new Error(`Unexpected author-side rule: ${d.rule}`);
    return {
      rule,
      message: d.message,
      record: d.record ?? "",
      ...(d.tag === undefined ? {} : { tag: d.tag }),
      line: d.span?.start.line ?? 1,
      span: d.span,
      severity: d.severity,
      fix: d.fix,
    };
  });
}

/** Replaces the current source or marks the lookup incomplete during partial analysis. */
function currentReferenceLookup(
  index: CssDocIndex,
  options: LintOptions,
): ReferenceLookup | undefined {
  const lookup = options.referenceLookup;
  if (options.referenceScopeComplete === false) {
    return {
      ...lookup,
      workspace: {
        complete: false,
        sources: [...(lookup?.workspace.sources ?? []), { index }],
      },
    };
  }
  if (!lookup || options.currentSourceKey === undefined) return lookup;
  return replaceReferenceSource(lookup, options.currentSourceKey, index);
}
