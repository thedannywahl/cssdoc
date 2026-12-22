import { RULE_CATALOG, type CssDocConfiguration } from "@cssdoc/core";

import type {
  AuthoredRuleSeverities,
  AuthoredRuleSeveritiesByTag,
  RuleSeverityOverride,
  AuthoredRuleOptionsConfig,
  AuthoredStages,
  AuthoredNamingOverride,
  RawConfig,
} from "./types.ts";

/** Preserves same-realm `instanceof Error` semantics for configuration diagnostics. */
export const isErrorInstance = (error: unknown): error is Error => error instanceof Error;

/** Reports invalid custom naming patterns in one authored config layer. */
function validateNaming(
  naming: AuthoredNamingOverride | null | undefined,
  messages: string[],
): void {
  for (const kind of ["component", "part"] as const) {
    const pattern = naming?.[kind];
    if (pattern === undefined || pattern === null || pattern === "") continue;
    try {
      new RegExp(pattern, "u").test("");
    } catch (error) {
      messages.push(
        `Invalid naming.${kind} pattern: ${isErrorInstance(error) ? error.message : String(error)}`,
      );
    }
  }
}

/** Validates naming patterns at the top level and in every override. */
export function validateNamingSettings(raw: RawConfig, messages: string[]): void {
  validateNaming(raw.naming, messages);
  for (const override of raw.overrides ?? []) validateNaming(override.naming, messages);
}

/** Rejects support settings for tags absent from the inherited and local vocabulary. */
export function validateTagSupport(
  support: RawConfig["supportForTags"],
  configuration: CssDocConfiguration,
  messages: string[],
): void {
  for (const tag of Object.keys(support ?? {})) {
    if (!configuration.tryGetTagDefinition(tag)) {
      messages.push(`Unknown tag ${JSON.stringify(tag)} in supportForTags.`);
    }
  }
}

/** Rejects contradictory release-stage operations within one config layer. */
export function readStages(raw: RawConfig, messages: string[]): AuthoredStages | undefined {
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

/** Restricts order entries to parent tags and their named remark kinds or example labels. */
const TAG_ORDER_ENTRY: RegExp =
  /^(?:remarks(?:\.[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?|example(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)?)$/u;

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
export function validatedRuleOptions(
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
export function validatedTagRuleSeverities(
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
