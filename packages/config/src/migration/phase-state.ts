import { existsSync, realpathSync } from "node:fs";

import { readUtf8File } from "../read-utf8.ts";
import {
  parseCssDocConfigMigrationReport,
  type CssDocConfigMigrationFile,
  type CssDocConfigSourceVersion,
} from "./report.ts";
import {
  assertExactSelection,
  hash,
  parseJournal,
  resolveProjectPath,
  type MigrationJournal,
} from "./state-io.ts";

/** Phase inputs and reserved state locations to inspect without mutating files. */
export interface InspectMigrationPhaseOptions {
  /** Project directory containing the migration state. */
  root: string;
  /** Frozen project-relative paths selected for this phase. */
  files: readonly string[];
  /** Legacy version expected in saved state. */
  sourceVersion: CssDocConfigSourceVersion;
  /** Project-relative report path. */
  reportPath: string;
  /** Project-relative pending journal path. */
  journalPath: string;
}

/** Check current files against the hashes authorized by the authoritative phase state. */
function validateFileHashes(
  root: string,
  files: readonly CssDocConfigMigrationFile[],
  pending: boolean,
): void {
  for (const file of files) {
    const path = resolveProjectPath(root, file.path);
    const current = hash(readUtf8File(path.absolute));
    const allowBefore = pending || file.status === "needs-review";
    if (current !== file.afterSha256 && (!allowBefore || current !== file.beforeSha256)) {
      throw new Error(`Migration input changed since phase state was saved: ${file.path}.`);
    }
  }
}

/** Ensure each saved artifact describes exactly this phase. */
function validateSavedPhase(
  root: string,
  options: InspectMigrationPhaseOptions,
  report: ReturnType<typeof parseCssDocConfigMigrationReport> | undefined,
  journal: MigrationJournal | undefined,
): void {
  for (const saved of [report, journal]) {
    if (saved !== undefined && saved.sourceVersion !== options.sourceVersion) {
      throw new Error("Migration source version doesn't match the saved phase state.");
    }
  }
  if (report !== undefined) {
    assertExactSelection(
      root,
      options.files,
      report.files.map((file) => file.path),
    );
  }
  if (journal !== undefined) {
    assertExactSelection(
      root,
      options.files,
      journal.files.map(({ file }) => file.path),
    );
  }
}

/**
 * Validate a phase's saved state, selection, version, and input hashes without writing.
 * A pending journal is authoritative for input hashes when a report is also present.
 */
export function inspectMigrationPhaseState(options: InspectMigrationPhaseOptions): {
  hasReport: boolean;
  hasJournal: boolean;
} {
  const root = realpathSync(options.root);
  const reportPath = resolveProjectPath(root, options.reportPath);
  const journalPath = resolveProjectPath(root, options.journalPath);
  if (reportPath.absolute === journalPath.absolute) {
    throw new TypeError("Migration report and journal paths must be different.");
  }
  const hasReport = existsSync(reportPath.absolute);
  const hasJournal = existsSync(journalPath.absolute);
  const report = hasReport
    ? parseCssDocConfigMigrationReport(readUtf8File(reportPath.absolute))
    : undefined;
  const journal = hasJournal ? parseJournal(readUtf8File(journalPath.absolute)) : undefined;
  validateSavedPhase(root, options, report, journal);
  if (journal !== undefined) {
    validateFileHashes(
      root,
      journal.files.map(({ file }) => file),
      true,
    );
  } else if (report !== undefined) validateFileHashes(root, report.files, false);
  return { hasReport, hasJournal };
}
