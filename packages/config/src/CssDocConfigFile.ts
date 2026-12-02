/**
 * Load a `cssdoc.json` file into an `@cssdoc/core` {@link CssDocConfiguration} — cssdoc's analog to
 * `@microsoft/tsdoc-config`'s `TSDocConfigFile`. It reads the file, validates it against the JSON
 * schema (via ajv), resolves `extends` chains, and applies the result onto a configuration through
 * {@link CssDocConfigFile.configureParser}. Errors are collected on the instance rather than thrown, so
 * a malformed config degrades gracefully.
 *
 * @module
 */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, matchesGlob, parse as parsePath, relative, resolve, sep } from "node:path";

import {
  CSSDOC_HEADER_METADATA_PARENTS,
  CssDocConfiguration,
  CssDocTagDefinition,
  RULE_CATALOG,
  isValidOutputDestination,
  parseReference,
} from "@cssdoc/core";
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
import { Ajv, type ValidateFunction } from "ajv";
import { type ParseError, parse as parseJsonc, printParseErrorCode } from "jsonc-parser";

import { cssDocSchema } from "./schema.ts";

/** A per-rule severity override, as spelled in `cssdoc.json`. */
type RuleSeverityOverride = "off" | "warn" | "error";

/** Effective policies for resolving authored membership claims. */
export interface MembershipConfig {
  /** How to select a parent when child-side and parent-side claims conflict. */
  conflicts: "unresolved" | "prefer-child" | "prefer-unique-parent";
  /** Whether one-sided membership claims may infer their reciprocal edge. */
  reciprocity: "infer" | "require";
}

/** Builds the effective tag vocabulary used to validate tag-keyed configuration. */
function effectiveTagConfiguration(
  extendsFiles: readonly CssDocConfigFile[],
  definitions: readonly CssDocTagDefinition[],
): CssDocConfiguration {
  const configuration = new CssDocConfiguration();
  applyParserLayers(configuration, configLayers(extendsFiles));
  configuration.addTagDefinitions(definitions, true);
  return configuration;
}

/** Validates rule applicability for one canonical block tag. */
function validateTagRules(
  tag: string,
  severities: AuthoredRuleSeverities,
  messages: string[],
): void {
  if (severities === null) return;
  const catalog: Readonly<
    Record<string, { severity: RuleSeverityOverride; tags?: "*" | readonly string[] }>
  > = RULE_CATALOG;
  for (const rule of Object.keys(severities)) {
    const applicable = catalog[rule]?.tags;
    if (applicable === undefined) {
      messages.push(`Rule ${JSON.stringify(rule)} doesn't support tag-scoped severities.`);
    } else if (applicable !== "*" && !applicable.includes(tag)) {
      messages.push(`Rule ${JSON.stringify(rule)} doesn't report for "@${tag}".`);
    }
  }
}

/** Resolves authored tag keys to canonical names and rejects unknown or duplicate targets. */
function validatedTagRuleSeverities(
  authored: AuthoredRuleSeveritiesByTag | undefined,
  configuration: CssDocConfiguration,
  messages: string[],
): AuthoredRuleSeveritiesByTag | undefined {
  if (authored === undefined || authored === null) return authored;
  const resolved: Record<string, AuthoredRuleSeverities> = {};
  for (const [authoredTag, severities] of Object.entries(authored)) {
    const definition = configuration.tryGetTagDefinition(authoredTag);
    if (!definition || definition.syntaxKind === "inline") {
      messages.push(`Unknown block tag ${JSON.stringify(authoredTag)} in ruleSeveritiesByTag.`);
      continue;
    }
    const canonical = definition.canonicalName;
    if (Object.hasOwn(resolved, canonical)) {
      messages.push(
        `Duplicate tag ${JSON.stringify(canonical)} in ruleSeveritiesByTag after alias resolution.`,
      );
      continue;
    }
    validateTagRules(canonical, severities, messages);
    resolved[canonical] = severities;
  }
  return resolved;
}

/** Authored membership policies can reset inherited fields or the whole policy object. */
type AuthoredMembershipConfig = {
  conflicts?: MembershipConfig["conflicts"] | null;
  reciprocity?: MembershipConfig["reciprocity"] | null;
} | null;

/** Defaults selected by the 1.0 membership contract. */
const DEFAULT_MEMBERSHIP: MembershipConfig = {
  conflicts: "unresolved",
  reciprocity: "infer",
};

/** A merge operation for every authored field. */
type FieldMergers<T, A extends object> = {
  [K in keyof A]-?: (target: T, value: A[K]) => void;
};

/** Applies a typed per-field merge policy to one authored settings object. */
function mergeFields<T, A extends object>(target: T, next: A, mergers: FieldMergers<T, A>): void {
  for (const key in mergers) {
    if (Object.hasOwn(mergers, key)) mergers[key](target, next[key]);
  }
}

/** Clears exactly the fields described by a merge table. */
function clearFields<T extends object>(target: T, fields: { [K in keyof T]-?: unknown }): void {
  for (const key in fields) {
    if (Object.hasOwn(fields, key)) delete target[key];
  }
}

/** Membership resets restore defaults rather than deleting fields. */
const MEMBERSHIP_MERGERS: FieldMergers<MembershipConfig, NonNullable<AuthoredMembershipConfig>> = {
  conflicts: (target, value) => {
    if (value !== undefined) target.conflicts = value ?? DEFAULT_MEMBERSHIP.conflicts;
  },
  reciprocity: (target, value) => {
    if (value !== undefined) target.reciprocity = value ?? DEFAULT_MEMBERSHIP.reciprocity;
  },
};

/** Merges membership policy fields, applying explicit null resets to their defaults. */
function mergeMembership(
  target: MembershipConfig,
  next: AuthoredMembershipConfig | undefined,
): void {
  if (next === null) {
    Object.assign(target, DEFAULT_MEMBERSHIP);
    return;
  }
  if (next === undefined) return;
  mergeFields(target, next, MEMBERSHIP_MERGERS);
}

/** Merge policies for inherited prose, selected by field or remark kind. */
export type InheritancePolicy = "fill" | "append" | "prepend" | "local-if-present" | "local-only";

/** Explicit prose inheritance policies; absent keys use the 1.0 field-specific defaults. */
export interface InheritanceConfig {
  fields: Readonly<Record<string, InheritancePolicy>>;
  remarkKinds: Readonly<Record<string, Exclude<InheritancePolicy, "fill">>>;
}

