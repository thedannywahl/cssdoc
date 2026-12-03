import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";

import { type } from "arktype";
import { parse as parseJsonc, type ParseError } from "jsonc-parser";

import { migrateCssDocDirectivesText } from "./migration.ts";
import { migrateConfigText } from "./migration/config.ts";
import { migrateCssDocHostConfigText } from "./migration/host.ts";
import {
  assertCssDocConfigSourceVersion,
  hasOnlyMigrationRecordKeys,
  isCssDocConfigSourceVersion,
  isStructureIgnoreList,
  isMigrationProjectRelativePath,
  parseCssDocConfigMigrationReport,
  recordCssDocConfigMigrationResolution,
  type CssDocConfigMigrationFile,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationIssueCode,
  type CssDocConfigMigrationReport,
  type CssDocConfigSourceVersion,
} from "./migration/report.ts";
import { readUtf8File as readMigrationInput } from "./read-utf8.ts";

/** Input for recording an author's reviewed issue IDs and remaining ranges. */
const ResolutionInput = type({
  path: "string",
  resolvedIssueIds: "string[]",
  issueRanges: {
    "[string]": type({ start: "number.integer >= 0", end: "number.integer >= 0" }).or("null"),
  },
  "+": "reject",
});

/** Default path for the finalized migration report. */
const DEFAULT_REPORT_PATH = ".cssdoc-migration-report.json";
/** Default path for the pending migration journal. */
const DEFAULT_JOURNAL_PATH = ".cssdoc-migration-journal.json";
/** Default path for the source-directive migration report. */
const DEFAULT_SOURCE_REPORT_PATH = ".cssdoc-source-migration-report.json";
/** Default path for the pending source-directive migration journal. */
const DEFAULT_SOURCE_JOURNAL_PATH = ".cssdoc-source-migration-journal.json";
/** Hash used to represent missing file content. */
const EMPTY_SHA256 = createHash("sha256").update("").digest("hex");
/** Pure text transformation used for one migration run. */
type MigrationTextTransform = typeof migrateConfigText;
/** Previously migrated layers keyed by a hash of their resolved path. */
type LegacyOperationMap = Map<
  string,
  {
    afterSha256: string;
    operation: NonNullable<CssDocConfigMigrationFile["legacyStructureIgnore"]>;
  }
>;

/** Options for migrating config files beneath one project root. */
export interface MigrateConfigFilesOptions {
  /** Project directory containing the files and migration state. */
  root: string;
  /** Project-relative config paths. Omit only when resuming an existing run. */
  files?: readonly string[];
  /** Explicitly identifies the config source version. */
  sourceVersion: CssDocConfigSourceVersion;
  /** Project-relative path for the finalized report. */
  reportPath?: string;
  /** Project-relative path for the pending journal. */
  journalPath?: string;
  /** Required to consume an existing report or recover a pending journal. */
  resume?: boolean;
}

/** Options for migrating CSS files containing cssdoc suppression directives. */
export type MigrateCssDocDirectiveFilesOptions = MigrateConfigFilesOptions;

/** Options for migrating static or dynamic ESLint and Stylelint host configs. */
export interface MigrateCssDocHostConfigFilesOptions extends MigrateConfigFilesOptions {
  host: "eslint" | "stylelint";
}

/** Result of applying or recovering a config migration run. */
export interface MigrateConfigFilesResult {
  /** Finalized report, including unselected prior report entries. */
  report: CssDocConfigMigrationReport;
  /** Paths whose file content changed during this invocation. */
  changedFiles: readonly string[];
}

/** Options for recording a reviewed migration file in its saved report. */
export interface RecordMigrationResolutionOptions {
  /** Project directory containing the migration state. */
  root: string;
  /** Project-relative JSON file with path, resolvedIssueIds, and remaining issueRanges. */
  resolutionPath: string;
  /** Project-relative saved migration report. */
  reportPath: string;
  /** Project-relative pending journal; resolution requires no journal. */
  journalPath: string;
}

/** Journal state for one planned migration input. */
interface JournalFile {
  file: CssDocConfigMigrationFile;
  state: "pending" | "written" | "needs-review";
}

/** Versioned pending migration state persisted before config writes. */
interface MigrationJournal {
  journalVersion: 1;
  sourceVersion: CssDocConfigSourceVersion;
  targetVersion: "1.0";
  files: JournalFile[];
}

/** Absolute and normalized project-relative forms of a validated path. */
interface ProjectPath {
  absolute: string;
  relative: string;
}

/** A migration state failure that cannot safely be written into its own report. */
export class MigrationStateError extends Error {
  readonly code:
    | "report-missing"
    | "report-invalid"
    | "report-version-unsupported"
    | "report-write-failed"
    | "journal-invalid"
    | "journal-write-failed";

  readonly path: string;

  constructor(code: MigrationStateError["code"], path: string, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = "MigrationStateError";
    this.code = code;
    this.path = path;
  }
}

/** Signals that an author edit was detected before the atomic rename. */
class MigrationFileChangedError extends Error {
  constructor(path: string) {
    super(`Config file changed while preparing migration: ${path}.`);
    this.name = "MigrationFileChangedError";
  }
}

