import { ExampleFilter } from "@cssdoc/core-019";
import { ClassUsage, CssDocIndex, Location, Location as Location$1, PropertyAssignment, PropertyUsage, SourceSpan, SourceSpan as SourceSpan$1 } from "@cssdoc/index-019";
/** Diagnostic severity. */
export type Severity = "error" | "warning";
/** A source edit a host can apply to repair a diagnostic. */
export interface TextEdit {
  /** The range to replace; use a zero-length span for insertion. */
  span: SourceSpan$1;
  /** Replacement text for the range. */
  text: string;
}
/** A deterministic fix for a diagnostic. */
export interface DiagnosticFix {
  /** One or more edits to apply atomically. */
  edits: readonly TextEdit[];
}
/** A configurable per-rule severity — `off` suppresses the rule entirely. */
export type RuleSeverity = "off" | "warn" | "error";
/**
 * Every rule id an aspect can emit, author-side and consumer-side. A superset of `@cssdoc/lint-core`'s
 * author-side `RuleName` (which omits the consumer-side `unknown-modifier`/`deprecated-modifier` and
 * the opt-in `unknown-custom-property`).
 */
export type RuleId = "missing-summary" | "undocumented-modifier" | "deprecated-requires-canonical" | "alias-requires-canonical" | "name-not-in-css" | "unknown-modifier" | "deprecated-modifier" | "disallowed-element" | "unknown-state" | "unknown-part" | "undocumented-part" | "undocumented-css-part" | "component-name-case" | "part-name-case" | "duplicate-record-id" | "duplicate-record-id-cross-kind" | "structure-unknown-selector" | "structure-unknown-record" | "structure-ambiguous-record" | "invalid-default-value" | "invalid-property-value" | "invalid-fallback-value" | "unknown-custom-property" | "unknown-annotation-ref" | "readonly-redefinition" | "sealed-reset-value" | "member-of-unknown-component" | "private-member-orphaned" | "members-unknown-component" | "affects-unknown-component" | "conflicting-global-modifier" | "cssdoc-directive";
/** A resolved severity for every rule. */
export type RuleSeverities = Record<RuleId, RuleSeverity>;
/**
 * The default rule severities. `unknown-modifier` defaults to `warn` — safe under the BEM default's
 * strong `--` signal; lower it to `off` for weak-signal conventions (bare/OOCSS) where every chained
 * class is a candidate. `unknown-custom-property` stays `off` (it needs an opt-in `propertyPrefix`).
 */
export declare const DEFAULT_RULE_SEVERITIES: RuleSeverities;
/** Optional lint behavior knobs for rule families with policy choices. */
export interface RuleOptions {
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
}
/** Resolved rule options with defaults applied. */
export interface ResolvedRuleOptions {
  values: {
    allowInherit: boolean;
  };
  sealed: {
    mode: "strict" | "compat";
  };
}
/** Default rule options used when config omits `ruleOptions`. */
export declare const DEFAULT_RULE_OPTIONS: ResolvedRuleOptions;
/** Merge user rule options over defaults. */
export declare function resolveRuleOptions(options?: RuleOptions): ResolvedRuleOptions;
/**
 * Merge per-rule overrides over {@link DEFAULT_RULE_SEVERITIES}. A `boolean` override is accepted for
 * back-compat: `false` → `off`, `true` → the rule's default.
 */
export declare function resolveRuleSeverities(overrides?: Partial<Record<RuleId, RuleSeverity | boolean>>): RuleSeverities;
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
  /** The source span, when known (author-side comes from the index; usage-side from the usage). */
  span?: SourceSpan$1;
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
    maskedName?: string;
  };
}
/** What kind of thing a completion inserts. */
export type CompletionKind = "component" | "modifier" | "part" | "property" | "function" | "state";
/** One completion item. */
export interface Completion {
  /** The text to insert (e.g. `-color-secondary`, `--value`). */
  label: string;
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
  contents: string;
}
/**
 * How much a component hover card shows. `compact` is the header, summary, deprecation, and a facet
 * count line; `full` expands every facet that has content into a labelled section; `custom` takes a
 * per-section {@link HoverSections} map. A shippable stand-in for VS Code's not-yet-stable
 * hover-verbosity control.
 */
export type HoverDetail = "compact" | "full" | "custom";
/**
 * Per-section visibility for the `custom` hover detail. `auto` shows the section only when it has
 * content (what `full` does for every section); `on` always shows it (empty sections render a
 * placeholder); `off` hides it. Keys are the card's section names — see {@link HOVER_SECTION_KEYS}.
 */