/** Authored inheritance maps support whole-map and per-key resets. */
interface AuthoredInheritanceConfig {
  fields?: Readonly<Record<string, InheritancePolicy | null>> | null;
  remarkKinds?: Readonly<Record<string, Exclude<InheritancePolicy, "fill"> | null>> | null;
}

/** Mutable maps accumulated across inheritance layers. */
type MutableInheritanceConfig = {
  fields: Record<string, InheritancePolicy>;
  remarkKinds: Record<string, Exclude<InheritancePolicy, "fill">>;
};

/** Merges string entries, deleting an inherited override when a value is reset. */
function mergeStringMap<T extends string>(
  target: Record<string, T>,
  next: Readonly<Record<string, T | null>> | null | undefined,
): void {
  if (next === null) {
    for (const key of Object.keys(target)) delete target[key];
    return;
  }
  for (const [key, value] of Object.entries(next ?? {})) {
    if (value === null) delete target[key];
    else target[key] = value;
  }
}

/** Inheritance policy maps merge by key. */
const INHERITANCE_MERGERS: FieldMergers<MutableInheritanceConfig, AuthoredInheritanceConfig> = {
  fields: (target, value) => mergeStringMap(target.fields, value),
  remarkKinds: (target, value) => mergeStringMap(target.remarkKinds, value),
};

/** Merges inheritance maps, preserving omission and explicit resets. */
function mergeInheritance(
  target: MutableInheritanceConfig,
  next: AuthoredInheritanceConfig | null | undefined,
): void {
  if (next === null) {
    target.fields = {};
    target.remarkKinds = {};
    return;
  }
  if (!next) return;
  mergeFields(target, next, INHERITANCE_MERGERS);
}

/** Authored rule settings can clear one or all inherited explicit values. */
type AuthoredRuleSeverities = Readonly<Record<string, RuleSeverityOverride | null>> | null;

/** Tag-specific rule maps can clear a tag, a rule, or all inherited tag maps. */
type AuthoredRuleSeveritiesByTag = Readonly<Record<string, AuthoredRuleSeverities>> | null;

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
interface NamingOverride {
  component?: string;
  part?: string;
}

/** Authored naming settings can clear inherited conventions. */
interface AuthoredNamingOverride {
  component?: string | null;
  part?: string | null;
}

/** Applies an optional setting, deleting an inherited value when reset. */
function mergeSetting<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K] | null | undefined,
): void {
  if (value === null) delete target[key];
  else if (value !== undefined) target[key] = value;
}

/** Naming fields replace or clear inherited values. */
const NAMING_MERGERS: FieldMergers<NamingOverride, AuthoredNamingOverride> = {
  component: (target, value) => mergeSetting(target, "component", value),
  part: (target, value) => mergeSetting(target, "part", value),
};

/** Applies naming conventions and resets in one config layer. */
function mergeNaming(target: NamingOverride, next: AuthoredNamingOverride | null): void {
  if (next === null) {
    clearFields(target, NAMING_MERGERS);
    return;
  }
  mergeFields(target, next, NAMING_MERGERS);
}

/**
 * The `render` block: markdown render options for the CSS API pages, as spelled in `cssdoc.json`.
 * `sectionOrder` items are the emitter's section keys (typed loosely here to keep `@cssdoc/config`
 * independent of `@cssdoc/markdown`; the emitter validates/uses them).
 */
