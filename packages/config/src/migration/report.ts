import { createHash } from "node:crypto";

import type { CssDocConfiguration } from "@cssdoc/core/lite";

/** Legacy source versions accepted by the config and source migrators. */
export type CssDocConfigSourceVersion = "0.18.x" | "0.19.x" | "0.20.x";

/** Checks a migration source version without accepting unsupported historical releases. */
export function isCssDocConfigSourceVersion(value: unknown): value is CssDocConfigSourceVersion {
  return value === "0.18.x" || value === "0.19.x" || value === "0.20.x";
}

/** Rejects unsupported versions even when called from untyped JavaScript. */
export function assertCssDocConfigSourceVersion(
  value: unknown,
): asserts value is CssDocConfigSourceVersion {
  if (!isCssDocConfigSourceVersion(value)) {
    throw new TypeError("Supported migration source versions are 0.18.x, 0.19.x, and 0.20.x.");
  }
}

/** Issue codes allowed in the version 1 migration report format. */
const MIGRATION_REPORT_ISSUE_CODES = {
  "ambiguous-legacy-syntax": true,
  "unsupported-legacy-syntax": true,
  "conflicting-declarations": true,
  "unsupported-config-setting": true,
  "ambiguous-rule-mapping": true,
  "dynamic-host-config": true,
  "manual-integration-update": true,
  "file-changed": true,
  "file-missing": true,
  "file-moved": true,
  "file-read-failed": true,
  "file-write-failed": true,
  "report-missing": true,
  "report-invalid": true,
  "report-version-unsupported": true,
  "report-write-failed": true,
  "journal-invalid": true,
  "journal-write-failed": true,
} as const;

/** Stable issue codes allowed in persisted migration reports. */
export type CssDocConfigMigrationIssueCode = keyof typeof MIGRATION_REPORT_ISSUE_CODES;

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
  /** Descriptions of deterministic rewrites applied to the file. */
  changes?: readonly string[];
  /** Snapshot of inherited structure policy used to reproduce a pending migration. */
  structureIgnoreContext?: {
    inherited: readonly string[];
    dependencies: ReadonlyArray<{ id: string; sha256: string }>;
  };
  /** Original additive structure-ignore operation, used when a later run migrates dependents. */
  legacyStructureIgnore?: { kind: "none" | "reset" } | { kind: "add"; patterns: readonly string[] };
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
  /** Prior outcome for this file, used to preserve and resume migration state. */
  previousFile?: CssDocConfigMigrationFile;
  /** Effective legacy structure-ignore list inherited by this file, when the extends chain is known. */
  inheritedStructureIgnore?: readonly string[];
  /** Reason the inherited list could not be resolved, when available. */
  structureIgnoreContextError?: string;
  /** Hashes authorized for selected dependencies by the migration journal. */
  dependencyStates?: ReadonlyMap<string, readonly string[]>;
}

/** Options for migrating CSS suppression directives. */
export interface CssDocDirectiveMigrationOptions extends CssDocConfigMigrationOptions {
  /** Effective grammar for this source, including custom record definitions. */
  configuration?: CssDocConfiguration;
  /** A failed governing configuration lookup; prevents an issue-free fallback migration. */
  configurationError?: string;
}

/** Host whose static JSON configuration contains cssdoc rule options. */
export interface CssDocHostConfigMigrationOptions extends CssDocConfigMigrationOptions {
  /** Host whose static JSON/JSONC options are migrated; dynamic configs require manual review. */
  host: "eslint" | "stylelint";
}

/** Author-confirmed edits and updated source locations for one report entry. */
export interface CssDocConfigMigrationResolution {
  /** Project-relative path of the reviewed config. */
  path: string;
  /** Current file contents after the author applied the reviewed resolution. */
  content: string;
  /** Issue IDs explicitly resolved by the author. */
  resolvedIssueIds: readonly string[];
  /** New range, or null when no range applies, for every issue that remains unresolved. */
  issueRanges: Readonly<Record<string, CssDocConfigMigrationRange | null>>;
}

