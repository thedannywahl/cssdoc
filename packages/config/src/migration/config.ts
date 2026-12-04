import { maskLeadingBom } from "@cssdoc/core/lite";
import { applyEdits, modify, parse, type ParseError } from "jsonc-parser";

import packageMetadata from "../../package.json" with { type: "json" };
import { validateRawConfigSchema } from "../CssDocConfigFile.ts";
import {
  removeValue,
  reportInvalidConfig,
  setValue,
  sourceKeyRange,
  sourceRange,
  validationPath,
} from "./jsonc.ts";
import {
  assertCssDocConfigSourceVersion,
  isRecord,
  isStructureIgnoreList,
  migrationIssue,
  migrationOutcome,
  migrationResult,
  parseMigrationFile,
  sha256,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationOptions,
  type CssDocConfigMigrationResult,
} from "./report.ts";
import { migrateRuleSettings } from "./settings.ts";

/** Adds issues for settings that the target config schema cannot represent. */
function validateMigratedConfig(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length > 0) return;
  if (validateRawConfigSchema(value)) return;
  reportUnsupportedConfigSchemaErrors(content, path, issues);
}

/** Converts target-schema failures into source-mapped migration issues. */
function reportUnsupportedConfigSchemaErrors(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const error of validateRawConfigSchema.errors ?? []) {
    const location = validationPath(error);
    const range = sourceRange(content, location);
    const additionalProperty =
      error.keyword === "additionalProperties" &&
      isRecord(error.params) &&
      typeof error.params.additionalProperty === "string";
    const setting = location.length > 0 ? location.join(".") : "config";
    issues.push(
      migrationIssue(
        path,
        "unsupported-config-setting",
        `${setting}: ${error.message ?? "is not supported by configVersion 1"}`,
        additionalProperty ? (sourceKeyRange(content, location) ?? range) : range,
      ),
    );
  }
}

/** Converts deterministic legacy section names without changing their order. */
function migrateSectionOrder(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length > 0 || !isRecord(value)) return content;
  const { render } = value;
  if (!isRecord(render) || !Array.isArray(render.sectionOrder)) return content;
  const order: unknown[] = render.sectionOrder;
  const demoIndex = order.indexOf("demo");
  const examplesIndex = order.indexOf("examples");
  reportDemoSectionIssues(content, path, issues, demoIndex, examplesIndex);
  const sections = order.map((section) => migrateSectionName(section));
  const migrated =
    demoIndex === -1 || examplesIndex === -1
      ? sections
      : sections.filter((_, index) => order[index] !== "demo" || index === examplesIndex);
  return migrated.some((section, index) => section !== order[index])
    ? setValue(content, ["render", "sectionOrder"], migrated)
    : content;
}

/** Converts retained legacy section names into their 1.0 remark-kind keys. */
function migrateSectionName(section: unknown): unknown {
  if (section === "usage") return "remarks:usage";
  if (section === "compat") return "remarks:compat";
  if (section === "accessibility") return "remarks:a11y";
  if (section === "see") return "remarks:see";
  return section;
}

/** Reports ambiguous legacy demo ordering. */
function reportDemoSectionIssues(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  demoIndex: number,
  examplesIndex: number,
): void {
  if (demoIndex !== -1 && examplesIndex === -1) {
    issues.push(
      migrationIssue(
        path,
        "ambiguous-legacy-syntax",
        "render.sectionOrder includes `demo` without `examples`; review whether migrating demos to the examples section should expose other examples.",
        sourceRange(content, ["render", "sectionOrder", demoIndex]),
      ),
    );
  }
  if (demoIndex !== -1 && examplesIndex !== -1 && demoIndex !== examplesIndex) {
    issues.push(
      migrationIssue(
        path,
        "ambiguous-legacy-syntax",
        "render.sectionOrder placed `demo` separately from `examples`; merging them changes relative section placement.",
        sourceRange(content, ["render", "sectionOrder", demoIndex]),
      ),
    );
  }
}

/** Checks whether a legacy list can be moved without losing configuration. */
function canMigrateStructureIgnore(
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
): boolean {
  const legacy = config.structureIgnore;
  if (legacy !== null && !isStructureIgnoreList(legacy)) return false;
  return (
    isStructureTargetAvailable(config.ruleOptions) && inheritedContextAvailable(config, options)
  );
}

