import { parse, type JSONPath, type ParseError } from "jsonc-parser";

import { reportInvalidConfig, sourceKeyRange, sourceRange } from "./jsonc.ts";
import {
  assertCssDocConfigSourceVersion,
  isRecord,
  migrationIssue,
  migrationOutcome,
  priorDirectiveMigrationResult,
  sha256,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationResult,
  type CssDocHostConfigMigrationOptions,
} from "./report.ts";
import {
  AUTHOR_RULE_NAME_SET,
  LEGACY_CONFIG_RULE_NAME_SET,
  LEGACY_REMOVED_TAG_SETTINGS,
  migrateExactRuleMap,
  migrateScopedRuleMap,
  reportAmbiguousAliasRule,
  reportRemovedSummaryConflictRule,
  reportRemovedTagSetting,
} from "./settings.ts";

/** Matches supported static host-config extensions. */
const HOST_CONFIG_JSON_PATH: RegExp = /\.jsonc?$/iu;
/** Location of the cssdoc rule's host-specific option object. */
interface HostRuleOptionsLocation {
  options: Record<string, unknown>;
  path: JSONPath;
}

/** Finds each statically configured cssdoc authoring rule in a host config tree. */
function findHostRuleOptions(
  value: unknown,
  path: JSONPath = [],
  found: HostRuleOptionsLocation[] = [],
): HostRuleOptionsLocation[] {
  if (Array.isArray(value)) {
    value.forEach((item, index) => findHostRuleOptions(item, [...path, index], found));
    return found;
  }
  if (!isRecord(value)) return found;
  const location = hostRuleOptionsLocation(value, path);
  if (location !== undefined) found.push(location);
  for (const [key, child] of Object.entries(value)) {
    if (key !== "rules") findHostRuleOptions(child, [...path, key], found);
  }
  return found;
}

/** Extracts the option object for one host rule block, if it has a static shape. */
function hostRuleOptionsLocation(
  value: Record<string, unknown>,
  path: JSONPath,
): HostRuleOptionsLocation | undefined {
  const { rules } = value;
  if (!isRecord(rules) || !Object.hasOwn(rules, "cssdoc/valid-doc-comments")) return undefined;
  const rulePath = [...path, "rules", "cssdoc/valid-doc-comments"];
  const ruleOptions = rules["cssdoc/valid-doc-comments"];
  if (Array.isArray(ruleOptions) && isRecord(ruleOptions[1])) {
    return { options: ruleOptions[1], path: [...rulePath, 1] };
  }
  return isRecord(ruleOptions) ? { options: ruleOptions, path: rulePath } : undefined;
}

/** Migrates one cssdoc rule option block using config-equivalent mappings. */
function migrateHostRuleOptions(
  source: string,
  location: HostRuleOptionsLocation,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const { options, path: optionsPath } = location;
  if (!isRecord(options.rules)) return source;
  let content = migrateExactRuleMap(source, options.rules, [...optionsPath, "rules"], path, issues);
  content = migrateScopedRuleMap(content, options, optionsPath, path, issues);
  reportAmbiguousAliasRule(content, options, optionsPath, path, issues);
  return content;
}

/** Reports host tag scopes that have no equivalent in the 1.0 grammar. */
function reportRemovedHostTagSettings(
  source: string,
  options: Record<string, unknown>,
  optionsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  if (!isRecord(options.ruleSeveritiesByTag)) return;
  for (const key of Object.keys(options.ruleSeveritiesByTag)) {
    const bare = key.startsWith("@") ? key.slice(1) : key;
    if (LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) {
      reportRemovedTagSetting(source, key, optionsPath, path, issues);
    }
  }
}

/** Reports parser policy that must move to cssdoc configuration. */
function reportHostParserPolicy(
  source: string,
  host: CssDocHostConfigMigrationOptions["host"],
  { options, path: optionsPath }: HostRuleOptionsLocation,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const key of ["modifierConvention", "structureIgnore"]) {
    if (!Object.hasOwn(options, key)) continue;
    const target = key === "structureIgnore" ? "ruleOptions.structureIgnore" : key;
    issues.push(
      migrationIssue(
        path,
        "unsupported-config-setting",
        `Move ${host} option "${key}" to "${target}" in cssdoc.json and review its scope.`,
        sourceKeyRange(source, [...optionsPath, key]) ?? sourceRange(source, [...optionsPath, key]),
      ),
    );
  }
}

/** Reports unknown or usage-only names in supported host rule-option maps. */
function reportUnknownHostRuleOptions(
  source: string,
  host: CssDocHostConfigMigrationOptions["host"],
  locations: readonly HostRuleOptionsLocation[],
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const location of locations) {
    const { options, path: optionsPath } = location;
    reportRemovedSummaryConflictRule(source, options, optionsPath, path, issues);
    reportRemovedHostTagSettings(source, options, optionsPath, path, issues);
    reportHostParserPolicy(source, host, location, path, issues);
    if (!isRecord(options.rules)) continue;
    reportUnknownHostRuleMap(source, host, options.rules, optionsPath, path, issues);
  }
}