/** Matches a lowercase SHA-256 digest. */
const SHA256: RegExp = /^[a-f\d]{64}$/u;
/** Hashes source or proposed content for migration provenance. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Narrows JSON objects parsed from JSONC without asserting their shape. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Rejects unrecognized fields instead of silently dropping persisted migration data. */
export function hasOnlyMigrationRecordKeys(
  record: Record<string, unknown>,
  allowed: readonly string[],
): boolean {
  return Object.keys(record).every((key) => allowed.includes(key));
}

/** Narrows a persisted issue code to the version 1 vocabulary. */
function isMigrationIssueCode(value: string): value is CssDocConfigMigrationIssueCode {
  return Object.hasOwn(MIGRATION_REPORT_ISSUE_CODES, value);
}

/** Narrows a non-empty string field from persisted migration data. */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/** Validates the serialized digest used in migration reports. */
function isMigrationDigest(value: unknown): value is string {
  return typeof value === "string" && SHA256.test(value);
}

/** Narrows a source range from persisted migration data. */
function isMigrationRange(value: unknown): value is CssDocConfigMigrationRange {
  if (!isRecord(value) || !hasOnlyMigrationRecordKeys(value, ["start", "end"])) return false;
  const { start, end } = value;
  return (
    typeof start === "number" &&
    Number.isInteger(start) &&
    start >= 0 &&
    typeof end === "number" &&
    Number.isInteger(end) &&
    end >= start
  );
}

/** Narrows a serialized report path to a project-relative POSIX path. */
export function isMigrationProjectRelativePath(value: unknown): value is string {
  return (
    isNonEmptyString(value) &&
    !value.startsWith("/") &&
    value[1] !== ":" &&
    !value.includes("\\") &&
    !value.split("/").includes("..")
  );
}

/** Narrows a persisted file status to the version 1 vocabulary. */
function isMigrationFileStatus(value: unknown): value is CssDocConfigMigrationFile["status"] {
  return value === "migrated" || value === "unchanged" || value === "needs-review";
}

/** Checks whether hashes and unresolved issues agree with the reported file status. */
function hasConsistentFileStatus(
  status: CssDocConfigMigrationFile["status"],
  beforeSha256: string,
  afterSha256: string,
  issueCount: number,
): boolean {
  const sameHash = beforeSha256 === afterSha256;
  return (
    (status === "migrated" && !sameHash && issueCount === 0) ||
    (status === "unchanged" && sameHash && issueCount === 0) ||
    (status === "needs-review" && issueCount > 0)
  );
}

/** Validates one persisted migration issue without coercing malformed report data. */
function parseMigrationIssue(value: unknown, filePath: string): CssDocConfigMigrationIssue {
  if (!isRecord(value) || !hasOnlyMigrationRecordKeys(value, ["id", "code", "range", "reason"])) {
    throw new TypeError(`Invalid migration issue in ${filePath}.`);
  }
  const { id, code, range, reason } = value;
  if (!isNonEmptyString(id) || typeof code !== "string" || !isMigrationIssueCode(code)) {
    throw new TypeError(`Invalid migration issue fields in ${filePath}.`);
  }
  if (!isNonEmptyString(reason)) {
    throw new TypeError(`Invalid migration issue fields in ${filePath}.`);
  }
  if (range === undefined) return { id, code, reason };
  if (!isMigrationRange(range)) {
    throw new TypeError(`Invalid migration issue range in ${filePath}.`);
  }
  return {
    id,
    code,
    range: { start: range.start, end: range.end },
    reason,
  };
}

/** Validates optional informational migration changes. */
function parseMigrationChanges(changes: unknown): readonly string[] | undefined {
  if (changes === undefined) return undefined;
  if (!Array.isArray(changes) || !changes.every((item) => isNonEmptyString(item))) {
    throw new TypeError("Invalid migration file changes.");
  }
  return changes;
}

