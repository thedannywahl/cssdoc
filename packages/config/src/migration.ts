import { createHash } from "node:crypto";

import { Ajv, type ErrorObject } from "ajv";
import {
  applyEdits,
  findNodeAtLocation,
  modify,
  parse,
  parseTree,
  printParseErrorCode,
  type JSONPath,
  type ParseError,
} from "jsonc-parser";

import { cssDocSchema } from "./schema.ts";

/** Source version accepted by the initial config migration. */
export type CssDocConfigSourceVersion = "0.20.x";

/** Stable issue codes emitted while converting a legacy config. */
export type CssDocConfigMigrationIssueCode =
  | "ambiguous-legacy-syntax"
  | "unsupported-config-setting";

/** Source range for a config migration issue, using UTF-16 offsets. */
export interface CssDocConfigMigrationRange {
  /** Inclusive source offset. */
  start: number;
  /** Exclusive source offset. */
  end: number;
}

/** An unresolved config migration decision. */
export interface CssDocConfigMigrationIssue {
  /** Stable identifier derived from the file, code, range, and reason. */
  id: string;
  /** Broad issue category. */
  code: CssDocConfigMigrationIssueCode;
  /** Source range when the issue maps to authored JSONC. */
  range?: CssDocConfigMigrationRange;
  /** Actionable explanation of the unresolved conversion. */
  reason: string;
}

/** Per-file outcome returned by the config migration API. */
export interface CssDocConfigMigrationFile {
  /** Project-relative path supplied by the caller. */
  path: string;
  /** Final migration status for this file. */
  status: "migrated" | "unchanged" | "needs-review";
  /** SHA-256 of the original file contents. */
  beforeSha256: string;
  /** SHA-256 of the proposed file contents. */
  afterSha256: string;
  /** Unresolved conversions that need author review. */
  issues: readonly CssDocConfigMigrationIssue[];
}

/** Versioned report data for one config migration. */
export interface CssDocConfigMigrationReport {
  /** Independent migration report format version. */
  reportVersion: 1;
  /** Explicit legacy config version being migrated. */
  sourceVersion: CssDocConfigSourceVersion;
  /** Target config version. */
  targetVersion: "1.0";
  /** Config file migration outcome. */
  files: readonly CssDocConfigMigrationFile[];
}

/** Result of migrating one config's source text. */
export interface CssDocConfigMigrationResult {
  /** Proposed JSONC contents; unresolved issues do not discard safe edits. */
  content: string;
  /** Structured migration report for the input config. */
  report: CssDocConfigMigrationReport;
}

/** Options for migrating one config's source text. */
export interface CssDocConfigMigrationOptions {
  /** Explicitly identifies the config's source version. */
  sourceVersion: CssDocConfigSourceVersion;
  /** Project-relative path used in the migration report and issue IDs. */
  path: string;
}

/** Validates the complete proposed config against the published schema. */
const validateConfig = new Ajv({ allErrors: true, strict: false }).compile(cssDocSchema);
/** Matches numeric segments in a JSON pointer. */
const INTEGER_PATH: RegExp = /^\d+$/u;

/** Hashes source or proposed content for migration provenance. */
function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Returns a JSONC node's source range when it exists. */
function sourceRange(source: string, path: JSONPath): CssDocConfigMigrationRange | undefined {
  const tree = parseTree(source);
  const node = tree ? findNodeAtLocation(tree, path) : undefined;
  return node ? { start: node.offset, end: node.offset + node.length } : undefined;
}

/** Applies a JSONC edit while retaining comments and surrounding formatting. */
function setValue(source: string, path: JSONPath, value: unknown): string {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  return applyEdits(
    source,
    modify(source, path, value, {
      formattingOptions: { insertSpaces: true, tabSize: 2, eol },
    }),
  );
}

/** Extracts a source range from an Ajv instance path and additional-property name. */
function validationPath(error: ErrorObject): JSONPath {
  const path = error.instancePath
    .split("/")
    .slice(1)
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"));
  const params: unknown = error.params;
  const additionalProperty =
    isRecord(params) && typeof params.additionalProperty === "string"
      ? params.additionalProperty
      : undefined;
  if (typeof additionalProperty === "string") path.push(additionalProperty);
  return path.map((part) => (INTEGER_PATH.test(part) ? Number(part) : part));
}