export type HoverSectionMode = "on" | "off" | "auto";
export type HoverSections = Record<string, HoverSectionMode>;
/** The card's section keys, in default render order — the `custom` map is keyed by these. */
export declare const HOVER_SECTION_KEYS: readonly ["summary", "deprecated", "remarks", "accessibility", "modifiers", "parts", "shadowParts", "pseudoElements", "states", "customProperties", "functions", "slots", "animations", "layers", "conditions", "see", "todos", "structure", "examples"];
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
export declare const NAME_CASE_PRESETS: Record<string, RegExp>;
/** A {@link NamingRules} compiled to regexes (custom patterns compiled from their source). */
export interface ResolvedNaming {
  component?: RegExp;
  part?: RegExp;
}
/** Compile {@link NamingRules} to regexes once, for the record/part name-case checks. */
export declare function resolveNaming(naming?: NamingRules): ResolvedNaming;
/** The result of matching a value against a syntax. */
export interface SyntaxMatch {
  /** Whether the value conforms. True when skipped — we don't flag what we can't check. */
  ok: boolean;
  /** True when the value couldn't be checked statically (universal `*`, `var()`/`env()`, CSS-wide keyword). */
  skipped: boolean;
}
/**
 * Whether `value` conforms to a `@property` `syntax` string (e.g. `<length>`, `<color> | none`,
 * `<length>+`). Universal syntax (`*`), substitution values, and CSS-wide keywords are skipped.
 *
 * @param syntax - The `@property` `syntax` descriptor.
 * @param value - The CSS value to check.
 * @returns Whether it matches, and whether the check was skipped.
 */
export declare function matchesSyntax(syntax: string, value: string): SyntaxMatch;
/** The MDN reference URL for a bare CSS value-type name (e.g. `color`, `length-percentage`). */
export declare function mdnUrlForType(type: string): string;
/**
 * Rewrite each `<type>` token in a `syntax` descriptor via `renderLink`, leaving the rest untouched.
 * `renderLink` receives the bare type name and its MDN URL and returns the replacement for `<type>`
 * (including the angle brackets). Non-`<type>` text (e.g. `|`, `+`, `#`) passes through verbatim.
 *
 * @param syntax - The `@property` syntax descriptor, e.g. `<color> | <length>`.
 * @param renderLink - Builds the replacement for one `<type>` token.
 * @returns The descriptor with each `<type>` replaced.
 */
export declare function linkSyntax(syntax: string, renderLink: (type: string, url: string) => string): string;
type DirectiveKind = "disable" | "enable" | "disable-line" | "disable-next-line" | "expect-error";
interface Directive {
  kind: DirectiveKind;
  /** Rule ids the directive scopes to, or `null` for every rule. */
  rules: string[] | null;
  /** The author's justification, from a trailing ` - <reason>` on the directive, when present. */
  reason?: string;
  /** 1-based line the comment starts / ends on. */
  startLine: number;
  endLine: number;
}
/** Parse every `cssdoc-*` directive comment out of a CSS source. */
export declare function parseDirectives(source: string): Directive[];
/**
 * Drop diagnostics suppressed by directive comments in `source`, and add a `cssdoc-directive`
 * diagnostic for any `cssdoc-expect-error` that matched nothing.
 *
 * @param diagnostics - The diagnostics to filter (author-side, with CSS spans).
 * @param source - The CSS the diagnostics came from (the same text passed to the linter).
 * @returns The surviving diagnostics.
 */
export declare function applyDirectives(diagnostics: Diagnostic[], source: string): Diagnostic[];
/**
 * Whether `selectorText` (the record's concatenated selectors) defines the modifier/part `selector`.
 *
 * When `selector` starts with `.` the check is class-aware: literal class token match, then `class`
 * attribute selectors evaluated with their CSS operator semantics (`*=` substring, `$=` suffix,
 * `~=`/`=` exact word; `^=` is intentionally excluded as it anchors to the base class).
 *
 * For any other prefix (`[`, `#`, `:`, or a plain type selector) the check is a direct substring
 * search — `selectorText.includes(selector)`. This handles attribute selectors (`[data-layout="x"]`),
 * IDs (`#foo`), and `:host` without modifications.
 */