/** Validates the dependency snapshot persisted in a migration report. */
function parseStructureIgnoreContext(
  value: unknown,
): CssDocConfigMigrationFile["structureIgnoreContext"] {
  if (value === undefined) return undefined;
  if (
    !isRecord(value) ||
    !hasOnlyMigrationRecordKeys(value, ["inherited", "dependencies"]) ||
    !isStructureIgnoreList(value.inherited) ||
    !Array.isArray(value.dependencies)
  ) {
    throw new TypeError("Invalid structure-ignore migration context.");
  }
  const dependencies = value.dependencies.map((entry: unknown) => {
    if (
      !isRecord(entry) ||
      !hasOnlyMigrationRecordKeys(entry, ["id", "sha256"]) ||
      !isMigrationDigest(entry.id) ||
      !isMigrationDigest(entry.sha256)
    ) {
      throw new TypeError("Invalid structure-ignore migration dependency.");
    }
    return { id: entry.id, sha256: entry.sha256 };
  });
  if (new Set(dependencies.map(({ id }) => id)).size !== dependencies.length) {
    throw new TypeError("Duplicate structure-ignore migration dependency.");
  }
  return { inherited: value.inherited, dependencies };
}

/** Validates the original additive operation saved for later dependent migrations. */
function parseLegacyStructureIgnore(
  value: unknown,
): CssDocConfigMigrationFile["legacyStructureIgnore"] {
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new TypeError("Invalid legacy structure-ignore operation.");
  if (
    value.kind === "add" &&
    hasOnlyMigrationRecordKeys(value, ["kind", "patterns"]) &&
    isStructureIgnoreList(value.patterns)
  ) {
    return { kind: "add", patterns: value.patterns };
  }
  if (
    (value.kind === "none" || value.kind === "reset") &&
    hasOnlyMigrationRecordKeys(value, ["kind"])
  ) {
    return { kind: value.kind };
  }
  throw new TypeError("Invalid legacy structure-ignore operation.");
}

/** Validates a persisted per-file outcome and its status/hash invariants. */
function parseMigrationMetadata(
  changes: unknown,
  context: unknown,
  legacy: unknown,
): Pick<CssDocConfigMigrationFile, "changes" | "structureIgnoreContext" | "legacyStructureIgnore"> {
  const parsedChanges = parseMigrationChanges(changes);
  const parsedContext = parseStructureIgnoreContext(context);
  const parsedLegacy = parseLegacyStructureIgnore(legacy);
  return {
    ...(parsedChanges === undefined ? {} : { changes: parsedChanges }),
    ...(parsedContext === undefined ? {} : { structureIgnoreContext: parsedContext }),
    ...(parsedLegacy === undefined ? {} : { legacyStructureIgnore: parsedLegacy }),
  };
}

/** Validates a persisted per-file outcome and its status/hash invariants. */
function parseMigrationFile(value: unknown): CssDocConfigMigrationFile {
  if (
    !isRecord(value) ||
    !hasOnlyMigrationRecordKeys(value, [
      "path",
      "status",
      "beforeSha256",
      "afterSha256",
      "issues",
      "changes",
      "structureIgnoreContext",
      "legacyStructureIgnore",
    ])
  ) {
    throw new TypeError("Invalid migration file entry.");
  }
  const {
    path,
    status,
    beforeSha256,
    afterSha256,
    issues,
    changes,
    structureIgnoreContext,
    legacyStructureIgnore,
  } = value;
  if (
    !isMigrationProjectRelativePath(path) ||
    !isMigrationFileStatus(status) ||
    !isMigrationDigest(beforeSha256) ||
    !isMigrationDigest(afterSha256) ||
    !Array.isArray(issues)
  ) {
    throw new TypeError("Invalid migration file fields.");
  }

  const parsedIssues = issues.map((issue) => parseMigrationIssue(issue, path));
  const metadata = parseMigrationMetadata(changes, structureIgnoreContext, legacyStructureIgnore);
  if (!hasConsistentFileStatus(status, beforeSha256, afterSha256, parsedIssues.length)) {
    throw new TypeError(`Inconsistent migration status for ${path}.`);
  }

  return {
    path,
    status,
    beforeSha256,
    afterSha256,
    issues: parsedIssues,
    ...metadata,
  };
}