/** Builds a stable issue record for a particular file and source range. */
function migrationIssue(
  path: string,
  code: CssDocConfigMigrationIssueCode,
  reason: string,
  range?: CssDocConfigMigrationRange,
): CssDocConfigMigrationIssue {
  const identity = `${path}\0${code}\0${range?.start ?? ""}\0${reason}`;
  return {
    id: `config-${createHash("sha256").update(identity).digest("hex").slice(0, 16)}`,
    code,
    ...(range ? { range } : {}),
    reason,
  };
}

/** Adds issues for settings that the target config schema cannot represent. */
function validateMigratedConfig(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length > 0) return;
  if (validateConfig(value)) return;
  for (const error of validateConfig.errors ?? []) {
    const location = validationPath(error);
    const range = sourceRange(content, location);
    const setting = location.length > 0 ? location.join(".") : "config";
    issues.push(
      migrationIssue(
        path,
        "unsupported-config-setting",
        `${setting}: ${error.message ?? "is not supported by configVersion 1"}`,
        range,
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
  reportUnmigratedSectionNames(content, path, issues, order);
  if (demoIndex === -1 || examplesIndex === -1) return content;
  const migrated = order.filter((section, index) => section !== "demo" || index === examplesIndex);
  return setValue(content, ["render", "sectionOrder"], migrated);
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

/** Reports section names that still need their matching 1.0 renderer. */
function reportUnmigratedSectionNames(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  order: readonly unknown[],
): void {
  const legacySections = new Set(["usage", "compat", "accessibility", "see"]);
  for (const [index, section] of order.entries()) {
    if (typeof section === "string" && legacySections.has(section)) {
      issues.push(
        migrationIssue(
          path,
          "unsupported-config-setting",
          `render.sectionOrder still uses \`${section}\`; migrate it after the 1.0 section renderer is available.`,
          sourceRange(content, ["render", "sectionOrder", index]),
        ),
      );
    }
  }
}

/** Narrows JSON objects parsed from JSONC without asserting their shape. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Adds the required version and performs deterministic legacy setting conversions. */
function migrateUnversionedConfig(
  source: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  let content = setValue(source, ["configVersion"], 1);
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length === 0 && isRecord(value)) {
    const { render } = value;
    if (isRecord(render)) content = migrateExampleFilters(content, render);
  }
  content = migrateSectionOrder(content, path, issues);
  validateMigratedConfig(content, path, issues);
  return content;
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

/** Adds a parse or root-shape issue without changing the source. */
function reportInvalidConfig(
  path: string,
  errors: readonly ParseError[],
  issues: CssDocConfigMigrationIssue[],
): void {
  const parseIssue = errors[0];
  const reason =
    parseIssue === undefined
      ? "The config root must be a JSON object."
      : `Invalid JSONC: ${printParseErrorCode(parseIssue.error)}.`;
  const range =
    parseIssue === undefined
      ? undefined
      : { start: parseIssue.offset, end: parseIssue.offset + parseIssue.length };
  issues.push(migrationIssue(path, "unsupported-config-setting", reason, range));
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
  const { path } = options;
  const beforeSha256 = sha256(source);
  const issues: CssDocConfigMigrationIssue[] = [];
  const parseErrors: ParseError[] = [];
  const config: unknown = parse(source, parseErrors, { allowTrailingComma: true });
  let content = source;

  if (parseErrors.length > 0 || !isRecord(config)) {
    reportInvalidConfig(path, parseErrors, issues);
  } else if (config.configVersion === undefined) {
    content = migrateUnversionedConfig(content, path, issues);
  } else if (config.configVersion !== 1) {
    reportUnsupportedVersion(source, path, config.configVersion, issues);
  }

  const file: CssDocConfigMigrationFile = {
    path,
    status: issues.length > 0 ? "needs-review" : content === source ? "unchanged" : "migrated",
    beforeSha256,
    afterSha256: sha256(content),
    issues,
  };
  return {
    content,
    report: {
      reportVersion: 1,
      sourceVersion: options.sourceVersion,
      targetVersion: "1.0",
      files: [file],
    },
  };
}