interface RenderConfig {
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
type AuthoredRenderConfig = {
  [K in keyof RenderConfig]?: K extends "exampleFilters"
    ? Partial<Record<"markdown" | "html" | "hover", ExampleFilter | "all" | null>> | null
    : K extends "destinations"
      ? Readonly<Record<string, string | null>> | null
      : RenderConfig[K] | null;
};

/** Reports malformed record references and non-portable explicit output slugs. */
function validateRenderDestinations(
  render: AuthoredRenderConfig | null | undefined,
  messages: string[],
): void {
  const destinations = render?.destinations;
  if (!destinations || typeof destinations !== "object") return;
  for (const [reference, destination] of Object.entries(destinations)) {
    if (!parseReference(reference).ok) {
      messages.push(
        `Invalid record reference in render.destinations: ${JSON.stringify(reference)}.`,
      );
    }
    if (destination !== null && !isValidOutputDestination(destination)) {
      messages.push(
        `Invalid render destination ${JSON.stringify(destination)} for ${JSON.stringify(reference)}; use lowercase, hyphenated, extensionless path segments.`,
      );
    }
  }
}

/** Render maps merge by key while other render fields replace. */
const RENDER_MERGERS: FieldMergers<RenderConfig, AuthoredRenderConfig> = {
  includeInternal: (target, value) => mergeSetting(target, "includeInternal", value),
  sectionOrder: (target, value) => mergeSetting(target, "sectionOrder", value),
  headingPrefix: (target, value) => mergeSetting(target, "headingPrefix", value),
  baseHref: (target, value) => mergeSetting(target, "baseHref", value),
  structureView: (target, value) => mergeSetting(target, "structureView", value),
  structureVariantView: (target, value) => mergeSetting(target, "structureVariantView", value),
  groups: (target, value) => mergeSetting(target, "groups", value),
  exampleFilters: mergeExampleFilters,
  destinations: mergeDestinations,
};

/** Merges render settings in layer order, with filters merged by surface. */
function mergeRender(target: RenderConfig, next: AuthoredRenderConfig | null): void {
  if (next === null) {
    clearFields(target, RENDER_MERGERS);
    return;
  }
  mergeFields(target, next, RENDER_MERGERS);
}

/** Merges or resets surface-specific example filters. */
function mergeExampleFilters(
  target: RenderConfig,
  exampleFilters: AuthoredRenderConfig["exampleFilters"],
): void {
  if (exampleFilters === null) {
    delete target.exampleFilters;
    return;
  }
  if (exampleFilters === undefined) return;
  const merged = { ...target.exampleFilters };
  for (const surface of ["markdown", "html", "hover"] as const) {
    const filter = exampleFilters[surface];
    if (filter === null) delete merged[surface];
    else if (filter !== undefined) merged[surface] = filter;
  }
  target.exampleFilters = merged;
}

/** Merges destination overrides, with null entries removing inherited values. */
function mergeDestinations(
  target: RenderConfig,
  destinations: AuthoredRenderConfig["destinations"],
): void {
  if (destinations === null) {
    delete target.destinations;
    return;
  }
  if (destinations === undefined) return;
  const merged = { ...target.destinations };
  mergeStringMap(merged, destinations);
  target.destinations = merged;
}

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
interface AuthoredRuleOptionsConfig {
  values?: { allowInherit?: boolean | null } | null;
  sealed?: { mode?: "strict" | "compat" | null } | null;
  tagOrder?: readonly string[] | null;
  propertyNameForm?: "either" | "prefixed" | "bare" | null;
  propertyNamespaces?: readonly string[] | null;
  structureIgnore?: readonly string[] | null;
  sinceFormat?: SinceFormat | null;
}

/** Merges a nullable nested options family, dropping it when all of its values are reset. */
function mergeOptionFamily<T extends object, A extends object>(
  previous: T | undefined,
  authored: A | null | undefined,
  merge: (previous: T | undefined, authored: A) => T,
): T | undefined {
  if (authored === undefined) return previous;
  if (authored === null) return undefined;
  const result = merge(previous, authored);
  return Object.keys(result).length === 0 ? undefined : result;
}

/** Rule option families merge by field; arrays and scalar values replace. */
const RULE_OPTION_MERGERS: FieldMergers<RuleOptionsConfig, AuthoredRuleOptionsConfig> = {
  values: (target, value) => {
    target.values = mergeOptionFamily(target.values, value, (previous, { allowInherit }) =>
      allowInherit === null
        ? {}
        : { ...previous, ...(allowInherit === undefined ? {} : { allowInherit }) },
    );
  },
  sealed: (target, value) => {
    target.sealed = mergeOptionFamily(target.sealed, value, (previous, { mode }) =>
      mode === null ? {} : { ...previous, ...(mode === undefined ? {} : { mode }) },
    );
  },
  tagOrder: (target, value) => mergeArrayOption(target, "tagOrder", value),
  propertyNameForm: (target, value) => mergeSetting(target, "propertyNameForm", value),
  propertyNamespaces: (target, value) => mergeArrayOption(target, "propertyNamespaces", value),
  structureIgnore: (target, value) => mergeArrayOption(target, "structureIgnore", value),
  sinceFormat: (target, value) => mergeSetting(target, "sinceFormat", value),
};

/** Merges explicitly authored options and removes cleared values. */
function mergeRuleOptions(target: RuleOptionsConfig, next: AuthoredRuleOptionsConfig | null): void {
  if (next === null) {
    clearFields(target, RULE_OPTION_MERGERS);
    return;
  }
  mergeFields(target, next, RULE_OPTION_MERGERS);
}

/** Applies the lint policies explicitly present in an override block. */
function mergeOverridePolicies(
  naming: NamingOverride,
  ruleOptions: RuleOptionsConfig,
  override: ResolvedRuleOverrideBlock,
): void {
  if (override.naming !== undefined) mergeNaming(naming, override.naming);
  if (override.ruleOptions !== undefined) mergeRuleOptions(ruleOptions, override.ruleOptions);
}

/** Replaces an inherited array policy, preserving an explicit empty array. */
function mergeArrayOption(
  target: RuleOptionsConfig,
  key: "tagOrder" | "propertyNamespaces" | "structureIgnore",
  value: readonly string[] | null | undefined,
): void {
  if (value === null) delete target[key];
  else if (value !== undefined) target[key] = [...value];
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
interface AuthoredStages {
  add?: readonly string[];
  remove?: readonly string[];
}

/** Parsed configuration-file shape before schema and semantic validation. */
interface AuthoredParserSettings {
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
interface RawConfig extends AuthoredParserSettings {
  $schema?: string;
  configVersion: 1;
  extends?: string[];
  noStandardTags?: boolean | null;
  tagDefinitions?: RawTagDefinition[];
  supportForTags?: Record<string, boolean | null> | null;
  stages?: AuthoredStages;
  overrides?: RuleOverrideBlock[] | null;
}

/** Schema validator configured to collect all config errors. */
const ajv = new Ajv({ allErrors: true });
/** Compiled validator for the raw configuration shape. */
export const validateRawConfigSchema: ValidateFunction<RawConfig> =
  ajv.compile<RawConfig>(cssDocSchema);

/** Type-safe error check for TypeScript 6 compatibility (Error.isError is ES2026). */
const isErrorInstance = (error: unknown): error is Error => error instanceof Error;

/** Rejects unsupported config versions before interpreting any other fields. */
function validateConfigVersion(raw: unknown, messages: string[]): boolean {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    messages.push("Config must be a JSON object with configVersion 1.");
    return false;
  }
  if (!Object.hasOwn(raw, "configVersion")) {
    messages.push("Missing required configVersion; expected 1.");
    return false;
  }
  const configVersion: unknown = Reflect.get(raw, "configVersion");
  if (configVersion !== 1) {
    messages.push(`Unsupported configVersion ${JSON.stringify(configVersion)}; expected 1.`);
    return false;
  }
  return true;
}

/**
 * The conventional file names loaders look for, in preference order. Both are parsed the same way
 * (JSON with comments); `.jsonc` just makes the comments explicit.
 */
export const CSSDOC_CONFIG_FILENAMES = ["cssdoc.json", "cssdoc.jsonc"] as const;

/** The primary config file name (`cssdoc.json`). See {@link CSSDOC_CONFIG_FILENAMES} for all names. */
export const CSSDOC_CONFIG_FILENAME: string = CSSDOC_CONFIG_FILENAMES[0];

/** Finds the nearest configuration path without loading its contents. */
export function findConfigFile(folderPath: string): string | undefined {
  let current = resolve(folderPath);
  const { root } = parsePath(current);
  for (;;) {
    for (const name of CSSDOC_CONFIG_FILENAMES) {
      const candidate = resolve(current, name);
      if (existsSync(candidate)) return candidate;
    }
    if (current === root) return undefined;
    current = dirname(current);
  }
}

/** Constructor state after parsing, validation, and parent-config resolution. */
interface ConfigFileInit extends AuthoredParserSettings {
  filePath: string;
  fileNotFound: boolean;
  messages: string[];
  circular?: boolean;
  noStandardTags?: boolean | null;
  tagDefinitions: CssDocTagDefinition[];
  supportForTags: Map<string, boolean | null> | null;
  stages?: AuthoredStages;
  extendsFiles: CssDocConfigFile[];
  ruleOptions: AuthoredRuleOptionsConfig | null;
  naming: AuthoredNamingOverride | null;
  render: AuthoredRenderConfig | null;
  providers: ProviderRef[];
  rules: AuthoredRuleSeverities;
  ruleSeveritiesByTag: AuthoredRuleSeveritiesByTag;
  overrides: ResolvedRuleOverrideBlock[] | null;
}

/** Keeps the record-resolution policy maps grouped at the config-file load boundary. */
function authoredResolutionPolicies(
  raw: RawConfig,
): Pick<ConfigFileInit, "inheritance" | "membership"> {
  return { inheritance: raw.inheritance, membership: raw.membership };
}

/** Parses JSONC from disk and records syntax errors without throwing. */
function parseConfig(filePath: string, messages: string[]): unknown {
  const parseErrors: ParseError[] = [];
  const raw: unknown = parseJsonc(readFileSync(filePath, "utf8"), parseErrors, {
    allowTrailingComma: true,
  });
  if (parseErrors.length > 0 || raw === undefined) {
    for (const err of parseErrors) {
      messages.push(`Invalid JSON at offset ${err.offset}: ${printParseErrorCode(err.error)}`);
    }
    if (parseErrors.length === 0) messages.push("Invalid JSON: empty or unparseable config.");
    return undefined;
  }
  return raw;
}

/** Validates the parsed value against the config schema and collects failures. */
function validateConfig(raw: unknown, messages: string[]): RawConfig | undefined {
  if (!validateConfigVersion(raw, messages)) return undefined;
  if (validateRawConfigSchema(raw)) return raw;
  reportSchemaErrors(messages);
  return undefined;
}

/** Adds schema validation failures to the config diagnostics. */
function reportSchemaErrors(messages: string[]): undefined {
  for (const err of validateRawConfigSchema.errors ?? []) {
    const property: unknown = err.params.additionalProperty;
    const detail =
      err.keyword === "additionalProperties" && typeof property === "string"
        ? `: ${JSON.stringify(property)}`
        : "";
    messages.push(
      `Schema error at ${err.instancePath || "/"}: ${err.message ?? "invalid"}${detail}`,
    );
  }
  return undefined;
}

/** Reads and validates one config file, returning undefined when it is invalid. */
function readConfig(filePath: string, messages: string[]): RawConfig | undefined {
  const raw = parseConfig(filePath, messages);
  return raw === undefined ? undefined : validateConfig(raw, messages);
}

/** Constructs custom tag definitions and records invalid definition errors. */
function readTagDefinitions(raw: RawConfig, messages: string[]): CssDocTagDefinition[] {
  const definitions: CssDocTagDefinition[] = [];
  for (const definition of raw.tagDefinitions ?? []) {
    try {
      definitions.push(new CssDocTagDefinition(definition));
    } catch (error) {
      messages.push(isErrorInstance(error) ? error.message : String(error));
    }
  }
  return definitions;
}

/** Reads and validates the custom tags against the inherited vocabulary. */
function resolvedTagDefinitions(
  raw: RawConfig,
  extendsFiles: CssDocConfigFile[],
  messages: string[],
): CssDocTagDefinition[] {
  return validatedTagDefinitions(readTagDefinitions(raw, messages), extendsFiles, messages);
}

/** Resolves custom metadata parents after all inherited and local definitions are registered. */
function validatedTagDefinitions(
  definitions: CssDocTagDefinition[],
  extendsFiles: CssDocConfigFile[],
  messages: string[],
): CssDocTagDefinition[] {
  const configuration = effectiveTagConfiguration(extendsFiles, definitions);
  return definitions.flatMap((definition) => {
    if (!definition.metadata) return [definition];
    const parents: string[] = [];
    const seen = new Set<string>();
    let valid = true;
    for (const authoredParent of definition.metadata.parents) {
      const parent = configuration.tryGetTagDefinition(authoredParent);
      if (!parent) {
        messages.push(
          `Unknown metadata parent ${JSON.stringify(authoredParent)} for ${JSON.stringify(definition.tagName)}.`,
        );
        valid = false;
        continue;
      }
      const canonical = parent.canonicalName;
      if (seen.has(canonical)) {
        messages.push(
          `Duplicate metadata parent ${JSON.stringify(canonical)} for ${JSON.stringify(definition.tagName)} after alias resolution.`,
        );
        valid = false;
        continue;
      }
      seen.add(canonical);
      if (!CSSDOC_HEADER_METADATA_PARENTS.has(canonical)) {
        messages.push(
          `Metadata parent ${JSON.stringify(canonical)} for ${JSON.stringify(definition.tagName)} doesn't support header metadata.`,
        );
        valid = false;
        continue;
      }
      parents.push(canonical);
    }
    if (!valid) return [];
    return [
      new CssDocTagDefinition({
        tagName: definition.tagName,
        syntaxKind: definition.syntaxKind,
        allowMultiple: definition.allowMultiple,
        recordKind: definition.recordKind,
        aliasFor: definition.aliasFor,
        description: definition.description,
        metadata: { ...definition.metadata, parents },
      }),
    ];
  });
}

/** Rejects contradictory release-stage operations within one config layer. */
function readStages(raw: RawConfig, messages: string[]): AuthoredStages | undefined {
  if (raw.stages === undefined) return undefined;
  const additions = new Set(raw.stages.add);
  const conflict = raw.stages.remove?.find((stage) => additions.has(stage));
  if (conflict !== undefined) {
    messages.push(
      `Stage ${JSON.stringify(conflict)} can't be added and removed in the same layer.`,
    );
    return undefined;
  }
  return raw.stages;
}

/** Validates parser settings with the effective inherited tag vocabulary. */
function validateAuthoredParserSetting<T>(
  settings: T | null | undefined,
  extendsFiles: CssDocConfigFile[],
  tagDefinitions: CssDocTagDefinition[],
  messages: string[],
  validate: (configuration: CssDocConfiguration, settings: T) => void,
  shouldSkip: (settings: T | null | undefined) => boolean = (value) =>
    value === undefined || value === null,
): T | null | undefined {
  if (settings === undefined || settings === null || shouldSkip(settings)) return settings;
  const configuration = effectiveTagConfiguration(extendsFiles, tagDefinitions);
  try {
    validate(configuration, settings);
    return settings;
  } catch (error) {
    messages.push(isErrorInstance(error) ? error.message : String(error));
    return undefined;
  }
}

/** Validates prose and remark settings against the effective inherited vocabulary. */
function validatedParserSettings(
  raw: RawConfig,
  extendsFiles: CssDocConfigFile[],
  tagDefinitions: CssDocTagDefinition[],
  messages: string[],
): Pick<RawConfig, "prose" | "remarks"> {
  const validate = <T>(
    setting: T | null | undefined,
    setter: (configuration: CssDocConfiguration, value: T) => void,
    shouldSkip?: (value: T | null | undefined) => boolean,
  ): T | null | undefined =>
    validateAuthoredParserSetting(
      setting,
      extendsFiles,
      tagDefinitions,
      messages,
      setter,
      shouldSkip,
    );
  return {
    prose: validate(
      raw.prose,
      (configuration, value) => {
        configuration.setProseSettings(value);
      },
      (value) => !value,
    ),
    remarks: validate(raw.remarks, (configuration, value) => {
      configuration.setRemarksSettings(value);
    }),
  };
}

/** Restricts order entries to parent tags and their named remark kinds or example labels. */
const TAG_ORDER_ENTRY: RegExp = /^(?:remarks|example)(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)?$/u;

/** Validates the ordered block-tag, remark-kind, and example-label entries. */
function validateTagOrder(
  entries: readonly string[] | null | undefined,
  messages: string[],
): boolean {
  if (entries === null || entries === undefined) return true;
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!TAG_ORDER_ENTRY.test(entry)) {
      messages.push(
        `Invalid tagOrder entry ${JSON.stringify(entry)}; expected "remarks", "remarks.<kind>", "example", or "example.<label>".`,
      );
      return false;
    }
    if (seen.has(entry)) {
      messages.push(`Duplicate tagOrder entry ${JSON.stringify(entry)}.`);
      return false;
    }
    seen.add(entry);
  }
  return true;
}

