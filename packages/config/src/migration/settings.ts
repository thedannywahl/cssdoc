import { AUTHOR_RULE_NAMES, type AuthorRuleId } from "@cssdoc/core/lite";
import { findNodeAtLocation, parse, parseTree, type JSONPath } from "jsonc-parser";

import { removeValue, setValue, sourceKeyRange, sourceRange } from "./jsonc.ts";
import { isRecord, migrationIssue, type CssDocConfigMigrationIssue } from "./report.ts";

/** Legacy authoring rules renamed without changing their scope. */
export const LEGACY_RULE_ALIASES: Readonly<Record<string, AuthorRuleId>> = {
  "private-member-orphaned": "restricted-member-outside-structure",
};

/** Legacy authoring rules replaced by a rule scoped to specific authored tags. */
export const LEGACY_SCOPED_RULE_ALIASES: Readonly<
  Record<string, { rule: AuthorRuleId; tags: readonly string[] }>
> = {
  "name-not-in-css": { rule: "surface-not-found", tags: ["modifier", "part"] },
  "undocumented-modifier": { rule: "undocumented-surface", tags: ["modifier"] },
  "undocumented-part": { rule: "undocumented-surface", tags: ["part"] },
  "undocumented-css-part": { rule: "undocumented-surface", tags: ["csspart"] },
  "member-of-unknown-component": { rule: "reference-not-found", tags: ["memberOf"] },
  "members-unknown-component": { rule: "reference-not-found", tags: ["member"] },
  "affects-unknown-component": { rule: "reference-not-found", tags: ["affects"] },
  "structure-unknown-record": { rule: "reference-not-found", tags: ["structure"] },
  "structure-ambiguous-record": { rule: "ambiguous-reference", tags: ["structure"] },
};

/** Legacy synonyms replaced by their canonical 1.0 names. */
export const LEGACY_TAG_RENAMES: Readonly<Record<string, string>> = {
  category: "group",
  noextend: "preventExtensions",
  cssproperty: "property",
  tokens: "token",
  animation: "keyframes",
  responsive: "media",
};
/** Tags whose replacement can't carry the same tag-scoped rule settings. */
export const LEGACY_REMOVED_TAG_SETTINGS: ReadonlySet<string> = new Set([
  "summary",
  "visibility",
  "defaultvalue",
  "privateremarks",
  "usage",
  "compat",
  "a11y",
  "accessibility",
  "see",
  "todo",
  "interaction",
  "alias",
  "annotations",
]);
/** Renames exact legacy rules in one general or file-scoped rule map. */
export function migrateExactRuleMap(
  source: string,
  rules: Record<string, unknown>,
  jsonPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  let content = source;
  for (const [legacyRule, currentRule] of Object.entries(LEGACY_RULE_ALIASES)) {
    content = migrateExactRule(content, rules, jsonPath, path, issues, legacyRule, currentRule);
  }
  return content;
}

/** Migrates one exact rename, retaining conflicting declarations for review. */
function migrateExactRule(
  source: string,
  rules: Record<string, unknown>,
  jsonPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  legacyRule: string,
  currentRule: string,
): string {
  if (!Object.hasOwn(rules, legacyRule)) return source;
  const legacySeverity = rules[legacyRule];
  if (Object.hasOwn(rules, currentRule)) {
    if (rules[currentRule] !== legacySeverity) {
      issues.push(
        migrationIssue(
          path,
          "conflicting-declarations",
          `Both "${legacyRule}" and "${currentRule}" are configured with different severities; resolve the conflict manually.`,
          sourceRange(source, [...jsonPath, legacyRule]),
        ),
      );
      return source;
    }
    return removeValue(source, [...jsonPath, legacyRule]);
  }
  const withCurrentRule = setValue(source, [...jsonPath, currentRule], legacySeverity);
  return removeValue(withCurrentRule, [...jsonPath, legacyRule]);
}

/** Legacy authoring IDs accepted by the config migration mappings. */
export const LEGACY_CONFIG_RULE_NAME_SET: ReadonlySet<string> = new Set([
  ...Object.keys(LEGACY_RULE_ALIASES),
  ...Object.keys(LEGACY_SCOPED_RULE_ALIASES),
]);

/** Moves one legacy rule setting into its equivalent generic, tag-scoped setting. */
export function migrateScopedRuleMap(
  source: string,
  settings: Record<string, unknown>,
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const { rules } = settings;
  if (!isRecord(rules)) return source;
  let content = source;
  for (const [legacyRule, target] of Object.entries(LEGACY_SCOPED_RULE_ALIASES)) {
    content = migrateScopedRule(
      content,
      rules,
      settings,
      legacyRule,
      target,
      settingsPath,
      path,
      issues,
    );
  }
  if (Object.keys(rules).length > 0) {
    const tree = parseTree(content, undefined, { allowTrailingComma: true });
    const remaining = tree && findNodeAtLocation(tree, [...settingsPath, "rules"]);
    if (remaining?.type === "object" && remaining.children?.length === 0) {
      content = removeValue(content, [...settingsPath, "rules"]);
    }
  }
  return content;
}

