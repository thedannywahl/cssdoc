import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";

import { type } from "arktype";

import { projectSourceMigration } from "./migration.ts";
import { migrateConfigText } from "./migration/config.ts";
import { migrateCssDocHostConfigText } from "./migration/host.ts";
import { reviewLegacyParents } from "./migration/parent-review.ts";
import {
  assertCssDocConfigSourceVersion,
  isRecord,
  parseCssDocConfigMigrationReport,
  recordCssDocConfigMigrationResolution,
  runnerMigrationIssue as createIssue,
  type CssDocConfigMigrationFile,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationReport,
  type CssDocConfigSourceVersion,
} from "./migration/report.ts";
import { prepareMovedResolution } from "./migration/resolution.ts";
import {
  MigrationFileChangedError,
  assertExpectedCurrentHash,
  atomicWrite,
  hash,
  parseJournal,
  resolveProjectPath,
  type JournalFile,
  type MigrationJournal,
  type ProjectPath,
} from "./migration/state-io.ts";
import {
  attachStructureContext,
  legacyStructureOperation,
  migrationStructureContext,
  rememberLegacyOperations,
  type LegacyOperationMap,
} from "./migration/structure-context.ts";
import { readUtf8File as readMigrationInput } from "./read-utf8.ts";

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
type MigrationTextTransform = typeof migrateConfigText & {
  reviewReport?: typeof reviewLegacyParents;
};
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
  /** Host whose static JSON/JSONC options are migrated; dynamic configs require manual review. */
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
  reportPath?: string;
  /** Project-relative pending journal; resolution requires no journal. */
  journalPath?: string;
}
/** A migration state failure that cannot safely be written into its own report. */
export class MigrationStateError extends Error {
  /** Stable failure category, suitable for programmatic handling without parsing messages. */
  readonly code:
    | "report-missing"
    | "report-invalid"
    | "report-version-unsupported"
    | "report-write-failed"
    | "journal-invalid"
    | "journal-write-failed";
  /** Project state/input path associated with this failure. */
  readonly path: string;
  /** Preserve a stable failure code/path and optional underlying cause without writing report state. */
  constructor(code: MigrationStateError["code"], path: string, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = "MigrationStateError";
    this.code = code;
    this.path = path;
  }
}

/** Input for recording an author's reviewed issue IDs and remaining ranges. */
const ResolutionInput = type({
  path: "string",
  "movedFrom?": "string",
  resolvedIssueIds: "string[]",
  issueRanges: {
    "[string]": type({ start: "number.integer >= 0", end: "number.integer >= 0" }).or("null"),
  },
  "+": "reject",
});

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
    const source = readMigrationInput(path.absolute);
    // Strict UTF-8 decoding preserves the original bytes, including any BOM, when re-encoded.
    const bytes = Buffer.from(source, "utf8");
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
    ...previous,
    path,
    status: "needs-review",
    beforeSha256: previous?.beforeSha256 ?? EMPTY_SHA256,
    afterSha256: previous?.afterSha256 ?? EMPTY_SHA256,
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
    resolved = resolveProjectPath(root, file.path, true);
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
  const merged = mergeFiles(
    previousReport,
    journal.files.map(({ file }) => file),
    journal.sourceVersion,
  );
  const report = migrateText.reviewReport?.(root, merged, journal.files) ?? merged;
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
  const canonicalPaths = paths.map((path) => resolveProjectPath(root, path, true).relative);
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
    const resolved = resolveProjectPath(root, path, true);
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
  migrateText.reviewReport = reviewLegacyParents;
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
    projectSourceMigration,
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
  const reportPath = resolveProjectPath(root, options.reportPath ?? DEFAULT_REPORT_PATH);
  const journalPath = resolveProjectPath(root, options.journalPath ?? DEFAULT_JOURNAL_PATH);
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
  const moved =
    resolution.movedFrom === undefined
      ? undefined
      : prepareMovedResolution(
          root,
          report,
          { ...resolution, movedFrom: resolution.movedFrom },
          inputPath,
          content,
        );
  const updated =
    moved?.report ?? recordCssDocConfigMigrationResolution(report, { ...resolution, content });
  assertExpectedCurrentHash(inputPath.absolute, hash(content));
  moved?.verify();
  persistReport(reportPath, updated, hash(reportBytes));
  return updated;
}
