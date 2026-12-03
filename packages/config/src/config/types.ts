import type {
  CssDocInlineMetadataOptions,
  CssDocSyntaxKind,
  CssRecordKind,
  ExampleFilter,
  InlineCommentMode,
  ModifierConventionInput,
  ProseSettings,
  RemarksSettings,
} from "@cssdoc/core";
/** A per-rule severity override, as spelled in `cssdoc.json`. */
export type RuleSeverityOverride = "off" | "warn" | "error";
/** Effective policies for resolving authored membership claims. */
export interface MembershipConfig {
  /** How to select a parent when child-side and parent-side claims conflict. */
  conflicts: "unresolved" | "prefer-child" | "prefer-unique-parent";
  /** Whether one-sided membership claims may infer their reciprocal edge. */
  reciprocity: "infer" | "require";
}
/** Authored membership policies can reset inherited fields or the whole policy object. */
export type AuthoredMembershipConfig = {
  conflicts?: MembershipConfig["conflicts"] | null;
  reciprocity?: MembershipConfig["reciprocity"] | null;
} | null;
/** A merge operation for every authored field. */
export type FieldMergers<T, A extends object> = {
  [K in keyof A]-?: (target: T, value: A[K]) => void;
};
/** Merge policies for inherited prose, selected by field or remark kind. */
export type InheritancePolicy = "fill" | "append" | "prepend" | "local-if-present" | "local-only";
/** Explicit prose inheritance policies; absent keys use the 1.0 field-specific defaults. */
export interface InheritanceConfig {
  fields: Readonly<Record<string, InheritancePolicy>>;
  remarkKinds: Readonly<Record<string, Exclude<InheritancePolicy, "fill">>>;
}
/** Authored inheritance maps support whole-map and per-key resets. */
export interface AuthoredInheritanceConfig {
  fields?: Readonly<Record<string, InheritancePolicy | null>> | null;
  remarkKinds?: Readonly<Record<string, Exclude<InheritancePolicy, "fill"> | null>> | null;
}
/** Mutable maps accumulated across inheritance layers. */
export type MutableInheritanceConfig = {
  fields: Record<string, InheritancePolicy>;
  remarkKinds: Record<string, Exclude<InheritancePolicy, "fill">>;
};
/** Authored rule settings can clear one or all inherited explicit values. */
export type AuthoredRuleSeverities = Readonly<Record<string, RuleSeverityOverride | null>> | null;
/** Tag-specific rule maps can clear a tag, a rule, or all inherited tag maps. */
export type AuthoredRuleSeveritiesByTag = Readonly<Record<string, AuthoredRuleSeverities>> | null;
/** A per-glob rule override block, as spelled in `cssdoc.json`. */
export interface RuleOverrideBlock {
  /** File globs matched relative to the config file. */
  files: string | readonly string[];
  /** General per-rule severities or resets applied to matching files. */
  rules?: AuthoredRuleSeverities;
  /** Per-tag rule severities or resets applied to matching files. */
  ruleSeveritiesByTag?: AuthoredRuleSeveritiesByTag;
  /** Rule policy options or resets applied to matching files. */
  ruleOptions?: AuthoredRuleOptionsConfig | null;
  /** Naming conventions or resets applied to matching files. */
  naming?: AuthoredNamingOverride | null;
}
/** A loaded per-glob rule override block, with globs normalized to this file's directory. */
export interface ResolvedRuleOverrideBlock {
  /** File globs normalized to an array. */
  files: readonly string[];
  /** Authored general per-rule severities or resets applied to matching files. */
  rules: AuthoredRuleSeverities;
  /** Authored per-tag rule severities or resets applied to matching files. */
  ruleSeveritiesByTag?: AuthoredRuleSeveritiesByTag;
  /** Authored rule policy options or resets applied to matching files. */
  ruleOptions?: AuthoredRuleOptionsConfig | null;
  /** Authored naming conventions or resets applied to matching files. */
  naming?: AuthoredNamingOverride | null;
  /** Directory against which the globs are resolved. */
  basePath: string;
}
/** The `naming` block: a name case (preset or custom regex) per class kind, as spelled in `cssdoc.json`. */
export interface NamingOverride {
  component?: string;
  part?: string;
}
/** Authored naming settings can clear inherited conventions. */
export interface AuthoredNamingOverride {
  component?: string | null;
  part?: string | null;
}
/**
 * The `render` block: markdown render options for the CSS API pages, as spelled in `cssdoc.json`.
 * `sectionOrder` items are the emitter's section keys (typed loosely here to keep `@cssdoc/config`
 * independent of `@cssdoc/markdown`; the emitter validates/uses them).
 */