/** Rejects invalid custom `@since` patterns and tag-order entries. */
function validatedRuleOptions(
  options: AuthoredRuleOptionsConfig | null | undefined,
  messages: string[],
): AuthoredRuleOptionsConfig | null | undefined {
  if (options === null || options === undefined) return options;
  let valid = validateTagOrder(options.tagOrder, messages);
  if (options.sinceFormat === null || typeof options.sinceFormat !== "object") {
    return valid ? options : undefined;
  }
  try {
    const compiled = new RegExp(options.sinceFormat.pattern, "u");
    compiled.test("");
  } catch (error) {
    messages.push(
      `Invalid sinceFormat pattern: ${isErrorInstance(error) ? error.message : String(error)}`,
    );
    valid = false;
  }
  return valid ? options : undefined;
}

/** Orders ancestors before descendants and applies each file only once. */
function configLayers(roots: readonly CssDocConfigFile[]): CssDocConfigFile[] {
  const seen = new Set<string>();
  const layers: CssDocConfigFile[] = [];
  const visit = (file: CssDocConfigFile): void => {
    if (seen.has(file.filePath)) return;
    seen.add(file.filePath);
    for (const parent of file.extendsFiles) visit(parent);
    layers.push(file);
  };
  for (const root of roots) visit(root);
  return layers;
}