/** Checks that a target rule-options object doesn't already specify the setting. */
function isStructureTargetAvailable(value: unknown): boolean {
  if (value === undefined) return true;
  return isRecord(value) && !Object.hasOwn(value, "structureIgnore");
}

/** Checks that an additive local list has a known inherited prefix. */
function inheritedContextAvailable(
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
): boolean {
  return (
    config.structureIgnore === null ||
    !Array.isArray(config.extends) ||
    config.extends.length === 0 ||
    options.inheritedStructureIgnore !== undefined
  );
}

/** Moves a legacy additive list without discarding inherited or conflicting settings. */
function migrateStructureIgnore(
  source: string,
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
  changes: string[],
): string {
  if (!Object.hasOwn(config, "structureIgnore")) {
    return preserveInheritedStructureIgnore(source, config, options, changes);
  }
  const legacy = config.structureIgnore;
  if (legacy !== null && !isStructureIgnoreList(legacy)) {
    throw new Error("Validated structureIgnore must contain only strings.");
  }
  const next =
    legacy === null ? null : [...new Set([...(options.inheritedStructureIgnore ?? []), ...legacy])];
  const content = removeValue(setValue(source, ["ruleOptions", "structureIgnore"], next), [
    "structureIgnore",
  ]);
  changes.push(
    "Moved structureIgnore to ruleOptions.structureIgnore and preserved inherited patterns.",
  );
  return content;
}

/** Preserves an inherited union when parent lists now use replacement semantics. */
function preserveInheritedStructureIgnore(
  source: string,
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
  changes: string[],
): string {
  if (!Array.isArray(config.extends) || config.extends.length === 0) return source;
  if (!isStructureTargetAvailable(config.ruleOptions)) return source;
  const inherited = options.inheritedStructureIgnore;
  if (!inherited?.length) return source;
  changes.push("Preserved inherited structureIgnore patterns under ruleOptions.structureIgnore.");
  return setValue(source, ["ruleOptions", "structureIgnore"], inherited);
}

/** Adds the required version and performs deterministic legacy setting conversions. */
function migrateUnversionedConfig(
  source: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  options: CssDocConfigMigrationOptions,
  changes: string[],
): string {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  let content = applyEdits(
    source,
    modify(source, ["configVersion"], 1, {
      formattingOptions: { insertSpaces: true, tabSize: 2, eol },
      getInsertionIndex: () => 0,
    }),
  );
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length === 0 && isRecord(value)) {
    if (isCssdocSchemaUrl(value.$schema)) {
      content = setValue(
        content,
        ["$schema"],
        `https://cssdoc.dev/schemas/${packageMetadata.version}/cssdoc.schema.json`,
      );
    }
    const { render } = value;
    if (isRecord(render)) content = migrateExampleFilters(content, render);
    content = migrateRuleSettings(content, value, path, issues);
    content = migrateStructureIgnore(content, value, options, changes);
  }
  content = migrateSectionOrder(content, path, issues);
  validateMigratedConfig(content, path, issues);
  return content;
}

/** Identifies cssdoc's own schema aliases without replacing a user's custom schema. */
function isCssdocSchemaUrl(value: unknown): boolean {
  return (
    typeof value === "string" &&
    (value === "https://cssdoc.dev/cssdoc.schema.json" ||
      (value.startsWith("https://cssdoc.dev/schemas/") && value.endsWith("/cssdoc.schema.json")))
  );
}

/** Replaces legacy filter resets with the explicit unfiltered mode. */
function migrateExampleFilters(source: string, render: Record<string, unknown>): string {
  const { exampleFilters } = render;
  if (!isRecord(exampleFilters)) return source;
  let content = source;
  for (const [surface, filter] of Object.entries(exampleFilters)) {
    if (filter === null) content = setValue(content, ["render", "exampleFilters", surface], "all");
  }
  return content;
}

/** Reports an unsupported explicit config version without rewriting the file. */
function reportUnsupportedVersion(
  source: string,
  path: string,
  version: unknown,
  issues: CssDocConfigMigrationIssue[],
): void {
  const renderedVersion = JSON.stringify(version) ?? "undefined";
  issues.push(
    migrationIssue(
      path,
      "unsupported-config-setting",
      `Cannot migrate configVersion ${renderedVersion} as a 0.20.x config.`,
      sourceRange(source, ["configVersion"]),
    ),
  );
}

