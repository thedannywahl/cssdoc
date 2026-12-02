/**
 * The provider vocabulary — the host-neutral diagnostic, completion, and hover shapes every aspect
 * produces and every adapter (ESLint, Stylelint, the language server) translates into its own API.
 *
 * @module
 */
import { RULE_DEFAULT_SEVERITIES } from "@cssdoc/core/lite";
import type { RuleId, RuleSeverity } from "@cssdoc/core/lite";
import type { SourceSpan } from "@cssdoc/index";

/** Diagnostic severity. */
export type Severity = "error" | "warning";

/** A source edit a host can apply to repair a diagnostic. */
export interface TextEdit {
  /** The range to replace; use a zero-length span for insertion. */
  span: SourceSpan;
  /** Replacement text for the range. */
  text: string;
}

/** A deterministic fix for a diagnostic. */
export interface DiagnosticFix {
  /** One or more edits to apply atomically. */
  edits: readonly TextEdit[];
}

export type { RuleId, RuleSeverity } from "@cssdoc/core/lite";

/** A resolved severity for every rule. */
export type RuleSeverities = Record<RuleId, RuleSeverity>;

/** Explicit rule severity overrides by canonical authored tag name. */
export type RuleSeveritiesByTag = Readonly<
  Record<string, Readonly<Record<string, RuleSeverity | undefined>>>
>;

/** Explicit overrides stay associated with resolved maps for options with conditional defaults. */
const explicitRuleSeverities = new WeakMap<RuleSeverities, ReadonlySet<string>>();

/** Whether a resolved severity map contains an explicit override for one rule. */
export function hasExplicitRuleSeverity(severities: RuleSeverities, rule: RuleId): boolean {
  return explicitRuleSeverities.get(severities)?.has(rule) ?? false;
}

/**
 * The default rule severities. `unknown-modifier` defaults to `warn` — safe under the BEM default's
 * strong `--` signal; lower it to `off` for weak-signal conventions (bare/OOCSS) where every chained
 * class is a candidate. `unknown-custom-property` stays `off` (it needs an opt-in `propertyPrefix`).
 */
export const DEFAULT_RULE_SEVERITIES: RuleSeverities = RULE_DEFAULT_SEVERITIES;

/** Optional lint behavior knobs for rule families with policy choices. */
export interface RuleOptions {
  /** Membership relationship resolution policies. */
  membership?: {
    conflicts?: "unresolved" | "prefer-child" | "prefer-unique-parent";
    reciprocity?: "infer" | "require";
  };
  /** Value-keyword policy used by decorator checks. */
  values?: {
    /** Whether `inherit` is allowed where reset-like keywords are otherwise disallowed. */
    allowInherit?: boolean;
  };
  /** Sealed-mode policy placeholder for compatibility tuning. */
  sealed?: {
    /** strict: flag all reset-like keywords; compat: keep legacy behavior hooks. */
    mode?: "strict" | "compat";
  };
  /** Ordered tag occurrences checked by `tag-order`. */
  tagOrder?: readonly string[];
  /** Accepted authored spelling for CSS custom-property subjects. */
  propertyNameForm?: "either" | "prefixed" | "bare";
  /** Required namespaces for documented custom-property names. */
  propertyNamespaces?: readonly string[];
  /** External class names exempt from structure selector checks. */
  structureIgnore?: readonly string[];
  /** Accepted format for `@since` values. */
  sinceFormat?: SinceFormat;
}

/** Custom regular-expression policy for `@since` values. */
export interface SinceFormatPattern {
  /** JavaScript regular-expression source, compiled in Unicode mode. */
  pattern: string;
}

/** Accepted version policy for `@since` values. */
export type SinceFormat = "any" | "semver" | SinceFormatPattern;

/** Resolved rule options with defaults applied. */
export interface ResolvedRuleOptions {
  /** Resolved reset-value policy. */
  values: {
    /** Whether `inherit` is allowed. */
    allowInherit: boolean;
  };
  /** Resolved sealed-rule policy. */
  sealed: {
    /** The selected sealed-rule mode. */
    mode: "strict" | "compat";
  };
  /** Ordered tag occurrences; an empty list selects no entries. */
  tagOrder: readonly string[];
  /** Accepted custom-property subject spelling. */
  propertyNameForm: "either" | "prefixed" | "bare";
  /** Required documented-property namespaces. */
  propertyNamespaces: readonly string[];
  /** Accepted `@since` format. */
  sinceFormat: SinceFormat;
  /** Resolved membership relationship policies. */
  membership: {
    conflicts: "unresolved" | "prefer-child" | "prefer-unique-parent";
    reciprocity: "infer" | "require";
  };
}