/** Builds a one-file report result without rewriting its recorded migration state. */
export function migrationResult(
  content: string,
  sourceVersion: CssDocConfigSourceVersion,
  file: CssDocConfigMigrationFile,
): CssDocConfigMigrationResult {
  return {
    content,
    report: {
      reportVersion: 1,
      sourceVersion,
      targetVersion: "1.0",
      files: [file],
    },
  };
}

/** Builds the common one-file report after a pure migration transform. */
export function migrationOutcome(
  source: string,
  content: string,
  path: string,
  sourceVersion: CssDocConfigSourceVersion,
  beforeSha256: string,
  issues: CssDocConfigMigrationIssue[],
  changes?: readonly string[],
): CssDocConfigMigrationResult {
  const file: CssDocConfigMigrationFile = {
    path,
    status: issues.length > 0 ? "needs-review" : content === source ? "unchanged" : "migrated",
    beforeSha256,
    afterSha256: sha256(content),
    issues,
    ...(changes?.length ? { changes } : {}),
  };
  return migrationResult(content, sourceVersion, file);
}

/** Validates the version and shape of a persisted migration report root. */
function validateMigrationReportRoot(value: unknown): asserts value is Record<string, unknown> & {
  files: unknown[];
  sourceVersion: CssDocConfigSourceVersion;
} {
  if (
    !isRecord(value) ||
    !hasOnlyMigrationRecordKeys(value, ["reportVersion", "sourceVersion", "targetVersion", "files"])
  ) {
    throw new TypeError("Invalid migration report root.");
  }
  if (value.reportVersion !== 1) throw new TypeError("Unsupported migration report version.");
  if (!isCssDocConfigSourceVersion(value.sourceVersion) || value.targetVersion !== "1.0") {
    throw new TypeError("Invalid migration report source or target version.");
  }
  if (!Array.isArray(value.files)) throw new TypeError("Invalid migration report files.");
}

/** Rejects duplicated file paths and issue IDs in a persisted report. */
function assertUniqueReportEntries(files: readonly CssDocConfigMigrationFile[]): void {
  const filePaths = new Set<string>();
  const issueIds = new Set<string>();
  for (const file of files) {
    if (filePaths.has(file.path)) {
      throw new TypeError(`Duplicate migration file path: ${file.path}.`);
    }
    filePaths.add(file.path);
    for (const issue of file.issues) {
      if (issueIds.has(issue.id)) throw new TypeError(`Duplicate migration issue ID: ${issue.id}.`);
      issueIds.add(issue.id);
    }
  }
}

/**
 * Parses and validates a saved version 1 migration report.
 *
 * @param source - JSON-serialized report contents.
 * @returns A validated report with no untrusted fields retained.
 * @throws SyntaxError If the report isn't valid JSON.
 * @throws TypeError If the report shape or its status/hash invariants are invalid.
 */
export function parseCssDocConfigMigrationReport(source: string): CssDocConfigMigrationReport {
  const value: unknown = JSON.parse(source);
  validateMigrationReportRoot(value);
  const files = value.files.map(parseMigrationFile);
  assertUniqueReportEntries(files);
  return {
    reportVersion: 1,
    sourceVersion: value.sourceVersion,
    targetVersion: "1.0",
    files,
  };
}

/**
 * Records an author's resolution without discarding other unresolved migration issues.
 *
 * @param report - Previously validated or generated migration report.
 * @param resolution - Reviewed file contents, resolved IDs, and updated issue ranges.
 * @returns A new report with the file fingerprints updated to the reviewed contents.
 * @throws TypeError If the file, issue IDs, or supplied ranges don't match the report.
 */
