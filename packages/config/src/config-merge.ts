import { isValidOutputDestination, parseReference } from "@cssdoc/core";

import type {
  MembershipConfig,
  FieldMergers,
  AuthoredMembershipConfig,
  AuthoredInheritanceConfig,
  MutableInheritanceConfig,
  NamingOverride,
  AuthoredNamingOverride,
  AuthoredRenderConfig,
  RenderConfig,
  AuthoredRuleOptionsConfig,
  RuleOptionsConfig,
  ResolvedRuleOverrideBlock,
} from "./config-types.ts";

/** Defaults selected by the 1.0 membership contract. */
export const DEFAULT_MEMBERSHIP: MembershipConfig = {
  conflicts: "unresolved",
  reciprocity: "infer",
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

/** Applies a merge table or clears its fields when the entire setting is reset. */
export function mergeNullableFields<T extends object, A extends object>(
  target: T,
  next: A | null,
  mergers: FieldMergers<T, A> & { [K in keyof T]-?: unknown },
): void {
  if (next === null) clearFields(target, mergers);
  else mergeFields(target, next, mergers);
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
export function mergeMembership(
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

/** Merges string entries, deleting an inherited override when a value is reset. */
export function mergeStringMap<T extends string>(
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
export function mergeInheritance(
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
export const NAMING_MERGERS: FieldMergers<NamingOverride, AuthoredNamingOverride> = {
  component: (target, value) => mergeSetting(target, "component", value),
  part: (target, value) => mergeSetting(target, "part", value),
};

/** Reports malformed record references and non-portable explicit output slugs. */
export function validateRenderDestinations(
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
export const RENDER_MERGERS: FieldMergers<RenderConfig, AuthoredRenderConfig> = {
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
export const RULE_OPTION_MERGERS: FieldMergers<RuleOptionsConfig, AuthoredRuleOptionsConfig> = {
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

/** Applies the lint policies explicitly present in an override block. */
export function mergeOverridePolicies(
  naming: NamingOverride,
  ruleOptions: RuleOptionsConfig,
  override: ResolvedRuleOverrideBlock,
): void {
  if (override.naming !== undefined) mergeNullableFields(naming, override.naming, NAMING_MERGERS);
  if (override.ruleOptions !== undefined) {
    mergeNullableFields(ruleOptions, override.ruleOptions, RULE_OPTION_MERGERS);
  }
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