export declare const selectorDefines: (selectorText: string, selector: string) => boolean;
export declare const record: {
  model(index: CssDocIndex, naming?: ResolvedNaming, structureIgnore?: readonly string[], siblingIndex?: CssDocIndex, ruleOptions?: RuleOptions): Diagnostic[];
  completions(index: CssDocIndex): Completion[];
  hover(base: string, index: CssDocIndex, detail?: HoverDetail, sections?: HoverSections, sectionOrder?: HoverSectionOrder, exampleFilter?: ExampleFilter | null): Hover | undefined;
  definition(base: string, index: CssDocIndex): Location$1 | undefined;
};
export declare const modifier: {
  model(index: CssDocIndex): Diagnostic[];
  classUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[];
  completions(base: string, index: CssDocIndex): Completion[];
  hover(base: string, token: string, index: CssDocIndex): Hover | undefined;
  definition(base: string, token: string, index: CssDocIndex): Location$1 | undefined;
};
export declare const part: {
  model(index: CssDocIndex, naming?: ResolvedNaming): Diagnostic[];
};
export declare const cssPart: {
  model(index: CssDocIndex): Diagnostic[];
};
/** A component class used on an element disallowed by the record's default `@element` profile. */
export declare function elementUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[];
/** A host-document class that looks like a state (via `statePrefixes`) but isn't a documented state. */
export declare function stateUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[];
/** A host-document class that looks like a BEM element (`base<sep>…`) but isn't a documented part. */
export declare function partUsage(usage: ClassUsage, index: CssDocIndex): Diagnostic[];
export declare const customProperty: {
  /** Author-side: a registered property's default (`initial-value`/`@defaultValue`) must match its syntax. */
  model(index: CssDocIndex): Diagnostic[];
  /** Consumer-side: an assignment `--name: value` must match the property's declared syntax. */
  assignment(a: PropertyAssignment, index: CssDocIndex): Diagnostic[];
  propertyUsage(usage: PropertyUsage, index: CssDocIndex, options: UsageOptions): Diagnostic[];
  completions(index: CssDocIndex): Completion[];
  hover(name: string, index: CssDocIndex, valueIndex?: CssDocIndex): Hover | undefined;
  definition(name: string, index: CssDocIndex): Location$1 | undefined;
};
export declare const func: {
  completions(index: CssDocIndex): Completion[];
  hover(name: string, index: CssDocIndex): Hover | undefined;
  definition(name: string, index: CssDocIndex): Location$1 | undefined;
};
/** The aspect names covered, in a stable order (the extension point for future aspects). */
export declare const ASPECTS: readonly ["record", "modifier", "part", "css-part", "custom-property", "structure", "function", "state", "condition"];
/** Author-side hygiene diagnostics over the whole model (missing summaries, undocumented members, drift, invalid defaults). */
export declare function lintModel(index: CssDocIndex, severities?: RuleSeverities, naming?: ResolvedNaming, structureIgnore?: readonly string[], siblingIndex?: CssDocIndex, ruleOptions?: RuleOptions): Diagnostic[];
/** Consumer-side diagnostics for custom-property assignments (`--x: value` must match its `@property` syntax). */
export declare function checkPropertyAssignments(assignments: readonly PropertyAssignment[], index: CssDocIndex, severities?: RuleSeverities): Diagnostic[];
/**
 * Consumer-side diagnostics for class-attribute usage: unknown/deprecated modifiers, plus unknown
 * state classes (`statePrefixes`) and unknown BEM element classes, routed by the token's kind.
 */
export declare function checkClassUsage(usages: readonly ClassUsage[], index: CssDocIndex, severities?: RuleSeverities): Diagnostic[];
/** Consumer-side diagnostics for `var(--…)` references (unknown custom properties; opt-in via prefix). */
export declare function checkPropertyUsage(usages: readonly PropertyUsage[], index: CssDocIndex, options?: UsageOptions, severities?: RuleSeverities): Diagnostic[];
/** Completions for a class attribute: modifiers of `base` when given, else the component classes. */
export declare function completeClasses(base: string | undefined, index: CssDocIndex): Completion[];
/** Completions for `var(--…)`: the declared custom properties. */
export declare function completeCustomProperties(index: CssDocIndex): Completion[];
/** Completions for a value position: the custom functions. */
export declare function completeFunctions(index: CssDocIndex): Completion[];
/** Hover for a class token: the modifier's docs, else the component's card (at the given detail). */
export declare function hoverForClass(base: string, token: string, index: CssDocIndex, detail?: HoverDetail, sections?: HoverSections, sectionOrder?: HoverSectionOrder, exampleFilter?: ExampleFilter | null): Hover | undefined;
/**
 * Hover for a `var(--…)` custom property. `valueIndex` (default `index`) supplies the value graph for
 * `var()` resolution — pass a project-wide index so a chain that runs through other sheets resolves.
 */
export declare function hoverForCustomProperty(name: string, index: CssDocIndex, valueIndex?: CssDocIndex): Hover | undefined;
/** Hover for a custom function. */
export declare function hoverForFunction(name: string, index: CssDocIndex): Hover | undefined;
/** Definition of a class token: the modifier's rule, else the component's. */
export declare function definitionForClass(base: string, token: string, index: CssDocIndex): Location$1 | undefined;
/** Definition of a custom property (its `@property` rule). */
export declare function definitionForCustomProperty(name: string, index: CssDocIndex): Location$1 | undefined;
/** Definition of a custom function (its `@function` rule). */
export declare function definitionForFunction(name: string, index: CssDocIndex): Location$1 | undefined;
export type { Location, SourceSpan };