export interface RenderConfig {
  exampleFilters?: Partial<Record<"markdown" | "html" | "hover", ExampleFilter | "all">>;
  destinations?: Readonly<Record<string, string>>;
  /** Include records marked `{@private}` in public-facing Markdown output. */
  includeInternal?: boolean;
  sectionOrder?: readonly string[];
  headingPrefix?: string;
  baseHref?: string;
  /** Which Structure representation(s) to emit: `"text"`, `"diagram"`, or `"both"` (default). */
  structureView?: "text" | "diagram" | "both";
  /**
   * How alternative DOM shapes (from top-level `@variant` blocks in `@structure`) render, when present:
   * `"diagram"` (default) emits one combined flowchart with a labelled subgraph per variant;
   * `"sections"` emits a `### Variant: <name>` subsection per variant.
   */
  structureVariantView?: "diagram" | "sections";
  /**
   * Explicit sidebar/index group order for the CSS API pages. Listed group labels come first, in this
   * order; unlisted groups follow the default order (record kinds, then custom `@group` groups). The
   * emitter validates/uses these.
   */
  groups?: readonly string[];
}
/** Authored render settings can reset inherited options or the full render map. */
export type AuthoredRenderConfig = {
  [K in keyof RenderConfig]?: K extends "exampleFilters"
    ? Partial<Record<"markdown" | "html" | "hover", ExampleFilter | "all" | null>> | null
    : K extends "destinations"
      ? Readonly<Record<string, string | null>> | null
      : RenderConfig[K] | null;
};
/** Policy options for rule behavior families (`ruleOptions` in cssdoc.json). */
export interface RuleOptionsConfig {
  /** Policy for reset-like values in decorator checks. */
  values?: {
    /** Allow `inherit` where reset-like values are otherwise disallowed; defaults to `false`. */
    allowInherit?: boolean;
  };
  /** Sealed-rule behavior. */
  sealed?: {
    /** Sealed-rule policy; defaults to `strict`. */
    mode?: "strict" | "compat";
  };
  /** Ordered tag occurrences checked by `tag-order`; omitted entries impose no constraint. */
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
/** A custom regular-expression policy for `@since` values. */
export interface SinceFormatPattern {
  /** JavaScript regular-expression source, compiled in Unicode mode. */
  pattern: string;
}
/** Accepted version policy for `@since` values. */
export type SinceFormat = "any" | "semver" | SinceFormatPattern;
/** Authored rule options can clear inherited policies or individual values. */
export interface AuthoredRuleOptionsConfig {
  values?: { allowInherit?: boolean | null } | null;
  sealed?: { mode?: "strict" | "compat" | null } | null;
  tagOrder?: readonly string[] | null;
  propertyNameForm?: "either" | "prefixed" | "bare" | null;
  propertyNamespaces?: readonly string[] | null;
  structureIgnore?: readonly string[] | null;
  sinceFormat?: SinceFormat | null;
}
/**
 * An upstream cssdoc provider this config consumes. `path` points at the provider's published model
 * (`model.json`, the JSON emitter's output) or a source stylesheet (`.css`/`.scss`/…) — resolved
 * relative to this file for `.`-paths, else via Node resolution (so a package specifier works).
 * `baseHref` prefixes links to the provider's rendered doc pages (`<baseHref><name>.md`).
 */
export interface ProviderRef {
  /** Consumer-side identity used by qualified references. */
  id?: string;
  /** Model or stylesheet path, resolved relative to this config or as a package specifier. */
  path: string;
  /** Prefix for links to the provider's rendered pages. */
  baseHref?: string;
  /**
   * Rewrite the provider's base-class prefix before merging its records — for a provider published
   * under one prefix spelling (e.g. a published `vendor-`) but consumed under a different one. `from`
   * matches the START of each class name (no leading `.`/`^` needed): a literal string by default, or
   * — when `isRegExp` is true — a regex source (anchored, so it always matches from the start; keep
   * it to valid CSS identifier characters). `to` is the literal replacement text, used **verbatim** —
   * no separator like `-` is added or assumed — so `{ from: "vendor-", to: "i" }` turns
   * `.vendor-alert` into `.ialert`, and `{ from: "vendor-", to: "" }` (or omitting `to`) strips it to
   * a bare `.alert`. Omit `prefix` entirely to use the provider's classes exactly as published.
   */
  prefix?: {
    /** Prefix to match, or regex source when `isRegExp` is enabled. */
    from: string;
    /** Literal replacement; defaults to an empty string. */
    to?: string;
    /** Treat `from` as a regex source anchored at the start; defaults to `false`. */
    isRegExp?: boolean;
  };
}
/** Raw custom-tag fields accepted from the config file before construction. */
interface RawTagDefinition {
  tagName: string;
  syntaxKind: CssDocSyntaxKind;
  allowMultiple?: boolean;
  recordKind?: CssRecordKind;
  aliasFor?: string;
  metadata?: CssDocInlineMetadataOptions;
}
/** Ordered release-stage vocabulary operations authored by one config layer. */
export interface AuthoredStages {
  add?: readonly string[];
  remove?: readonly string[];
}
/** Parsed configuration-file shape before schema and semantic validation. */
export interface AuthoredParserSettings {
  sources?: string[] | null;
  modifierConvention?: ModifierConventionInput | null;
  inlineComments?: InlineCommentMode | null;
  prose?: ProseSettings | null;
  remarks?: RemarksSettings | null;
  inheritance?: AuthoredInheritanceConfig | null;
  membership?: AuthoredMembershipConfig;
  providers?: ProviderRef[];
  rules?: AuthoredRuleSeverities;
  ruleSeveritiesByTag?: AuthoredRuleSeveritiesByTag;
  ruleOptions?: AuthoredRuleOptionsConfig | null;
  naming?: AuthoredNamingOverride | null;
  globalPrecedence?: "base" | "global" | null;
  render?: AuthoredRenderConfig | null;
}
/** Parsed configuration-file shape before schema and semantic validation. */
export interface RawConfig extends AuthoredParserSettings {
  $schema?: string;
  configVersion: 1;
  extends?: string[];
  noStandardTags?: boolean | null;
  tagDefinitions?: RawTagDefinition[];
  supportForTags?: Record<string, boolean | null> | null;
  stages?: AuthoredStages;
  overrides?: RuleOverrideBlock[] | null;
}