/** Applies only settings authored in each ordered config layer. */
function applyParserLayers(configuration: CssDocConfiguration, layers: CssDocConfigFile[]): void {
  for (const layer of layers) applyParserLayer(configuration, layer);
}

/** Applies tag support overrides or restores support defaults for a config layer. */
function applyTagSupportLayer(
  configuration: CssDocConfiguration,
  supportForTags: ReadonlyMap<string, boolean | null> | null,
): void {
  if (supportForTags === null) {
    configuration.resetSupportForTags();
    return;
  }
  for (const [tagName, supported] of supportForTags) {
    const definition = configuration.tryGetTagDefinition(tagName);
    if (!definition) continue;
    if (supported === null) configuration.resetSupportForTag(definition);
    else configuration.setSupportForTag(definition, supported);
  }
}

/** Applies one file's parser settings without replaying its ancestors. */
function applyParserLayer(configuration: CssDocConfiguration, layer: CssDocConfigFile): void {
  if (layer.noStandardTags !== undefined) {
    configuration.setNoStandardTags(layer.noStandardTags ?? false);
  }
  configuration.addTagDefinitions(layer.tagDefinitions, true);
  applyTagSupportLayer(configuration, layer.supportForTags);
  if (layer.stages !== undefined) {
    configuration.addReleaseStages(layer.stages.add ?? []);
    configuration.removeReleaseStages(layer.stages.remove ?? []);
  }
  if (layer.modifierConvention !== undefined) {
    configuration.setModifierConvention(layer.modifierConvention ?? "bem");
  }
  if (layer.inlineComments !== undefined) {
    configuration.setInlineComments(layer.inlineComments ?? "append");
  }
  applyProseLayer(configuration, layer.prose);
  applyRemarksLayer(configuration, layer.remarks);
}

/** Applies prose-mode settings or resets them for one config layer. */
function applyProseLayer(
  configuration: CssDocConfiguration,
  prose: ProseSettings | null | undefined,
): void {
  if (prose === null) configuration.setProseSettings({ mode: null, tags: null, remarkKinds: null });
  else if (prose !== undefined) configuration.setProseSettings(prose);
}

/** Applies remark-kind policies or resets them for one config layer. */
function applyRemarksLayer(
  configuration: CssDocConfiguration,
  remarks: RemarksSettings | null | undefined,
): void {
  if (remarks === null) configuration.setRemarksSettings({ kinds: null });
  else if (remarks !== undefined) configuration.setRemarksSettings(remarks);
}

/** Reports repeated explicitly assigned provider identities. */
function validateProviderIds(providers: readonly ProviderRef[], messages: string[]): void {
  const seen = new Set<string>();
  for (const { id } of providers) {
    if (id === undefined) continue;
    if (seen.has(id)) messages.push(`Duplicate provider ID "${id}".`);
    seen.add(id);
  }
}