/** Migrates one legacy rule, preserving conflicts with explicit tag-scoped settings. */
function migrateScopedRule(
  source: string,
  rules: Record<string, unknown>,
  settings: Record<string, unknown>,
  legacyRule: string,
  target: (typeof LEGACY_SCOPED_RULE_ALIASES)[string],
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  if (!Object.hasOwn(rules, legacyRule)) return source;
  const legacySeverity = rules[legacyRule];
  const tagRules = isRecord(settings.ruleSeveritiesByTag) ? settings.ruleSeveritiesByTag : {};
  const conflicts = conflictingScopedTags(tagRules, target, legacySeverity);
  if (conflicts.length > 0) {
    issues.push(
      migrationIssue(
        path,
        "conflicting-declarations",
        `Both "${legacyRule}" and the scoped "${target.rule}" rule for ${conflicts.map((tag) => `"${tag}"`).join(", ")} are configured with different severities; resolve the conflict manually.`,
        sourceRange(source, [...settingsPath, "rules", legacyRule]),
      ),
    );
    return source;
  }
  let content = source;
  for (const tag of target.tags) {
    const scopedRules = tagRules[tag];
    if (isRecord(scopedRules) && Object.hasOwn(scopedRules, target.rule)) continue;
    content = setValue(
      content,
      [...settingsPath, "ruleSeveritiesByTag", tag, target.rule],
      legacySeverity,
    );
  }
  return removeValue(content, [...settingsPath, "rules", legacyRule]);
}

/** Returns tag scopes that already define a different severity for the target rule. */
function conflictingScopedTags(
  tagRules: Record<string, unknown>,
  target: (typeof LEGACY_SCOPED_RULE_ALIASES)[string],
  severity: unknown,
): string[] {
  return target.tags.filter((tag) => {
    const scopedRules = tagRules[tag];
    return (
      isRecord(scopedRules) &&
      Object.hasOwn(scopedRules, target.rule) &&
      scopedRules[target.rule] !== severity
    );
  });
}

/** Migrates rule renames and scoped mappings in global and matching-file settings. */
export function migrateRuleSettings(
  source: string,
  config: Record<string, unknown>,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  let content = source;
  for (const { value, path: settingsPath } of configSettingLayers(config)) {
    if (isRecord(value.rules)) {
      content = migrateExactRuleMap(content, value.rules, [...settingsPath, "rules"], path, issues);
    }
    content = migrateScopedRuleMap(content, value, settingsPath, path, issues);
    reportAmbiguousAliasRule(content, value, settingsPath, path, issues);
    reportRemovedSummaryConflictRule(content, value, settingsPath, path, issues);
  }
  const updated: unknown = parse(content, undefined, { allowTrailingComma: true });
  if (!isRecord(updated)) throw new Error(`Cannot read migrated settings in ${path}.`);
  content = migrateLegacyTagSeverityKeys(content, updated, path, issues);
  reportRemovedTagSettings(content, updated, path, issues);
  return content;
}

/** Reports removed summary-conflict settings without discarding them. */
export function reportRemovedSummaryConflictRule(
  source: string,
  settings: Record<string, unknown>,
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const maps: JSONPath[] = [[...settingsPath, "rules"]];
  if (isRecord(settings.ruleSeveritiesByTag)) {
    for (const tag of Object.keys(settings.ruleSeveritiesByTag)) {
      maps.push([...settingsPath, "ruleSeveritiesByTag", tag]);
    }
  }
  for (const mapPath of maps) {
    const keyPath = [...mapPath, "record-summary-conflict"];
    const range = sourceKeyRange(source, keyPath);
    if (!range) continue;
    issues.push(
      migrationIssue(
        path,
        "ambiguous-rule-mapping",
        '"record-summary-conflict" was removed with @summary; review this rule setting.',
        range,
      ),
    );
  }
}

/** Reports removed tag configuration that can't map to remark kinds safely. */
function reportRemovedTagSettings(
  source: string,
  config: Record<string, unknown>,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const prose = isRecord(config.prose) ? config.prose : {};
  for (const [object, objectPath] of [
    [config.supportForTags, ["supportForTags"]],
    [prose.tags, ["prose", "tags"]],
  ] as const) {
    if (!isRecord(object)) continue;
    reportRemovedTagObject(source, object, objectPath, path, issues);
  }
}

