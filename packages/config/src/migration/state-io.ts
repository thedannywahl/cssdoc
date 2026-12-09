import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  lstatSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import process from "node:process";

import {
  hasOnlyMigrationRecordKeys,
  isRecord,
  isCssDocConfigSourceVersion,
  isMigrationProjectRelativePath,
  parseCssDocConfigMigrationReport,
  type CssDocConfigMigrationFile,
  type CssDocConfigSourceVersion,
} from "./report.ts";

/** Journal state for one planned migration input. */
export interface JournalFile {
  file: CssDocConfigMigrationFile;
  state: "pending" | "written" | "needs-review";
}

/** Versioned pending migration state persisted before config writes. */
export interface MigrationJournal {
  journalVersion: 1;
  sourceVersion: CssDocConfigSourceVersion;
  targetVersion: "1.0";
  files: JournalFile[];
}

/** Absolute and normalized project-relative forms of a validated path. */
export interface ProjectPath {
  absolute: string;
  relative: string;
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

/** Signals that an author edit was detected before the atomic rename. */
export class MigrationFileChangedError extends Error {
  constructor(path: string) {
    super(`Config file changed while preparing migration: ${path}.`);
    this.name = "MigrationFileChangedError";
  }
}

/** Computes the SHA-256 digest used for migration provenance. */
export function hash(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Checks that a resolved path is a descendant of the migration root. */
function isWithinRoot(root: string, candidate: string): boolean {
  const rel = relative(root, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

/** Resolves a project-relative POSIX path and rejects symlinks or traversal. */
export function resolveProjectPath(
  root: string,
  value: string,
  allowMissingParents = false,
): ProjectPath {
  if (!isMigrationProjectRelativePath(value)) {
    throw new TypeError(`Expected a project-relative POSIX path, got ${JSON.stringify(value)}.`);
  }
  const absolute = resolve(root, ...value.split("/"));
  if (!isWithinRoot(root, absolute)) {
    throw new TypeError(`Path escapes the project root: ${value}.`);
  }
  const normalized = relative(root, absolute).split(sep).join("/");
  validatePathComponents(root, normalized, value, allowMissingParents);
  return { absolute, relative: normalized };
}

/** Prevent a coordinator from resuming state belonging to a different file selection. */
export function assertExactSelection(
  root: string,
  selected: readonly string[] | undefined,
  saved: readonly string[],
): void {
  if (selected === undefined || selected.length === 0) {
    throw new TypeError("An exact migration selection requires explicit paths.");
  }
  const expected = selected.map((path) => resolveProjectPath(root, path, true).relative).toSorted();
  const actual = saved.map((path) => resolveProjectPath(root, path, true).relative).toSorted();
  if (
    new Set(expected).size !== expected.length ||
    new Set(actual).size !== actual.length ||
    JSON.stringify(expected) !== JSON.stringify(actual)
  ) {
    throw new Error("Saved migration state doesn't match the selected paths.");
  }
}

/** Rejects missing parent directories, symlink components, and non-directory parents. */
function validatePathComponents(
  root: string,
  normalized: string,
  value: string,
  allowMissingParents: boolean,
): void {
  let current = root;
  const segments = normalized.split("/");
  for (let index = 0; index < segments.length; index++) {
    current = resolve(current, segments[index]);
    if (!validatePathComponent(current, index < segments.length - 1, value, allowMissingParents)) {
      break;
    }
  }
}

/** Rejects an unsafe existing path component or a missing parent directory. */
function validatePathComponent(
  path: string,
  isParent: boolean,
  value: string,
  allowMissingParents: boolean,
): boolean {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) {
    if (isParent && !allowMissingParents) {
      throw new Error(`Parent directory does not exist for ${value}.`);
    }
    return false;
  }
  if (stat.isSymbolicLink()) throw new TypeError(`Symbolic links are not allowed in ${value}.`);
  if (isParent && !stat.isDirectory()) {
    throw new TypeError(`A parent path component is not a directory in ${value}.`);
  }
  return true;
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
export function parseJournal(source: string): MigrationJournal {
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

/** Replace one migration file through a same-directory temporary file and rename.
 *
 * Preserve existing permissions, fsync content before rename, and recheck the planned hash just
 * before replacing the target. Failures before rename remove the temporary file without hiding
 * cleanup errors. Directory fsync runs only after the file is committed: Windows skips it and
 * other failures warn rather than misreport an already-completed replacement as a failed write.
 * This protects one file, not an entire multi-file migration transaction. */
export function atomicWrite(path: string, content: string, expectedCurrentHash?: string): void {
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
  } catch (error) {
    cleanupFailedAtomicWrite(temporary, descriptor, error);
  }
  syncParentDirectory(path);
}

/** Ensures the target has not changed since its migration was prepared. */
export function assertExpectedCurrentHash(
  path: string,
  expectedCurrentHash: string | undefined,
): void {
  if (
    expectedCurrentHash !== undefined &&
    (!existsSync(path) || hash(readFileSync(path)) !== expectedCurrentHash)
  ) {
    throw new MigrationFileChangedError(path);
  }
}

/** Makes the directory entry durable after replacing its file. */
function syncParentDirectory(path: string): void {
  if (process.platform === "win32") return;
  try {
    const descriptor = openSync(dirname(path), "r");
    try {
      fsyncSync(descriptor);
    } finally {
      closeSync(descriptor);
    }
  } catch (error) {
    process.emitWarning(
      `Migration file ${path} was written, but syncing its parent directory failed: ${String(error)}`,
    );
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