/** Resolves overrides, validates explicit destinations, and supplies provider/render defaults. */
function providerAndRenderSettings(
  raw: RawConfig,
  filePath: string,
  messages: string[],
  extendsFiles: CssDocConfigFile[],
  tagDefinitions: CssDocTagDefinition[],
) {
  validateRenderDestinations(raw.render, messages);
  validateProviderIds(raw.providers ?? [], messages);
  const tagConfiguration = effectiveTagConfiguration(extendsFiles, tagDefinitions);
  const tagSeverities = validatedTagRuleSeverities(
    raw.ruleSeveritiesByTag,
    tagConfiguration,
    messages,
  );
  return {
    providers: raw.providers ?? [],
    rules: raw.rules === undefined ? {} : raw.rules,
    ruleSeveritiesByTag: tagSeverities === undefined ? {} : tagSeverities,
    overrides:
      raw.overrides === null
        ? null
        : (raw.overrides ?? []).map((override) => ({
            files: Array.isArray(override.files) ? override.files : [override.files],
            rules: override.rules === undefined ? {} : override.rules,
            ...(override.ruleSeveritiesByTag === undefined
              ? {}
              : {
                  ruleSeveritiesByTag: validatedTagRuleSeverities(
                    override.ruleSeveritiesByTag,
                    tagConfiguration,
                    messages,
                  ),
                }),
            ...(override.ruleOptions === undefined
              ? {}
              : { ruleOptions: validatedRuleOptions(override.ruleOptions, messages) }),
            ...(override.naming === undefined ? {} : { naming: override.naming }),
            basePath: dirname(filePath),
          })),
    ruleOptions: raw.ruleOptions === undefined ? {} : raw.ruleOptions,
    naming: raw.naming === undefined ? {} : raw.naming,
    globalPrecedence: raw.globalPrecedence,
    render: raw.render === undefined ? {} : raw.render,
  };
}

/** Matches a source path against an override relative to the declaring config. */
function matchesOverride(override: ResolvedRuleOverrideBlock, absoluteFilePath: string): boolean {
  const relativeFilePath = relative(override.basePath, absoluteFilePath).split(sep).join("/");
  return (
    relativeFilePath !== ".." &&
    !relativeFilePath.startsWith("../") &&
    override.files.some((pattern) =>
      matchesGlob(relativeFilePath, pattern.startsWith("./") ? pattern.slice(2) : pattern),
    )
  );
}

/** Applies authored severities, clearing explicit settings where requested. */
function applyRuleSeverities(
  target: Record<string, RuleSeverityOverride>,
  authored: AuthoredRuleSeverities,
): void {
  mergeStringMap(target, authored);
}

/** Applies canonical-tag severity maps, preserving omission and explicit resets. */
function applyTagRuleSeverities(
  target: Record<string, Record<string, RuleSeverityOverride>>,
  authored: AuthoredRuleSeveritiesByTag | undefined,
): void {
  if (authored === null) {
    for (const tag of Object.keys(target)) delete target[tag];
    return;
  }
  if (authored === undefined) return;
  for (const [tag, rules] of Object.entries(authored)) {
    applyTagRuleSeverity(target, tag, rules);
  }
}

/** Applies one tag's rules and removes empty effective maps after resets. */
function applyTagRuleSeverity(
  target: Record<string, Record<string, RuleSeverityOverride>>,
  tag: string,
  rules: AuthoredRuleSeverities | null,
): void {
  if (rules === null) {
    delete target[tag];
    return;
  }
  const severities = target[tag] ?? {};
  target[tag] = severities;
  applyRuleSeverities(severities, rules);
  if (Object.keys(severities).length === 0) delete target[tag];
}

/** A later general severity supersedes an earlier per-tag severity for the same rule. */
function supersedeTagSeverities(
  target: Record<string, Record<string, RuleSeverityOverride>>,
  authored: Readonly<Record<string, RuleSeverityOverride | boolean | null | undefined>> | null,
): void {
  if (authored === null) return;
  for (const [rule, severity] of Object.entries(authored)) {
    if (severity === null || severity === undefined) continue;
    for (const [tag, severities] of Object.entries(target)) {
      delete severities[rule];
      if (Object.keys(severities).length === 0) delete target[tag];
    }
  }
}

/** Applies replacement and reset semantics to source lists across config layers. */
function resolveSources(layers: readonly AuthoredParserSettings[]): readonly string[] | undefined {
  let sources: readonly string[] | undefined;
  for (const layer of layers) {
    if (layer.sources !== undefined) sources = layer.sources ?? undefined;
  }
  return sources === undefined ? undefined : [...sources];
}

/** A loaded `cssdoc.json` (plus the files it `extends`), ready to configure a parser. */
export class CssDocConfigFile {
  /** The absolute path the file was loaded from (or would be, when not found). */
  readonly filePath: string;
  /** Whether the file was absent. */
  readonly fileNotFound: boolean;
  /** Parse/validation/resolution messages collected while loading (this file only). */
  readonly messages: readonly string[];
  /** Whether the file disables the standard tags. */
  readonly noStandardTags?: boolean | null;
  /** The custom tag definitions declared by this file. */
  readonly tagDefinitions: readonly CssDocTagDefinition[];
  /** Per-tag support overrides declared by this file. */
  readonly supportForTags: ReadonlyMap<string, boolean | null> | null;
  /** Release-stage vocabulary operations declared by this file. */
  readonly stages?: AuthoredStages;
  /** The resolved files this one `extends`, in declaration order. */
  readonly extendsFiles: readonly CssDocConfigFile[];
  /** Source globs relative to this config's directory, or undefined for default discovery. */
  readonly sources: readonly string[] | undefined;
  /** The modifier convention declared by this file, if any. */
  readonly modifierConvention?: ModifierConventionInput | null;
  /** How inline `/* … *\/` comments combine with tag prose, if declared by this file. */
  readonly inlineComments?: InlineCommentMode | null;
  /** Prose overrides declared by this file. */
  readonly prose?: ProseSettings | null;
  /** Remark-kind policies declared by this file. */
  readonly remarks?: RemarksSettings | null;
  /** Explicit prose inheritance policies, merged across `extends`. */
  readonly inheritance: InheritanceConfig;
  /** Membership conflict and reciprocity policies, merged across `extends`. */
  readonly membership: Readonly<MembershipConfig>;
  /**
   * Upstream cssdoc providers this file consumes (this file's own — NOT inherited via `extends`, which
   * carries configuration, not components). Resolve with {@link resolveProviders}.
   */
  readonly providers: readonly ProviderRef[];
  /**
   * The per-rule severity overrides, merged across the `extends` chain (this file wins). Not the
   * resolved severities — pass these to `resolveRuleSeverities` in `@cssdoc/providers`.
   */
  readonly ruleSeverities: Readonly<Record<string, RuleSeverityOverride>>;
  /** Per-glob rule overrides, merged across `extends` before this file's overrides. */
  readonly ruleOverrides: readonly ResolvedRuleOverrideBlock[];
  /** Rule behavior policy options, merged across `extends` (this file wins). */
  readonly ruleOptions: Readonly<RuleOptionsConfig>;
  /**
   * The name-case conventions, merged across the `extends` chain (this file wins). Pass to
   * `resolveNaming` in `@cssdoc/providers`.
   */
  readonly naming: Readonly<NamingOverride>;
  /**
   * The precedence model when multiple records define the same modifier (with at least one marked
   * `@global`): `"base"` (explicit modifiers override global; default) or `"global"` (global overrides).
   * Merged across the `extends` chain (this file wins). Passed to `@cssdoc/index` for validation.
   */
  readonly globalPrecedence: "base" | "global";
  private readonly authoredSettings: ConfigFileInit;
  private readonly hasCircularExtends: boolean;
  private readonly orderedLayers: CssDocConfigFile[];
  /**
   * Presentation options merged across the `extends` chain (this file wins). Hosts read these as
   * defaults; explicit options still override. Not part of the parser `CssDocConfiguration`.
   */
  readonly render: Readonly<RenderConfig>;