/** Reports removed tags in one config settings map. */
function reportRemovedTagObject(
  source: string,
  object: Record<string, unknown>,
  objectPath: readonly string[],
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const key of Object.keys(object)) {
    const bare = key.startsWith("@") ? key.slice(1) : key;
    if (!LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) continue;
    const range = sourceKeyRange(source, [...objectPath, key]);
    if (!range) throw new Error(`Cannot map tag setting ${JSON.stringify(key)} in ${path}.`);
    issues.push(
      migrationIssue(
        path,
        "ambiguous-rule-mapping",
        `"${key}" configures a removed tag; review its settings against the 1.0 grammar.`,
        range,
      ),
    );
  }
}

/** Reports a removed tag's settings without deleting or guessing their replacement. */
export function reportRemovedTagSetting(
  source: string,
  key: string,
  settingPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const range = sourceKeyRange(source, [...settingPath, "ruleSeveritiesByTag", key]);
  if (!range) throw new Error(`Cannot map tag-scoped setting ${JSON.stringify(key)} in ${path}.`);
  issues.push(
    migrationIssue(
      path,
      "ambiguous-rule-mapping",
      `"${key}" configures a removed tag; review its rules against the 1.0 grammar.`,
      range,
    ),
  );
}

/** Detects another tag setting that resolves to the same canonical spelling. */
function hasTagSettingConflict(keys: string[], key: string, canonical: string): boolean {
  return keys.some((other) => {
    const otherBare = other.startsWith("@") ? other.slice(1) : other;
    const otherName = otherBare.toLowerCase();
    const otherCanonical = Object.hasOwn(LEGACY_TAG_RENAMES, otherName)
      ? LEGACY_TAG_RENAMES[otherName]
      : otherBare;
    return other !== key && otherCanonical.toLowerCase() === canonical.toLowerCase();
  });
}

/** Finds the root and override layers that may contain settings. */
function configSettingLayers(config: Record<string, unknown>) {
  const settings: Array<{ value: Record<string, unknown>; path: JSONPath }> = [
    { value: config, path: [] },
  ];
  if (Array.isArray(config.overrides)) {
    for (const [index, override] of config.overrides.entries()) {
      if (isRecord(override)) settings.push({ value: override, path: ["overrides", index] });
    }
  }
  return settings;
}

/** Renames legacy tag-scoped settings without moving their comments or values. */
function migrateLegacyTagSeverityKeys(
  source: string,
  config: Record<string, unknown>,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  let content = source;
  for (const setting of configSettingLayers(config)) {
    if (!isRecord(setting.value.ruleSeveritiesByTag)) continue;
    const keys = Object.keys(setting.value.ruleSeveritiesByTag);
    for (const key of keys) {
      content = migrateLegacyTagSeverityKey(content, key, keys, setting.path, path, issues);
    }
  }
  return content;
}

/** Renames one tag severity key unless it is removed or conflicts with another key. */
function migrateLegacyTagSeverityKey(
  content: string,
  key: string,
  keys: string[],
  settingPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const bare = key.startsWith("@") ? key.slice(1) : key;
  if (LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) {
    reportRemovedTagSetting(content, key, settingPath, path, issues);
    return content;
  }
  if (!Object.hasOwn(LEGACY_TAG_RENAMES, bare.toLowerCase())) return content;
  const canonical = LEGACY_TAG_RENAMES[bare.toLowerCase()];
  const range = sourceKeyRange(content, [...settingPath, "ruleSeveritiesByTag", key]);
  if (!range) throw new Error(`Cannot map tag-scoped setting ${JSON.stringify(key)} in ${path}.`);
  if (hasTagSettingConflict(keys, key, canonical)) {
    issues.push(
      migrationIssue(
        path,
        "conflicting-declarations",
        `Both "${key}" and "${canonical}" configure the same tag; resolve the conflict manually.`,
        range,
      ),
    );
    return content;
  }
  const replacement = key.startsWith("@") ? `@${canonical}` : canonical;
  return `${content.slice(0, range.start)}${JSON.stringify(replacement)}${content.slice(range.end)}`;
}

/** Keeps the legacy alias rule but flags its context-dependent 1.0 scope for review. */
export function reportAmbiguousAliasRule(
  source: string,
  settings: Record<string, unknown>,
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const { rules } = settings;
  if (!isRecord(rules) || !Object.hasOwn(rules, "alias-requires-canonical")) return;
  issues.push(
    migrationIssue(
      path,
      "ambiguous-rule-mapping",
      `"alias-requires-canonical" needs review: config-only migration cannot determine whether its severity should apply to the 1.0 missing-argument check without also affecting other alias diagnostics.`,
      sourceRange(source, [...settingsPath, "rules", "alias-requires-canonical"]),
    ),
  );
}

/** Registered authoring rules used to identify unknown directive names. */
export const AUTHOR_RULE_NAME_SET: ReadonlySet<string> = new Set(AUTHOR_RULE_NAMES);