/** Converts a 0.20.x config to the versioned configVersion 1 JSONC shape. */
export function migrateConfigText(
  source: string,
  options: CssDocConfigMigrationOptions,
): CssDocConfigMigrationResult {
  assertCssDocConfigSourceVersion(options.sourceVersion);
  const beforeSha256 = sha256(source);
  const previous = priorConfigMigrationResult(source, options, beforeSha256);
  if (previous !== undefined) return previous;

  const issues: CssDocConfigMigrationIssue[] = [];
  const changes: string[] = [];
  const migrated = migrateConfigSource(maskLeadingBom(source), options, issues, changes);
  const content = source.startsWith("\uFEFF")
    ? `\uFEFF${migrated.startsWith(" ") ? migrated.slice(1) : migrated}`
    : migrated;
  return migrationOutcome(
    source,
    content,
    options.path,
    options.sourceVersion,
    beforeSha256,
    issues,
    changes,
  );
}

/** Reuses a prior outcome or reports a file whose content diverged from that outcome. */
function priorConfigMigrationResult(
  source: string,
  options: CssDocConfigMigrationOptions,
  beforeSha256: string,
): CssDocConfigMigrationResult | undefined {
  const { previousFile } = options;
  if (previousFile === undefined) return undefined;
  const previous = parseMigrationFile(previousFile);
  if (previous.path !== options.path) {
    throw new TypeError(`Previous migration report path doesn't match ${options.path}.`);
  }
  if (previous.afterSha256 === beforeSha256) {
    return migrationResult(source, options.sourceVersion, previous);
  }
  if (previous.beforeSha256 === beforeSha256) return undefined;
  const issue = migrationIssue(
    options.path,
    "file-changed",
    "The file matches neither the recorded before nor after hash; review it before migrating again.",
  );
  return migrationResult(source, options.sourceVersion, {
    path: options.path,
    status: "needs-review",
    beforeSha256,
    afterSha256: beforeSha256,
    issues: [...previous.issues, issue],
  });
}

/** Parses one config and applies the supported legacy conversions. */
function migrateConfigSource(
  source: string,
  options: CssDocConfigMigrationOptions,
  issues: CssDocConfigMigrationIssue[],
  changes: string[],
): string {
  const { path } = options;
  const errors: ParseError[] = [];
  const config: unknown = parse(source, errors, { allowTrailingComma: true });
  if (errors.length > 0 || !isRecord(config)) {
    reportInvalidConfig(path, errors, issues);
    return source;
  }
  if (reportUnsafeStructureMigration(source, config, options, issues)) return source;
  if (config.configVersion === undefined) {
    return migrateUnversionedConfig(source, path, issues, options, changes);
  }
  if (config.configVersion === 1) {
    const content = migrateStructureIgnore(source, config, options, changes);
    validateMigratedConfig(content, path, issues);
    return content;
  }
  reportUnsupportedVersion(source, path, config.configVersion, issues);
  return source;
}

/** Reports unsafe structure migrations before writing any file changes. */
function reportUnsafeStructureMigration(
  source: string,
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
  issues: CssDocConfigMigrationIssue[],
): boolean {
  if (config.configVersion !== undefined && config.configVersion !== 1) return false;
  if (!unsafeStructureIgnoreMigration(config, options)) return false;
  issues.push(
    migrationIssue(
      options.path,
      "unsupported-config-setting",
      `Cannot preserve structureIgnore during config migration.${options.structureIgnoreContextError ? ` ${options.structureIgnoreContextError}` : ""}`,
      sourceRange(source, ["structureIgnore"]) ?? sourceRange(source, ["extends"]),
    ),
  );
  return true;
}

/** Rejects conversions whose inherited list or existing target cannot be preserved safely. */
function unsafeStructureIgnoreMigration(
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
): boolean {
  if (Object.hasOwn(config, "structureIgnore")) return !canMigrateStructureIgnore(config, options);
  if (!Array.isArray(config.extends) || config.extends.length === 0) return false;
  const { ruleOptions } = config;
  if (isRecord(ruleOptions) && Object.hasOwn(ruleOptions, "structureIgnore")) return false;
  if (
    config.extends.length === 1 &&
    ruleOptions !== null &&
    options.structureIgnoreContextError === undefined
  ) {
    return false;
  }
  if (options.inheritedStructureIgnore === undefined) return true;
  return ruleOptions === null && options.inheritedStructureIgnore.length > 0;
}