  private constructor(init: ConfigFileInit) {
    this.authoredSettings = init;
    this.filePath = init.filePath;
    this.fileNotFound = init.fileNotFound;
    this.messages = init.messages;
    this.hasCircularExtends =
      init.circular === true || init.extendsFiles.some((file) => file.hasCircularExtends);
    this.noStandardTags = init.noStandardTags;
    this.tagDefinitions = init.tagDefinitions;
    this.supportForTags = init.supportForTags;
    this.stages = init.stages;
    this.extendsFiles = init.extendsFiles;
    this.orderedLayers = configLayers([this]);
    this.modifierConvention = init.modifierConvention;
    this.inlineComments = init.inlineComments;
    this.prose = init.prose;
    this.remarks = init.remarks;
    this.providers = init.providers;
    const inheritance: {
      fields: Record<string, InheritancePolicy>;
      remarkKinds: Record<string, Exclude<InheritancePolicy, "fill">>;
    } = { fields: {}, remarkKinds: {} };
    const membership = { ...DEFAULT_MEMBERSHIP };
    const severities: Record<string, RuleSeverityOverride> = {};
    const naming: NamingOverride = {};
    const ruleOptions: RuleOptionsConfig = {};
    const render: RenderConfig = {};
    const overrides: ResolvedRuleOverrideBlock[] = [];
    let globalPrecedence: "base" | "global" | undefined;
    const layers = [...configLayers(init.extendsFiles).map((file) => file.authoredSettings), init];
    for (const layer of layers) {
      applyRuleSeverities(severities, layer.rules);
      if (layer.overrides === null) overrides.length = 0;
      else overrides.push(...layer.overrides);
      mergeNaming(naming, layer.naming);
      mergeInheritance(inheritance, layer.inheritance);
      mergeMembership(membership, layer.membership);
      mergeRuleOptions(ruleOptions, layer.ruleOptions);
      mergeRender(render, layer.render);
      if (layer.globalPrecedence !== undefined) {
        globalPrecedence = layer.globalPrecedence ?? undefined;
      }
    }

    this.ruleSeverities = severities;
    this.sources = resolveSources(layers);
    this.inheritance = {
      fields: { ...inheritance.fields },
      remarkKinds: { ...inheritance.remarkKinds },
    };
    this.membership = membership;
    this.ruleOverrides = overrides;
    this.naming = naming;
    this.ruleOptions = ruleOptions;
    this.render = render;
    this.globalPrecedence = globalPrecedence ?? "base";
  }

  /** Whether this file — or any file it extends — reported an error. */
  get hasErrors(): boolean {
    return this.messages.length > 0 || this.extendsFiles.some((f) => f.hasErrors);
  }