export function recordCssDocConfigMigrationResolution(
  report: CssDocConfigMigrationReport,
  resolution: CssDocConfigMigrationResolution,
): CssDocConfigMigrationReport {
  const serialized = JSON.stringify(report);
  if (serialized === undefined) throw new TypeError("Invalid migration report.");
  const validatedReport = parseCssDocConfigMigrationReport(serialized);
  if (!isMigrationProjectRelativePath(resolution.path)) {
    throw new TypeError("Invalid project-relative path.");
  }
  const file = validatedReport.files.find(({ path }) => path === resolution.path);
  if (file === undefined) throw new TypeError(`Migration report has no file ${resolution.path}.`);

  const resolvedIds = new Set(resolution.resolvedIssueIds);
  if (resolvedIds.size !== resolution.resolvedIssueIds.length) {
    throw new TypeError("Resolved migration issue IDs must be unique.");
  }
  const issueIds = new Set(file.issues.map(({ id }) => id));
  if ([...resolvedIds].some((id) => !issueIds.has(id))) {
    throw new TypeError("Cannot resolve an issue that isn't present in the file report.");
  }

  const remainingIssues = file.issues.filter((issue) => !resolvedIds.has(issue.id));
  const rangeIds = Object.keys(resolution.issueRanges);
  if (
    rangeIds.length !== remainingIssues.length ||
    rangeIds.some((id) => !remainingIssues.some((issue) => issue.id === id))
  ) {
    throw new TypeError("Provide an updated range or null for every unresolved issue.");
  }
  const issues = remainingIssues.map((issue) => {
    const range = resolution.issueRanges[issue.id];
    if (range === undefined) {
      throw new TypeError(`Missing updated range for unresolved issue ${issue.id}.`);
    }
    if (range === null) {
      const { range: _previousRange, ...withoutRange } = issue;
      return withoutRange;
    }
    if (!isMigrationRange(range) || range.end > resolution.content.length) {
      throw new TypeError(`Invalid updated range for unresolved issue ${issue.id}.`);
    }
    return { ...issue, range: { start: range.start, end: range.end } };
  });
  const contentHash = sha256(resolution.content);
  const updatedFile: CssDocConfigMigrationFile = {
    ...reviewedMigrationFile(file, contentHash),
    status: issues.length === 0 ? "unchanged" : "needs-review",
    beforeSha256: contentHash,
    afterSha256: contentHash,
    issues,
  };
  return {
    ...validatedReport,
    files: validatedReport.files.map((entry) =>
      entry.path === resolution.path ? updatedFile : entry,
    ),
  };
}

/** Drops stale inherited-policy provenance when an author changes the migrated content. */
function reviewedMigrationFile(file: CssDocConfigMigrationFile, contentHash: string) {
  if (contentHash === file.afterSha256) return file;
  const { legacyStructureIgnore: _legacy, structureIgnoreContext: _context, ...reviewed } = file;
  return reviewed;
}

/** Tests a JSON value as a legacy list of structure patterns. */
export function isStructureIgnoreList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string");
}

/** Builds a stable issue record for a particular file and source range. */
export function migrationIssue(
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

/** Creates the historic stable ID for a runner-level file failure. */
export function runnerMigrationIssue(
  path: string,
  code: CssDocConfigMigrationIssueCode,
  reason: string,
): CssDocConfigMigrationIssue {
  const identity = `${path}\0${code}\0${reason}`;
  return {
    id: `config-${createHash("sha256").update(identity).digest("hex").slice(0, 16)}`,
    code,
    reason,
  };
}

/** Reuses a prior outcome when the source matches a recorded migration fingerprint. */
export function priorMigrationResult(
  source: string,
  options: CssDocConfigMigrationOptions,
): CssDocConfigMigrationResult | undefined {
  const { path, sourceVersion, previousFile } = options;
  if (previousFile === undefined) return undefined;
  const beforeSha256 = sha256(source);
  const previous = parseMigrationFile(previousFile);
  if (previous.path !== path) {
    throw new TypeError(`Previous migration report path doesn't match ${path}.`);
  }
  if (previous.afterSha256 === beforeSha256) {
    return migrationResult(source, sourceVersion, previous);
  }
  if (previous.beforeSha256 !== beforeSha256) {
    const issue = migrationIssue(
      path,
      "file-changed",
      "The file matches neither the recorded before nor after hash; review it before migrating again.",
    );
    return migrationResult(source, sourceVersion, {
      path,
      status: "needs-review",
      beforeSha256,
      afterSha256: beforeSha256,
      issues: [...previous.issues, issue],
    });
  }
  return undefined;
}