/** Default rule options used when config omits `ruleOptions`. */
export const DEFAULT_RULE_OPTIONS: ResolvedRuleOptions = {
  values: { allowInherit: false },
  sealed: { mode: "strict" },
  tagOrder: [],
  propertyNameForm: "either",
  propertyNamespaces: [],
  sinceFormat: "any",
  membership: { conflicts: "unresolved", reciprocity: "infer" },
};

/** Resolves membership policy options without widening rule-family merging. */
function resolveMembershipOptions(
  options: RuleOptions | undefined,
): ResolvedRuleOptions["membership"] {
  return {
    conflicts: options?.membership?.conflicts ?? DEFAULT_RULE_OPTIONS.membership.conflicts,
    reciprocity: options?.membership?.reciprocity ?? DEFAULT_RULE_OPTIONS.membership.reciprocity,
  };
}

/** Merge user rule options over defaults. */
export function resolveRuleOptions(options?: RuleOptions): ResolvedRuleOptions {
  return {
    values: {
      allowInherit: options?.values?.allowInherit ?? DEFAULT_RULE_OPTIONS.values.allowInherit,
    },
    sealed: { mode: options?.sealed?.mode ?? DEFAULT_RULE_OPTIONS.sealed.mode },
    membership: resolveMembershipOptions(options),
    ...resolveAdditionalRuleOptions(options),
  };
}

/** Resolves the additive 1.0 policy options. */
function resolveAdditionalRuleOptions(
  options?: RuleOptions,
): Pick<
  ResolvedRuleOptions,
  "tagOrder" | "propertyNameForm" | "propertyNamespaces" | "sinceFormat"
> {
  return {
    tagOrder: options?.tagOrder ?? DEFAULT_RULE_OPTIONS.tagOrder,
    propertyNameForm: options?.propertyNameForm ?? DEFAULT_RULE_OPTIONS.propertyNameForm,
    propertyNamespaces: options?.propertyNamespaces ?? DEFAULT_RULE_OPTIONS.propertyNamespaces,
    sinceFormat: options?.sinceFormat ?? DEFAULT_RULE_OPTIONS.sinceFormat,
  };
}

/**
 * Validate rule names in a host-provided option map.
 *
 * @param rules - Rule names to validate.
 * @param path - Option path to include in errors.
 * @throws If a rule isn't in the catalog.
 */
export function validateRuleNames(rules: Readonly<Record<string, unknown>>, path: string): void {
  for (const rule of Object.keys(rules)) {
    if (!Object.hasOwn(DEFAULT_RULE_SEVERITIES, rule)) {
      throw new TypeError(`Unknown rule ${JSON.stringify(rule)} in ${path}.`);
    }
  }
}

/**
 * Merge per-rule overrides over {@link DEFAULT_RULE_SEVERITIES}. A `boolean` override is accepted for
 * back-compat: `false` → `off`, `true` → the rule's default.
 *
 * @throws If an override names an unknown rule.
 */