  /** A newline-joined summary of every message from this file and its `extends` chain. */
  getErrorSummary(): string {
    const messages = new Set<string>();
    const seen = new Set<CssDocConfigFile>();
    const visit = (file: CssDocConfigFile): void => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const message of file.messages) messages.add(`${file.filePath}: ${message}`);
      for (const parent of file.extendsFiles) visit(parent);
    };
    visit(this);
    return [...messages].join("\n");
  }

  /**
   * Apply this file (and its `extends` chain) onto a {@link CssDocConfiguration}. Extended files are
   * applied first so this file's settings win.
   *
   * @param configuration - The configuration to mutate.
   */
  configureParser(configuration: CssDocConfiguration): void {
    applyParserLayers(configuration, this.orderedLayers);
    configuration.setInheritanceSettings(this.inheritance);
    configuration.setGlobalPrecedence(this.globalPrecedence);
  }

  /**
   * Build a {@link CssDocConfiguration} from this file. Convenience for the common case.
   *
   * @returns A fresh configuration with this file applied.
   */
  toConfiguration(): CssDocConfiguration {
    const configuration = new CssDocConfiguration();
    this.configureParser(configuration);
    return configuration;
  }

  /**
   * Return rule severities for a file, applying each layer's rules and matching overrides in order.
   * Override globs are relative to the config file where the block was authored; later layers win.
   */
  ruleSeveritiesForFile(filePath: string): Record<string, RuleSeverityOverride> {
    const severities: Record<string, RuleSeverityOverride> = {};
    const absoluteFilePath = resolve(filePath);
    const activeOverrides = new Set(this.ruleOverrides);
    for (const layer of this.orderedLayers) {
      applyRuleSeverities(severities, layer.authoredSettings.rules);
      for (const override of layer.authoredSettings.overrides ?? []) {
        if (!activeOverrides.has(override)) continue;
        if (matchesOverride(override, absoluteFilePath)) {
          applyRuleSeverities(severities, override.rules);
        }
      }
    }
    return severities;
  }

  /**
   * Resolve naming and rule policies for a file in config-layer and override declaration order.
   *
   * @param filePath - Path of the file being linted.
   * @returns The effective lint-only policies.
   */
  lintPolicyForFile(filePath: string): { naming: NamingOverride; ruleOptions: RuleOptionsConfig } {
    const naming: NamingOverride = {};
    const ruleOptions: RuleOptionsConfig = {};
    const absoluteFilePath = resolve(filePath);
    const activeOverrides = new Set(this.ruleOverrides);
    for (const layer of this.orderedLayers) {
      mergeNaming(naming, layer.authoredSettings.naming);
      mergeRuleOptions(ruleOptions, layer.authoredSettings.ruleOptions);
      for (const override of layer.authoredSettings.overrides ?? []) {
        if (!activeOverrides.has(override) || !matchesOverride(override, absoluteFilePath)) {
          continue;
        }
        mergeOverridePolicies(naming, ruleOptions, override);
      }
    }
    return { naming, ruleOptions };
  }

  /**
   * Return explicit tag-scoped rule severities for a file. Later general severities supersede earlier
   * tag-specific values; tag-specific values in the same layer then take precedence.
   */
  ruleSeveritiesByTagForFile(
    filePath?: string,
    hostRules?: Readonly<Record<string, RuleSeverityOverride | boolean | undefined>>,
  ): Record<string, Record<string, RuleSeverityOverride>> {
    const severities: Record<string, Record<string, RuleSeverityOverride>> = {};
    const absoluteFilePath = filePath === undefined ? undefined : resolve(filePath);
    const activeOverrides = new Set(this.ruleOverrides);
    for (const layer of this.orderedLayers) {
      supersedeTagSeverities(severities, layer.authoredSettings.rules);
      applyTagRuleSeverities(severities, layer.authoredSettings.ruleSeveritiesByTag);
      for (const override of layer.authoredSettings.overrides ?? []) {
        if (
          !activeOverrides.has(override) ||
          absoluteFilePath === undefined ||
          !matchesOverride(override, absoluteFilePath)
        ) {
          continue;
        }
        supersedeTagSeverities(severities, override.rules);
        applyTagRuleSeverities(severities, override.ruleSeveritiesByTag);
      }
    }
    if (hostRules) supersedeTagSeverities(severities, hostRules);
    return severities;
  }

  /**
   * Load a `cssdoc.json` from an exact path. Missing files yield a `fileNotFound` instance (not an
   * error); malformed ones collect messages.
   *
   * @param filePath - The config file path (resolved to absolute).
   * @returns The loaded config file.
   */
  static loadFile(filePath: string): CssDocConfigFile {
    return CssDocConfigFile.loadFileRecursive(resolve(filePath), new Set(), new Map());
  }

  /**
   * Find and load the nearest `cssdoc.json`, walking upward from `folderPath` to the filesystem root.
   *
   * @param folderPath - The folder to start from.
   * @returns The nearest config file, or a `fileNotFound` instance rooted at `folderPath`.
   */
  static loadForFolder(folderPath: string): CssDocConfigFile {
    const path = findConfigFile(folderPath);
    if (path !== undefined) return CssDocConfigFile.loadFileRecursive(path, new Set(), new Map());
    return new CssDocConfigFile({
      filePath: resolve(folderPath, CSSDOC_CONFIG_FILENAME),
      fileNotFound: true,
      messages: [],
      tagDefinitions: [],
      supportForTags: new Map(),
      extendsFiles: [],
      providers: [],
      rules: {},
      ruleSeveritiesByTag: {},
      overrides: [],
      ruleOptions: {},
      naming: {},
      render: {},
    });
  }

  private static emptyConfig(
    filePath: string,
    fileNotFound: boolean,
    messages: string[],
    circular = false,
  ): CssDocConfigFile {
    return new CssDocConfigFile({
      filePath,
      fileNotFound,
      messages,
      circular,
      tagDefinitions: [],
      supportForTags: new Map(),
      extendsFiles: [],
      providers: [],
      rules: {},
      ruleSeveritiesByTag: {},
      overrides: [],
      ruleOptions: {},
      naming: {},
      render: {},
    });
  }

  private static loadFileRecursive(
    filePath: string,
    visited: Set<string>,
    cache: Map<string, CssDocConfigFile>,
  ): CssDocConfigFile {
    const messages: string[] = [];
    const empty = (fileNotFound: boolean): CssDocConfigFile =>
      CssDocConfigFile.emptyConfig(filePath, fileNotFound, messages);
    if (visited.has(filePath)) {
      messages.push(`Circular extends reference: ${[...visited, filePath].join(" -> ")}.`);
      return CssDocConfigFile.emptyConfig(filePath, false, messages, true);
    }
    const cached = cache.get(filePath);
    if (cached) return cached;
    visited.add(filePath);
    try {
      if (!existsSync(filePath)) {
        const missing = empty(true);
        cache.set(filePath, missing);
        return missing;
      }

      const raw = readConfig(filePath, messages);
      if (!raw) {
        const invalid = empty(false);
        cache.set(filePath, invalid);
        return invalid;
      }
      const extendsFiles = CssDocConfigFile.loadExtends(
        filePath,
        raw.extends ?? [],
        visited,
        cache,
        messages,
      );
      const tagDefinitions = resolvedTagDefinitions(raw, extendsFiles, messages);
      const config = new CssDocConfigFile({
        filePath,
        fileNotFound: false,
        messages,
        noStandardTags: raw.noStandardTags,
        tagDefinitions,
        supportForTags:
          raw.supportForTags === null ? null : new Map(Object.entries(raw.supportForTags ?? {})),
        stages: readStages(raw, messages),
        extendsFiles,
        modifierConvention: raw.modifierConvention,
        sources: raw.sources,
        inlineComments: raw.inlineComments,
        ...validatedParserSettings(raw, extendsFiles, tagDefinitions, messages),
        ...authoredResolutionPolicies(raw),
        ...providerAndRenderSettings(raw, filePath, messages, extendsFiles, tagDefinitions),
        ruleOptions:
          validatedRuleOptions(raw.ruleOptions, messages) ?? (raw.ruleOptions === null ? null : {}),
      });
      if (!config.hasCircularExtends) cache.set(filePath, config);
      return config;
    } finally {
      visited.delete(filePath);
    }
  }

  private static loadExtends(
    filePath: string,
    refs: string[],
    visited: Set<string>,
    cache: Map<string, CssDocConfigFile>,
    messages: string[],
  ): CssDocConfigFile[] {
    const requireFrom = createRequire(filePath);
    const files: CssDocConfigFile[] = [];
    for (const ref of refs) {
      let resolved: string;
      try {
        resolved = ref.startsWith(".") ? resolve(dirname(filePath), ref) : requireFrom.resolve(ref);
      } catch (error) {
        const message = isErrorInstance(error) ? error.message : String(error);
        messages.push(`Cannot resolve extends "${ref}": ${message}`);
        continue;
      }
      const extended = CssDocConfigFile.loadFileRecursive(resolved, visited, cache);
      if (extended.fileNotFound) messages.push(`Cannot resolve extends "${ref}": file not found.`);
      files.push(extended);
    }
    return files;
  }
}