/** Computes the SHA-256 digest used for migration provenance. */
function hash(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Creates a stable report issue for a runner-level file failure. */
function createIssue(
  path: string,
  code: CssDocConfigMigrationIssueCode,
  reason: string,
): CssDocConfigMigrationIssue {
  const identity = `${path}\0${code}\0${reason}`;
  return {
    id: `config-${hash(identity).slice(0, 16)}`,
    code,
    reason,
  };
}

/** Checks that a resolved path is a descendant of the migration root. */
function isWithinRoot(root: string, candidate: string): boolean {
  const rel = relative(root, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

/** Resolves a project-relative POSIX path and rejects symlinks or traversal. */
function resolveProjectPath(root: string, value: string): ProjectPath {
  if (!isMigrationProjectRelativePath(value)) {
    throw new TypeError(`Expected a project-relative POSIX path, got ${JSON.stringify(value)}.`);
  }
  const absolute = resolve(root, ...value.split("/"));
  if (!isWithinRoot(root, absolute)) {
    throw new TypeError(`Path escapes the project root: ${value}.`);
  }
  const normalized = relative(root, absolute).split(sep).join("/");
  validatePathComponents(root, normalized, value);
  return { absolute, relative: normalized };
}

/** Rejects missing parent directories, symlink components, and non-directory parents. */
function validatePathComponents(root: string, normalized: string, value: string): void {
  let current = root;
  const segments = normalized.split("/");
  for (let index = 0; index < segments.length; index++) {
    current = resolve(current, segments[index]);
    validatePathComponent(current, index < segments.length - 1, value);
  }
}

/** Rejects an unsafe existing path component or a missing parent directory. */
function validatePathComponent(path: string, isParent: boolean, value: string): void {
  if (!existsSync(path)) {
    if (isParent) throw new Error(`Parent directory does not exist for ${value}.`);
    return;
  }
  const stat = lstatSync(path);
  if (stat.isSymbolicLink()) throw new TypeError(`Symbolic links are not allowed in ${value}.`);
  if (isParent && !stat.isDirectory()) {
    throw new TypeError(`A parent path component is not a directory in ${value}.`);
  }
}

/** Parses the saved migration report when the path already exists. */
function readReport(path: ProjectPath): CssDocConfigMigrationReport | undefined {
  if (!existsSync(path.absolute)) return undefined;
  return readReportBytes(path).report;
}

/** Reads the exact report bytes that were parsed, for optimistic write checks. */
function readReportBytes(path: ProjectPath): {
  bytes: Buffer;
  report: CssDocConfigMigrationReport;
} {
  try {
    const bytes = readFileSync(path.absolute);
    const source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    const value: unknown = JSON.parse(source);
    if (isRecord(value) && typeof value.reportVersion === "number" && value.reportVersion !== 1) {
      throw new MigrationStateError(
        "report-version-unsupported",
        path.relative,
        `Unsupported migration report version: ${value.reportVersion}.`,
      );
    }
    return { bytes, report: parseCssDocConfigMigrationReport(source) };
  } catch (error) {
    if (error instanceof MigrationStateError) throw error;
    throw new MigrationStateError(
      "report-invalid",
      path.relative,
      `Cannot read migration report ${path.relative}: ${String(error)}`,
      error,
    );
  }
}

/** Narrows JSON values to plain records without accepting arrays. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Narrows the journal's progress state. */
function isJournalState(value: unknown): value is JournalFile["state"] {
  return value === "pending" || value === "written" || value === "needs-review";
}

/** Validates and converts the file entries in a persisted journal. */
function parseJournalFiles(
  entries: unknown[],
  sourceVersion: CssDocConfigSourceVersion,
): JournalFile[] {
  const reportFiles = parseCssDocConfigMigrationReport(
    JSON.stringify({
      reportVersion: 1,
      sourceVersion,
      targetVersion: "1.0",
      files: entries.map((entry) => (isRecord(entry) ? entry.file : entry)),
    }),
  ).files;
  const files = entries.map((entry, index): JournalFile => {
    const file = reportFiles[index];
    if (
      !isRecord(entry) ||
      !hasOnlyMigrationRecordKeys(entry, ["file", "state"]) ||
      !isJournalState(entry.state) ||
      file === undefined
    ) {
      throw new TypeError("Invalid migration journal file entry.");
    }
    return { file, state: entry.state };
  });
  if (new Set(files.map(({ file }) => file.path)).size !== files.length) {
    throw new TypeError("Duplicate migration file path in journal.");
  }
  return files;
}

/** Validates a journal document before any pending file is changed. */
function parseJournal(source: string): MigrationJournal {
  const value: unknown = JSON.parse(source);
  if (
    !isRecord(value) ||
    !hasOnlyMigrationRecordKeys(value, [
      "journalVersion",
      "sourceVersion",
      "targetVersion",
      "files",
    ]) ||
    value.journalVersion !== 1 ||
    !isCssDocConfigSourceVersion(value.sourceVersion) ||
    value.targetVersion !== "1.0" ||
    !Array.isArray(value.files)
  ) {
    throw new TypeError("Invalid migration journal.");
  }
  return {
    journalVersion: 1,
    sourceVersion: value.sourceVersion,
    targetVersion: "1.0",
    files: parseJournalFiles(value.files, value.sourceVersion),
  };
}

/** Reads and validates a journal without changing its contents. */
function readJournal(path: ProjectPath): MigrationJournal {
  try {
    return parseJournal(readMigrationInput(path.absolute));
  } catch (error) {
    throw new MigrationStateError(
      "journal-invalid",
      path.relative,
      `Cannot read migration journal ${path.relative}: ${String(error)}`,
      error,
    );
  }
}

/** Serializes the pending journal with stable formatting. */
function serializeJournal(journal: MigrationJournal): string {
  return `${JSON.stringify(journal, null, 2)}\n`;
}

/** Atomically replaces a file, optionally requiring its current hash to match. */
function atomicWrite(path: string, content: string, expectedCurrentHash?: string): void {
  const mode = existsSync(path) ? lstatSync(path).mode & 0o777 : 0o600;
  const temporary = resolve(dirname(path), `.${basename(path)}.${randomUUID()}.tmp`);
  let descriptor: number | undefined;
  try {
    descriptor = openSync(temporary, "wx", mode);
    writeFileSync(descriptor, content, "utf8");
    fsyncSync(descriptor);
    closeSync(descriptor);
    descriptor = undefined;
    assertExpectedCurrentHash(path, expectedCurrentHash);
    renameSync(temporary, path);
    syncParentDirectory(path);
  } catch (error) {
    cleanupFailedAtomicWrite(temporary, descriptor, error);
  }
}

/** Ensures the target has not changed since its migration was prepared. */
function assertExpectedCurrentHash(path: string, expectedCurrentHash: string | undefined): void {
  if (
    expectedCurrentHash !== undefined &&
    (!existsSync(path) || hash(readFileSync(path)) !== expectedCurrentHash)
  ) {
    throw new MigrationFileChangedError(path);
  }
}

/** Makes the directory entry durable after replacing its file. */
function syncParentDirectory(path: string): void {
  const descriptor = openSync(dirname(path), "r");
  try {
    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

/** Removes a failed temporary write while retaining both the primary and cleanup errors. */
function cleanupFailedAtomicWrite(
  temporary: string,
  descriptor: number | undefined,
  error: unknown,
): never {
  const cleanupErrors: unknown[] = [];
  if (descriptor !== undefined) {
    try {
      closeSync(descriptor);
    } catch (closeError) {
      cleanupErrors.push(closeError);
    }
  }
  if (existsSync(temporary)) {
    try {
      unlinkSync(temporary);
    } catch (unlinkError) {
      cleanupErrors.push(unlinkError);
    }
  }
  if (cleanupErrors.length > 0) {
    throw new AggregateError([error, ...cleanupErrors], "Atomic migration write failed.", {
      cause: error,
    });
  }
  throw error;
}

/** Writes the latest journal state durably. */
function persistJournal(path: ProjectPath, journal: MigrationJournal): void {
  try {
    atomicWrite(path.absolute, serializeJournal(journal));
  } catch (error) {
    throw new MigrationStateError(
      "journal-write-failed",
      path.relative,
      `Cannot write migration journal ${path.relative}: ${String(error)}`,
      error,
    );
  }
}

/** Writes a report atomically and preserves any pending journal if it fails. */
function persistReport(
  path: ProjectPath,
  report: CssDocConfigMigrationReport,
  expectedCurrentHash?: string,
): void {
  try {
    atomicWrite(path.absolute, `${JSON.stringify(report, null, 2)}\n`, expectedCurrentHash);
  } catch (error) {
    throw new MigrationStateError(
      "report-write-failed",
      path.relative,
      `Cannot write migration report ${path.relative}: ${String(error)}`,
      error,
    );
  }
}

/** Merges newly processed files into an existing report without dropping prior outcomes. */
function mergeFiles(
  previous: CssDocConfigMigrationReport | undefined,
  migrated: readonly CssDocConfigMigrationFile[],
  sourceVersion: CssDocConfigSourceVersion,
): CssDocConfigMigrationReport {
  const files = new Map((previous?.files ?? []).map((file) => [file.path, file]));
  for (const file of migrated) files.set(file.path, file);
  return {
    reportVersion: 1,
    sourceVersion,
    targetVersion: "1.0",
    files: [...files.values()],
  };
}

/** Marks a file for review while retaining any existing unresolved issues. */
function issueOutcome(
  file: CssDocConfigMigrationFile,
  issue: CssDocConfigMigrationIssue,
): CssDocConfigMigrationFile {
  return {
    ...file,
    status: "needs-review",
    issues: file.issues.some((existing) => existing.id === issue.id)
      ? file.issues
      : [...file.issues, issue],
  };
}

/** Builds a report outcome for a file that cannot be found. */
function missingFileOutcome(
  path: string,
  previous?: CssDocConfigMigrationFile,
): CssDocConfigMigrationFile {
  const issue = createIssue(
    path,
    "file-missing",
    "The migration input is missing; restore or locate it before resuming.",
  );
  const issues = previous?.issues ?? [];
  return {
    path,
    status: "needs-review",
    beforeSha256: EMPTY_SHA256,
    afterSha256: EMPTY_SHA256,
    issues: issues.some(({ id }) => id === issue.id) ? issues : [...issues, issue],
  };
}

/** Pairs a file outcome with its journal progress state. */
function migrationOutcome(
  file: CssDocConfigMigrationFile,
  state: JournalFile["state"],
): JournalFile {
  return { file, state };
}

/** Reads the current file or returns a persisted read/missing outcome. */
function readJournalInput(
  root: string,
  file: CssDocConfigMigrationFile,
): { resolved: ProjectPath; source: string } | JournalFile {
  let resolved: ProjectPath;
  try {
    resolved = resolveProjectPath(root, file.path);
  } catch (error) {
    const issue = createIssue(
      file.path,
      "file-read-failed",
      `Cannot access migration input: ${String(error)}.`,
    );
    return migrationOutcome(issueOutcome(file, issue), "needs-review");
  }
  if (!existsSync(resolved.absolute)) {
    return migrationOutcome(missingFileOutcome(file.path, file), "needs-review");
  }
  try {
    return { resolved, source: readMigrationInput(resolved.absolute) };
  } catch (error) {
    const issue = createIssue(
      file.path,
      "file-read-failed",
      `Cannot read migration input: ${String(error)}.`,
    );
    return migrationOutcome(issueOutcome(file, issue), "needs-review");
  }
}

/** Reports a changed file without replacing its current contents. */
function reportChangedFile(
  source: string,
  file: CssDocConfigMigrationFile,
  sourceVersion: CssDocConfigSourceVersion,
  migrateText: MigrationTextTransform,
): JournalFile {
  const changed = migrateText(source, {
    sourceVersion,
    path: file.path,
    previousFile: file,
  }).report.files[0];
  if (changed === undefined) {
    throw new Error(`Migration did not produce a report for ${file.path}.`);
  }
  return migrationOutcome(changed, "needs-review");
}

/** Writes deterministic migrated content only when the journal's source hash still matches. */
function applyMigration(
  resolved: ProjectPath,
  source: string,
  file: CssDocConfigMigrationFile,
  changedFiles: string[],
  sourceVersion: CssDocConfigSourceVersion,
  migrateText: MigrationTextTransform,
  dependencyStates: ReadonlyMap<string, readonly string[]>,
): JournalFile {
  const result = migrateText(source, {
    sourceVersion,
    path: file.path,
    previousFile: file,
    dependencyStates,
  });
  const migrated = result.report.files[0];
  if (migrated === undefined) {
    throw new Error(`Migration did not produce a report for ${file.path}.`);
  }
  if (hash(result.content) !== file.afterSha256) {
    const issue = createIssue(
      file.path,
      "file-changed",
      "Recomputed migration output doesn't match the pending journal; review the migration before writing.",
    );
    return migrationOutcome(issueOutcome(migrated, issue), "needs-review");
  }
  if (result.content === source) return migrationOutcome(migrated, "written");

  try {
    atomicWrite(resolved.absolute, result.content, file.beforeSha256);
  } catch (error) {
    const changed = error instanceof MigrationFileChangedError;
    const issue = createIssue(
      file.path,
      changed ? "file-changed" : "file-write-failed",
      changed ? error.message : `Cannot write migration input: ${String(error)}.`,
    );
    return migrationOutcome(issueOutcome(migrated, issue), "needs-review");
  }
  const writtenHash = hash(readFileSync(resolved.absolute));
  if (writtenHash !== file.afterSha256) {
    const issue = createIssue(
      file.path,
      "file-changed",
      "The migration input changed while the migration was being written; review it before resuming.",
    );
    return migrationOutcome(issueOutcome(migrated, issue), "needs-review");
  }
  changedFiles.push(file.path);
  return migrationOutcome(migrated, "written");
}

/** Reconciles one journal entry against its before and after fingerprints. */
function writeMigrationFile(
  root: string,
  journalFile: JournalFile,
  changedFiles: string[],
  sourceVersion: CssDocConfigSourceVersion,
  migrateText: MigrationTextTransform,
  dependencyStates: ReadonlyMap<string, readonly string[]>,
): JournalFile {
  const { file } = journalFile;
  const input = readJournalInput(root, file);
  if ("file" in input) return input;
  const currentHash = hash(input.source);
  if (currentHash === file.afterSha256) return migrationOutcome(file, "written");
  if (currentHash !== file.beforeSha256) {
    return reportChangedFile(input.source, file, sourceVersion, migrateText);
  }
  return applyMigration(
    input.resolved,
    input.source,
    file,
    changedFiles,
    sourceVersion,
    migrateText,
    dependencyStates,
  );
}

/** Finalizes the report only after every journal file has been reconciled. */
function runJournal(
  root: string,
  journalPath: ProjectPath,
  reportPath: ProjectPath,
  previousReport: CssDocConfigMigrationReport | undefined,
  journal: MigrationJournal,
  changedFiles: string[],
  migrateText: MigrationTextTransform,
): CssDocConfigMigrationReport {
  const dependencyStates = new Map(
    journal.files.map(({ file }) => [
      hash(resolve(root, file.path)),
      [file.beforeSha256, file.afterSha256],
    ]),
  );
  for (const [index, pending] of journal.files.entries()) {
    const outcome = writeMigrationFile(
      root,
      pending,
      changedFiles,
      journal.sourceVersion,
      migrateText,
      dependencyStates,
    );
    journal.files[index] = outcome;
    persistJournal(journalPath, journal);
  }
  const report = mergeFiles(
    previousReport,
    journal.files.map(({ file }) => file),
    journal.sourceVersion,
  );
  persistReport(reportPath, report);
  unlinkSync(journalPath.absolute);
  return report;
}

/** Validated run metadata loaded before planning or recovering files. */
interface MigrationRunState {
  reportPath: ProjectPath;
  journalPath: ProjectPath;
  previousReport: CssDocConfigMigrationReport | undefined;
  hasJournal: boolean;
}

/** Resolves report and journal paths and validates the saved run's resume preconditions. */
function loadRunState(options: MigrateConfigFilesOptions, root: string): MigrationRunState {
  const reportPath = resolveProjectPath(root, options.reportPath ?? DEFAULT_REPORT_PATH);
  const journalPath = resolveProjectPath(root, options.journalPath ?? DEFAULT_JOURNAL_PATH);
  if (reportPath.absolute === journalPath.absolute) {
    throw new TypeError("Migration report and journal paths must be different.");
  }
  const previousReport = readReport(reportPath);
  const hasJournal = existsSync(journalPath.absolute);
  if ((previousReport !== undefined || hasJournal) && options.resume !== true) {
    throw new Error("Migration state already exists; pass resume: true to continue safely.");
  }
  if (options.resume === true && previousReport === undefined && !hasJournal) {
    throw new MigrationStateError(
      "report-missing",
      reportPath.relative,
      "Migration report or journal is missing; no saved run can be resumed.",
    );
  }
  if (previousReport !== undefined && previousReport.sourceVersion !== options.sourceVersion) {
    throw new TypeError("Migration source version doesn't match the saved report.");
  }
  return { reportPath, journalPath, previousReport, hasJournal };
}

/** Selects current paths or defaults to every file in the saved report on resume. */
function selectMigrationPaths(
  options: MigrateConfigFilesOptions,
  previousReport: CssDocConfigMigrationReport | undefined,
): string[] {
  const paths =
    options.files ??
    (options.resume === true ? previousReport?.files.map((file) => file.path) : undefined);
  if (paths === undefined || paths.length === 0) {
    throw new TypeError("Provide at least one config path to migrate.");
  }
  return [...paths];
}

/** Checks that selected paths are unique and don't collide with migration state files. */
function validateSelectedPaths(
  root: string,
  paths: readonly string[],
  reportPath: ProjectPath,
  journalPath: ProjectPath,
): string[] {
  const canonicalPaths = paths.map((path) => resolveProjectPath(root, path).relative);
  if (new Set(canonicalPaths).size !== canonicalPaths.length) {
    throw new TypeError("Config migration paths must be unique.");
  }
  if (
    canonicalPaths.some((path) => path === reportPath.relative || path === journalPath.relative)
  ) {
    throw new TypeError("A migration state file cannot also be a config input.");
  }
  return canonicalPaths;
}

/** Plans per-file conversions without modifying project files. */
function planMigrationFiles(
  root: string,
  paths: readonly string[],
  sourceVersion: CssDocConfigSourceVersion,
  previousReport: CssDocConfigMigrationReport | undefined,
  migrateText: MigrationTextTransform,
): JournalFile[] {
  const previousFiles = new Map((previousReport?.files ?? []).map((file) => [file.path, file]));
  return paths.map((path): JournalFile => {
    const resolved = resolveProjectPath(root, path);
    const previous = previousFiles.get(resolved.relative);
    if (!existsSync(resolved.absolute)) {
      return migrationOutcome(missingFileOutcome(resolved.relative, previous), "needs-review");
    }

    let source: string;
    try {
      source = readMigrationInput(resolved.absolute);
    } catch (error) {
      const base: CssDocConfigMigrationFile = previous ?? {
        path: resolved.relative,
        status: "needs-review",
        beforeSha256: EMPTY_SHA256,
        afterSha256: EMPTY_SHA256,
        issues: [],
      };
      return migrationOutcome(
        issueOutcome(
          base,
          createIssue(
            resolved.relative,
            "file-read-failed",
            `Cannot read migration input: ${String(error)}.`,
          ),
        ),
        "needs-review",
      );
    }

    const result = migrateText(source, {
      sourceVersion,
      path: resolved.relative,
      ...(previous ? { previousFile: previous } : {}),
    });
    const file = result.report.files[0];
    if (file === undefined) {
      throw new Error(`Migration did not produce a report for ${resolved.relative}.`);
    }
    return migrationOutcome(file, "pending");
  });
}

/**
 * Migrates project-relative files with an atomic journal and report.
 *
 * A first run requires explicit files and source version. Existing reports or journals are only
 * consumed with `resume: true`; a pending journal is reconciled by comparing each file's hashes.
 */
function resumeMigration(
  root: string,
  state: MigrationRunState,
  options: MigrateConfigFilesOptions,
  changedFiles: string[],
  migrateText: MigrationTextTransform,
): MigrateConfigFilesResult {
  const journal = readJournal(state.journalPath);
  if (journal.sourceVersion !== options.sourceVersion) {
    throw new TypeError("Migration source version doesn't match the pending journal.");
  }
  const selected = options.files
    ? validateSelectedPaths(root, options.files, state.reportPath, state.journalPath)
    : [];
  const journalPaths = new Set(journal.files.map(({ file }) => file.path));
  const additional = selected.filter((path) => !journalPaths.has(path));
  const report = runJournal(
    root,
    state.journalPath,
    state.reportPath,
    state.previousReport,
    journal,
    changedFiles,
    migrateText,
  );
  if (additional.length > 0) {
    return planAndRunMigration(
      root,
      { ...state, previousReport: report, hasJournal: false },
      { ...options, files: additional },
      changedFiles,
      migrateText,
    );
  }
  return { report, changedFiles };
}

/** Plans files, persists the journal, and applies the planned migration. */
function planAndRunMigration(
  root: string,
  state: MigrationRunState,
  options: MigrateConfigFilesOptions,
  changedFiles: string[],
  migrateText: MigrationTextTransform,
): MigrateConfigFilesResult {
  const selectedPaths = selectMigrationPaths(options, state.previousReport);
  const canonicalPaths = validateSelectedPaths(
    root,
    selectedPaths,
    state.reportPath,
    state.journalPath,
  );
  const planned = planMigrationFiles(
    root,
    canonicalPaths,
    options.sourceVersion,
    state.previousReport,
    migrateText,
  );
  const journal: MigrationJournal = {
    journalVersion: 1,
    sourceVersion: options.sourceVersion,
    targetVersion: "1.0",
    files: planned,
  };
  persistJournal(state.journalPath, journal);
  const report = runJournal(
    root,
    state.journalPath,
    state.reportPath,
    state.previousReport,
    journal,
    changedFiles,
    migrateText,
  );
  return { report, changedFiles };
}

/** Shared atomic runner for config and CSS-directive text migrations. */
function migrateFiles(
  options: MigrateConfigFilesOptions,
  migrateText: MigrationTextTransform,
  defaultReportPath: string,
  defaultJournalPath: string,
  initialize?: (state: MigrationRunState) => void,
): MigrateConfigFilesResult {
  assertCssDocConfigSourceVersion(options.sourceVersion);
  const root = realpathSync(options.root);
  if (!lstatSync(root).isDirectory()) throw new TypeError("Migration root must be a directory.");
  const state = loadRunState(
    {
      ...options,
      reportPath: options.reportPath ?? defaultReportPath,
      journalPath: options.journalPath ?? defaultJournalPath,
    },
    root,
  );
  initialize?.(state);
  const changedFiles: string[] = [];
  return state.hasJournal
    ? resumeMigration(root, state, options, changedFiles, migrateText)
    : planAndRunMigration(root, state, options, changedFiles, migrateText);
}

/** Reads the effective legacy additive patterns from an extends graph. */
function inheritedStructureIgnore(
  root: string,
  path: string,
  source: string,
  legacyOperations: Readonly<LegacyOperationMap>,
  requireLegacyProvenance: boolean,
): NonNullable<CssDocConfigMigrationFile["structureIgnoreContext"]> {
  const seen = new Set<string>();
  const active = new Set<string>();
  const patterns = new Set<string>();
  const dependencies: Array<{ id: string; sha256: string }> = [];
  const read = (file: string, text: string, includeOwn: boolean): void => {
    if (active.has(file)) throw new Error(`Circular config extends at ${file}.`);
    if (seen.has(file)) return;
    active.add(file);
    const value = parseInheritedConfig(text, file);
    const requireFrom = createRequire(file);
    for (const ref of inheritedConfigRefs(value, file)) {
      const parent = ref.startsWith(".") ? resolve(dirname(file), ref) : requireFrom.resolve(ref);
      read(parent, readMigrationInput(parent), true);
    }
    if (includeOwn) {
      const id = hash(file);
      const digest = hash(text);
      dependencies.push({ id, sha256: digest });
      const previous = legacyOperations.get(id);
      const operation = previous?.afterSha256 === digest ? previous.operation : undefined;
      applyInheritedStructureIgnore(value, patterns, file, operation, requireLegacyProvenance);
    }
    active.delete(file);
    seen.add(file);
  };
  read(resolve(root, path), source, false);
  return { inherited: [...patterns], dependencies };
}

/** Parses one inherited config without accepting malformed input. */
function parseInheritedConfig(text: string, file: string): object {
  const errors: ParseError[] = [];
  const value: unknown = parseJsonc(text, errors, { allowTrailingComma: true });
  if (errors.length > 0 || typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Cannot parse config ${file}.`);
  }
  return value;
}

/** Reads the ordered config references from one layer. */
function inheritedConfigRefs(config: object, file: string): string[] {
  const refs: unknown = Reflect.get(config, "extends");
  if (refs === undefined) return [];
  if (!Array.isArray(refs) || !refs.every((ref: unknown) => typeof ref === "string")) {
    throw new Error(`Invalid extends in ${file}.`);
  }
  return refs;
}

/** Reads a structure-ignore value from an object-valued rule-options block. */
function inheritedRuleOption(options: unknown, file: string): unknown {
  if (options === undefined || options === null) return undefined;
  if (typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError(`Invalid ruleOptions in ${file}.`);
  }
  return Reflect.get(options, "structureIgnore");
}

/** Validates the legacy list without coercing or dropping authored values. */
function inheritedPatternList(value: unknown, file: string): string[] {
  if (!isStructureIgnoreList(value)) {
    throw new Error(`Invalid structureIgnore in ${file}.`);
  }
  return value;
}

/** Applies one inherited layer's legacy or already-migrated list semantics. */
function applyInheritedStructureIgnore(
  config: object,
  patterns: Set<string>,
  file: string,
  operation?: CssDocConfigMigrationFile["legacyStructureIgnore"],
  requireLegacyProvenance = false,
): void {
  if (operation) {
    applyLegacyStructureOperation(patterns, operation);
    return;
  }
  const { legacy, migrated } = inheritedStructureSettings(config, file, requireLegacyProvenance);
  if (migrated !== undefined || legacy === null) patterns.clear();
  const list: unknown = migrated ?? legacy;
  if (list === null || list === undefined) return;
  for (const item of inheritedPatternList(list, file)) patterns.add(item);
}

/** Validates the legacy and migrated spelling of one inherited setting. */
function inheritedStructureSettings(
  config: object,
  file: string,
  requireLegacyProvenance: boolean,
) {
  const legacy: unknown = Reflect.get(config, "structureIgnore");
  const options: unknown = Reflect.get(config, "ruleOptions");
  const migrated = inheritedRuleOption(options, file);
  if (migrated !== undefined && requireLegacyProvenance) {
    throw new Error(`Missing legacy structureIgnore provenance for ${file}.`);
  }
  if (legacy !== undefined && migrated !== undefined) {
    throw new Error(`Conflicting structureIgnore settings in ${file}.`);
  }
  return { legacy, migrated };
}

/** Replays an inherited layer's original additive setting after it has been migrated. */
function applyLegacyStructureOperation(
  patterns: Set<string>,
  operation: NonNullable<CssDocConfigMigrationFile["legacyStructureIgnore"]>,
): void {
  if (operation.kind === "reset") patterns.clear();
  if (operation.kind === "add") {
    for (const pattern of operation.patterns) patterns.add(pattern);
  }
}

/** Ensures inherited files still match their snapshot or their own planned journal writes. */
function matchesDependencySnapshot(
  snapshot: NonNullable<CssDocConfigMigrationFile["structureIgnoreContext"]>,
  current: NonNullable<CssDocConfigMigrationFile["structureIgnoreContext"]>,
  states: ReadonlyMap<string, readonly string[]> | undefined,
): boolean {
  const actual = new Map(current.dependencies.map(({ id, sha256 }) => [id, sha256]));
  if (actual.size !== snapshot.dependencies.length) return false;
  return snapshot.dependencies.every(({ id, sha256 }) => {
    const observed = actual.get(id);
    if (observed === sha256) return true;
    const permitted = states?.get(id);
    return (
      observed !== undefined &&
      permitted !== undefined &&
      permitted.includes(sha256) &&
      permitted.includes(observed)
    );
  });
}

/** Resolves or rejects the saved inheritance snapshot for one config migration. */
function migrationStructureContext(
  root: string,
  source: string,
  options: Parameters<MigrationTextTransform>[1],
  legacyOperations: Readonly<LegacyOperationMap>,
): {
  context?: CssDocConfigMigrationFile["structureIgnoreContext"];
  contextError?: string;
} {
  try {
    const current = inheritedStructureIgnore(
      root,
      options.path,
      source,
      legacyOperations,
      options.previousFile?.structureIgnoreContext === undefined,
    );
    const snapshot = options.previousFile?.structureIgnoreContext;
    if (snapshot && !matchesDependencySnapshot(snapshot, current, options.dependencyStates)) {
      return { contextError: "An inherited config changed since the migration was planned." };
    }
    return { context: snapshot ?? current };
  } catch (error) {
    return { contextError: error instanceof Error ? error.message : String(error) };
  }
}

/** Retains the inherited-policy snapshot in the journal and report. */
function attachStructureContext(
  result: ReturnType<MigrationTextTransform>,
  context: CssDocConfigMigrationFile["structureIgnoreContext"],
): ReturnType<MigrationTextTransform> {
  if (!context?.dependencies.length) return result;
  return {
    ...result,
    report: {
      ...result.report,
      files: result.report.files.map((file) => ({ ...file, structureIgnoreContext: context })),
    },
  };
}

/** Captures the authored additive operation before its config is rewritten. */
function legacyStructureOperation(
  source: string,
  previous: CssDocConfigMigrationFile | undefined,
): CssDocConfigMigrationFile["legacyStructureIgnore"] {
  if (previous?.legacyStructureIgnore) return previous.legacyStructureIgnore;
  const config = parseLegacyOperationConfig(source);
  if (!config) return undefined;
  return legacyOperationFromConfig(config);
}

/** Parses a config for operation tracking without interfering with migration diagnostics. */
function parseLegacyOperationConfig(source: string): object | undefined {
  const errors: ParseError[] = [];
  const config: unknown = parseJsonc(source, errors, { allowTrailingComma: true });
  if (errors.length > 0 || typeof config !== "object" || config === null || Array.isArray(config)) {
    return undefined;
  }
  return config;
}

/** Reads the operation authored by one legacy config layer. */
function legacyOperationFromConfig(
  config: object,
): CssDocConfigMigrationFile["legacyStructureIgnore"] {
  const legacy: unknown = Reflect.get(config, "structureIgnore");
  if (legacy === null) return { kind: "reset" };
  if (isStructureIgnoreList(legacy)) return { kind: "add", patterns: legacy };
  if (Object.hasOwn(config, "structureIgnore")) return undefined;
  const ruleOptions: unknown = Reflect.get(config, "ruleOptions");
  if (
    ruleOptions !== undefined &&
    (typeof ruleOptions !== "object" || ruleOptions === null || Array.isArray(ruleOptions))
  ) {
    return undefined;
  }
  if (ruleOptions !== undefined && inheritedRuleOption(ruleOptions, "config") !== undefined) {
    return undefined;
  }
  const refs: unknown = Reflect.get(config, "extends");
  return Array.isArray(refs) && refs.length > 0 ? { kind: "none" } : undefined;
}

/** Records original operations only against the exact migrated content they describe. */
function rememberLegacyOperations(
  root: string,
  files: readonly CssDocConfigMigrationFile[],
  operations: LegacyOperationMap,
): void {
  for (const file of files) {
    if (!file.legacyStructureIgnore) continue;
    operations.set(hash(resolve(root, file.path)), {
      afterSha256: file.afterSha256,
      operation: file.legacyStructureIgnore,
    });
  }
}

/** Migrates project-relative config files with an atomic journal and report. */
export function migrateConfigFiles(options: MigrateConfigFilesOptions): MigrateConfigFilesResult {
  const root = realpathSync(options.root);
  const operations: LegacyOperationMap = new Map();
  const migrateText: MigrationTextTransform = (source, migrationOptions) => {
    const { context, contextError } = migrationStructureContext(
      root,
      source,
      migrationOptions,
      operations,
    );
    const result = migrateConfigText(source, {
      ...migrationOptions,
      ...(context === undefined ? {} : { inheritedStructureIgnore: context.inherited }),
      ...(contextError === undefined ? {} : { structureIgnoreContextError: contextError }),
    });
    const operation = legacyStructureOperation(source, migrationOptions.previousFile);
    const withContext = attachStructureContext(result, context);
    if (!operation) return withContext;
    const withOperation = {
      ...withContext,
      report: {
        ...withContext.report,
        files: withContext.report.files.map((file) => ({
          ...file,
          legacyStructureIgnore: operation,
        })),
      },
    };
    rememberLegacyOperations(root, withOperation.report.files, operations);
    return withOperation;
  };
  return migrateFiles(options, migrateText, DEFAULT_REPORT_PATH, DEFAULT_JOURNAL_PATH, (state) => {
    rememberLegacyOperations(root, state.previousReport?.files ?? [], operations);
    if (state.hasJournal) {
      const journal = readJournal(state.journalPath);
      rememberLegacyOperations(
        root,
        journal.files.map(({ file }) => file),
        operations,
      );
    }
  });
}

/** Migrates CSS directive files with a separate atomic journal and report. */
export function migrateCssDocDirectiveFiles(
  options: MigrateCssDocDirectiveFilesOptions,
): MigrateConfigFilesResult {
  return migrateFiles(
    options,
    migrateCssDocDirectivesText,
    DEFAULT_SOURCE_REPORT_PATH,
    DEFAULT_SOURCE_JOURNAL_PATH,
  );
}

/** Migrates one host's JSON, JSONC, or dynamic config files with an atomic journal and report. */
export function migrateCssDocHostConfigFiles(
  options: MigrateCssDocHostConfigFilesOptions,
): MigrateConfigFilesResult {
  const migrateHostText: MigrationTextTransform = (source, migrationOptions) =>
    migrateCssDocHostConfigText(source, { ...migrationOptions, host: options.host });
  return migrateFiles(
    options,
    migrateHostText,
    `.cssdoc-${options.host}-migration-report.json`,
    `.cssdoc-${options.host}-migration-journal.json`,
  );
}

/** Records reviewed migration issues atomically, without modifying the input file. */
export function recordMigrationResolution(
  options: RecordMigrationResolutionOptions,
): CssDocConfigMigrationReport {
  const root = realpathSync(options.root);
  if (!lstatSync(root).isDirectory()) throw new TypeError("Migration root must be a directory.");
  const reportPath = resolveProjectPath(root, options.reportPath);
  const journalPath = resolveProjectPath(root, options.journalPath);
  const resolutionPath = resolveProjectPath(root, options.resolutionPath);
  if (new Set([reportPath.absolute, journalPath.absolute, resolutionPath.absolute]).size !== 3) {
    throw new TypeError("Report, journal, and resolution paths must be different.");
  }
  if (existsSync(journalPath.absolute)) {
    throw new Error("Resume the pending migration journal before recording a resolution.");
  }
  if (!existsSync(reportPath.absolute)) {
    throw new MigrationStateError(
      "report-missing",
      reportPath.relative,
      `Migration report ${reportPath.relative} is missing.`,
    );
  }
  const { bytes: reportBytes, report } = readReportBytes(reportPath);
  const resolution = ResolutionInput.assert(
    JSON.parse(readMigrationInput(resolutionPath.absolute)),
  );
  const inputPath = resolveProjectPath(root, resolution.path);
  if (
    [reportPath.absolute, journalPath.absolute, resolutionPath.absolute].includes(
      inputPath.absolute,
    )
  ) {
    throw new TypeError("The reviewed file must differ from the migration state files.");
  }
  const content = readMigrationInput(inputPath.absolute);
  const updated = recordCssDocConfigMigrationResolution(report, { ...resolution, content });
  assertExpectedCurrentHash(inputPath.absolute, hash(content));
  persistReport(reportPath, updated, hash(reportBytes));
  return updated;
}