/** Reports unknown rule names in one host options map. */
function reportUnknownHostRuleMap(
  source: string,
  host: CssDocHostConfigMigrationOptions["host"],
  rules: Record<string, unknown>,
  optionsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const rule of Object.keys(rules)) {
    if (typeof rules[rule] === "boolean") {
      issues.push(
        migrationIssue(
          path,
          "unsupported-config-setting",
          `${host} rule "${rule}" uses a boolean severity; replace it with "off", "warn", or "error".`,
          sourceRange(source, [...optionsPath, "rules", rule]),
        ),
      );
    }
    if (rule === "record-summary-conflict") continue;
    if (AUTHOR_RULE_NAME_SET.has(rule) || LEGACY_CONFIG_RULE_NAME_SET.has(rule)) continue;
    issues.push(
      migrationIssue(
        path,
        "unsupported-config-setting",
        `${host} cssdoc rule options contain unrecognized authoring rule "${rule}"; review the mapping.`,
        sourceKeyRange(source, [...optionsPath, "rules", rule]) ??
          sourceRange(source, [...optionsPath, "rules", rule]),
      ),
    );
  }
}

/** Reports ESLint rule and preset names removed by the 1.0 severity split. */
function reportRemovedEslintIntegration(
  source: string,
  value: unknown,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  at: JSONPath = [],
): void {
  if (
    typeof value === "string" &&
    ["cssdoc/strict", "cssdoc/relaxed", "plugin:cssdoc/strict", "plugin:cssdoc/relaxed"].includes(
      value,
    )
  ) {
    issues.push(
      migrationIssue(
        path,
        "manual-integration-update",
        `Replace the removed ESLint ${value} preset with recommended and set rule severities in cssdoc.json.`,
        sourceRange(source, at),
      ),
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      reportRemovedEslintIntegration(source, item, path, issues, [...at, index]),
    );
    return;
  }
  if (!isRecord(value)) return;
  for (const [key, item] of Object.entries(value)) {
    const itemPath = [...at, key];
    if (key === "cssdoc/valid-doc-comments" && at.at(-1) === "rules") {
      issues.push(
        migrationIssue(
          path,
          "manual-integration-update",
          "Replace ESLint cssdoc/valid-doc-comments with cssdoc/doc-errors and cssdoc/doc-warnings; configure both with identical options and set cssdoc severities in cssdoc.json.",
          sourceKeyRange(source, itemPath) ?? sourceRange(source, itemPath),
        ),
      );
    }
    reportRemovedEslintIntegration(source, item, path, issues, itemPath);
  }
}

/** Migrates supported rule options and records invalid JSONC without changing it. */
function migrateHostConfigContent(
  source: string,
  options: CssDocHostConfigMigrationOptions,
  issues: CssDocConfigMigrationIssue[],
): string {
  const parseErrors: ParseError[] = [];
  const value: unknown = parse(source, parseErrors, { allowTrailingComma: true });
  if (
    parseErrors.length > 0 ||
    (!isRecord(value) && !(options.host === "eslint" && Array.isArray(value)))
  ) {
    reportInvalidConfig(options.path, parseErrors, issues);
    return source;
  }
  let content = source;
  for (const location of findHostRuleOptions(value)) {
    content = migrateHostRuleOptions(content, location, options.path, issues);
  }
  const finalParseErrors: ParseError[] = [];
  const migratedValue: unknown = parse(content, finalParseErrors, { allowTrailingComma: true });
  if (finalParseErrors.length === 0) {
    reportUnknownHostRuleOptions(
      content,
      options.host,
      findHostRuleOptions(migratedValue),
      options.path,
      issues,
    );
    if (options.host === "eslint") {
      reportRemovedEslintIntegration(content, migratedValue, options.path, issues);
    }
  }
  return content;
}

/** Converts rule options in static ESLint or Stylelint JSON/JSONC files. */
export function migrateCssDocHostConfigText(
  source: string,
  options: CssDocHostConfigMigrationOptions,
): CssDocConfigMigrationResult {
  assertCssDocConfigSourceVersion(options.sourceVersion);
  const previous = priorDirectiveMigrationResult(source, options);
  if (previous !== undefined) return previous;
  const beforeSha256 = sha256(source);
  const issues: CssDocConfigMigrationIssue[] = [];
  const isStaticConfig = HOST_CONFIG_JSON_PATH.test(options.path);
  const content = isStaticConfig ? migrateHostConfigContent(source, options, issues) : source;
  if (!isStaticConfig) {
    issues.push(
      migrationIssue(
        options.path,
        "dynamic-host-config",
        `${options.host} host configs must be static JSON or JSONC for automated migration; review dynamic configuration manually.`,
      ),
    );
  }
  return migrationOutcome(
    source,
    content,
    options.path,
    options.sourceVersion,
    beforeSha256,
    issues,
  );
}