export function resolveRuleSeverities(
  overrides?: Partial<Record<RuleId, RuleSeverity | boolean>>,
): RuleSeverities {
  const resolved: RuleSeverities & Record<string, RuleSeverity | undefined> = {
    ...DEFAULT_RULE_SEVERITIES,
  };
  const defaults: Readonly<Record<string, RuleSeverity | undefined>> = DEFAULT_RULE_SEVERITIES;
  const explicitRules = new Set<string>();
  if (!overrides) {
    explicitRuleSeverities.set(resolved, explicitRules);
    return resolved;
  }
  validateRuleNames(overrides, "rules");
  for (const [rule, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    explicitRules.add(rule);
    if (typeof value === "boolean") resolved[rule] = value ? defaults[rule] : "off";
    else resolved[rule] = value;
  }
  explicitRuleSeverities.set(resolved, explicitRules);
  return resolved;
}

/** One diagnostic from an aspect. */
export interface Diagnostic {
  /** The aspect that produced it (e.g. `modifier`). */
  aspect: string;
  /** The rule name (e.g. `unknown-modifier`). */
  rule: string;
  /** A human-readable message. */
  message: string;
  /** The record it concerns, when applicable. */
  record?: string;
  /** Canonical authored tag scope for generic tag-aware rules. */
  tag?: string;
  /** The source span, when known (author-side comes from the index; usage-side from the usage). */
  span?: SourceSpan;
  /** Severity (defaults to `warning`). */
  severity: Severity;
  /** A deterministic source edit, when the rule can be repaired safely. */
  fix?: DiagnosticFix;
  /**
   * Optional structured payload for consumers. `maskedName` is the class token as it appears in the
   * linted (possibly projected) source, so the language server can restore an embedded `${…}`
   * interpolation for display instead of the masked filler.
   */
  data?: {
    /** Class token as it appears in the linted source. */
    maskedName?: string;
  };
}

/** What kind of thing a completion inserts. */
export type CompletionKind =
  | "component"
  | "modifier"
  | "part"
  | "property"
  | "function"
  | "state"
  | "stage";

/** One completion item. */
export interface Completion {
  /** The text to insert (e.g. `-color-secondary`, `--value`). */
  label: string;
  /** Category of the suggested item. */
  kind: CompletionKind;
  /** A short type/hint shown beside the label. */
  detail?: string;
  /** Markdown documentation. */
  documentation?: string;
  /** Whether the item is deprecated. */
  deprecated?: boolean;
  /** Editor sort hint, for grouping (e.g. direct modifiers before global ones). */
  sortText?: string;
}

/** Hover content (markdown). */
export interface Hover {
  /** Markdown content to display. */
  contents: string;
}

/**
 * How much a component hover card shows. `compact` is the header, summary, deprecation, and a facet
 * count line; `full` expands every facet that has content into a labelled section; `custom` takes a
 * per-section {@link HoverSections} map. A shippable stand-in for VS Code's not-yet-stable
 * hover-verbosity control.
 */
export type HoverDetail = "compact" | "full" | "custom";

/** Presentation used for component hover cards. */
export type HoverPresentation = "vscode" | "markdown";

/**
 * Per-section visibility for the `custom` hover detail. `auto` shows the section only when it has
 * content (what `full` does for every section); `on` always shows it (empty sections render a
 * placeholder); `off` hides it. Keys are the card's section names — see {@link HOVER_SECTION_KEYS}.
 */
export type HoverSectionMode = "on" | "off" | "auto";
/** Visibility settings keyed by hover section name. */
export type HoverSections = Record<string, HoverSectionMode>;

/** The card's section keys, in default render order — the `custom` map is keyed by these. */
export const HOVER_SECTION_KEYS = [
  "summary",
  "deprecated",
  "remarks",
  "accessibility",
  "modifiers",
  "parts",
  "shadowParts",
  "pseudoElements",
  "states",
  "customProperties",
  "functions",
  "slots",
  "animations",
  "layers",
  "conditions",
  "see",
  "todos",
  "structure",
  "examples",
] as const;

/** One hover-card section name. */
export type HoverSectionKey = (typeof HOVER_SECTION_KEYS)[number];

/**
 * The order sections render in the hover card, and which ones render. Defaults to
 * {@link HOVER_SECTION_KEYS}; supply a subset/reordering to move or drop sections (unlisted sections are
 * omitted). The fixed header (name · kind · release stage · since) always leads.
 */
export type HoverSectionOrder = readonly HoverSectionKey[];

/** Options that tune usage checks. */
export interface UsageOptions {
  /**
   * When set, a `var(--name)` whose name starts with this prefix but isn't a declared custom property
   * is flagged as unknown. Off by default, since consumed properties are often external tokens.
   */
  propertyPrefix?: string;
}

/**
 * A required name case: a built-in preset, or a custom regular-expression source string tested
 * against the class name. `(string & {})` keeps preset autocomplete while accepting any pattern.
 */
export type NameCase = "pascalCase" | "camelCase" | "lowercase" | (string & {});

/** Which class names a `naming` convention enforces. Absent members aren't checked. */
export interface NamingRules {
  /** The component base-class name (e.g. SUIT `Card` → `pascalCase`). */
  component?: NameCase;
  /** Sub-element part class names. */
  part?: NameCase;
}

/** The built-in name-case patterns, tested against a class name without its leading dot. */
export const NAME_CASE_PRESETS: Record<string, RegExp> = {
  pascalCase: /^[A-Z][0-9A-Za-z]*$/u,
  camelCase: /^[a-z][0-9A-Za-z]*$/u,
  // Lowercase letters, digits, and hyphens — the common CSS/kebab class shape.
  lowercase: /^[a-z][a-z0-9-]*$/u,
};

/** A {@link NamingRules} compiled to regexes (custom patterns compiled from their source). */
export interface ResolvedNaming {
  /** Pattern for component base-class names, when configured. */
  component?: RegExp;
  /** Pattern for part names, when configured. */
  part?: RegExp;
}

/** Compile one {@link NameCase} to a regex: a preset, else the string as a custom pattern. */
function compileNameCase(spec: NameCase | undefined): RegExp | undefined {
  if (spec === undefined || spec === "") return undefined;
  if (spec in NAME_CASE_PRESETS) return NAME_CASE_PRESETS[spec];
  try {
    // Custom user pattern. Tested only against short class names; still the user's own config.
    return new RegExp(spec, "u");
  } catch {
    return undefined; // an invalid pattern disables the check rather than throwing
  }
}

/** Compile {@link NamingRules} to regexes once, for the record/part name-case checks. */
export function resolveNaming(naming?: NamingRules): ResolvedNaming {
  return { component: compileNameCase(naming?.component), part: compileNameCase(naming?.part) };
}
