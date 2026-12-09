import {
  closeSync,
  fsyncSync,
  openSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import process from "node:process";

import {
  inspectMigrationConfigCoverage,
  resolveMigrationProjectPath,
  type CssDocConfigSourceVersion,
} from "@cssdoc/config/migrate";

import {
  MIGRATION_STATE_PATHS,
  validateMigrationStatePaths,
  type MigrationSelection,
} from "./preflight.ts";
import { selectMigrationConfigs, validateFrozenMigrationSources } from "./selection.ts";

/** Persistent coordinator metadata; phase journals remain authoritative for file recovery. */
interface MigrationManifest {
  manifestVersion: 1;
  root: string;
  rootDevice: string;
  rootInode: string;
  sourceVersion: CssDocConfigSourceVersion;
  configs: string[];
  sources: string[];
  configDependencies: Array<{ path: string; sha256: string }>;
  statePaths: typeof MIGRATION_STATE_PATHS;
}

/** Snapshot every unselected config used by the frozen inputs. */
function configDependencies(
  selection: MigrationSelection,
): MigrationManifest["configDependencies"] {
  const coverage = inspectMigrationConfigCoverage(
    selection.root,
    selection.configs,
    selection.sources,
  );
  if (coverage.legacy.length > 0) {
    throw new Error(
      `Select required legacy configs before migration: ${coverage.legacy.join(", ")}.`,
    );
  }
  return coverage.dependencies;
}

/** Identify the actual root directory, including replacement at the same path. */
function rootIdentity(root: string): Pick<MigrationManifest, "root" | "rootDevice" | "rootInode"> {
  const resolved = realpathSync(root);
  const stat = statSync(resolved, { bigint: true });
  if (!stat.isDirectory()) throw new TypeError("Migration root must be a directory.");
  return { root: resolved, rootDevice: String(stat.dev), rootInode: String(stat.ino) };
}

/** Write a new coordinator manifest exclusively and sync it before any migration begins. */
export function writeMigrationManifest(
  selection: MigrationSelection,
  sourceVersion: CssDocConfigSourceVersion,
): MigrationManifest {
  const manifest: MigrationManifest = {
    manifestVersion: 1,
    ...rootIdentity(selection.root),
    sourceVersion,
    configs: selection.configs,
    sources: selection.sources,
    configDependencies: configDependencies(selection),
    statePaths: MIGRATION_STATE_PATHS,
  };
  const path = resolveMigrationProjectPath(selection.root, MIGRATION_STATE_PATHS.manifest).absolute;
  const descriptor = openSync(path, "wx", 0o600);
  try {
    writeFileSync(descriptor, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
  if (process.platform !== "win32") {
    const directory = openSync(selection.root, "r");
    try {
      fsyncSync(directory);
    } finally {
      closeSync(directory);
    }
  }
  return manifest;
}

/** Check an unknown value without accepting arrays or null. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Check object keys without accepting extra or missing manifest fields. */
function hasKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).toSorted().join("\0") === [...keys].toSorted().join("\0");
}

/** Require the exact reserved paths defined by this command version. */
function validateSavedStatePaths(value: unknown): void {
  if (
    !isRecord(value) ||
    !hasKeys(value, Object.keys(MIGRATION_STATE_PATHS)) ||
    Object.entries(MIGRATION_STATE_PATHS).some(([key, expected]) => value[key] !== expected)
  ) {
    throw new Error("Invalid migration manifest state paths.");
  }
}

/** Validate frozen selections and reject duplicate or noncanonical paths. */
function savedPaths(root: string, value: unknown, kind: "config" | "source"): string[] {
  if (!Array.isArray(value) || !value.every((path: unknown) => typeof path === "string")) {
    throw new TypeError(`Invalid ${kind} paths in migration manifest.`);
  }
  const paths =
    kind === "config"
      ? selectMigrationConfigs(root, value)
      : validateFrozenMigrationSources(root, value);
  if (JSON.stringify(paths) !== JSON.stringify(value)) {
    throw new Error(`Noncanonical or duplicate ${kind} paths in migration manifest.`);
  }
  return paths;
}

/** Read and validate a manifest against the current directory and requested source version. */
export function readMigrationManifest(
  root: string,
  sourceVersion: CssDocConfigSourceVersion,
): MigrationManifest {
  const identity = rootIdentity(root);
  const path = resolveMigrationProjectPath(identity.root, MIGRATION_STATE_PATHS.manifest).absolute;
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    !isRecord(value) ||
    !hasKeys(value, [
      "manifestVersion",
      "root",
      "rootDevice",
      "rootInode",
      "sourceVersion",
      "configs",
      "sources",
      "configDependencies",
      "statePaths",
    ]) ||
    value.manifestVersion !== 1
  ) {
    throw new Error("Invalid migration coordinator manifest.");
  }
  if (
    value.root !== identity.root ||
    value.rootDevice !== identity.rootDevice ||
    value.rootInode !== identity.rootInode ||
    value.sourceVersion !== sourceVersion
  ) {
    throw new Error("Migration manifest root or source version does not match.");
  }
  validateSavedStatePaths(value.statePaths);
  const configs = savedPaths(identity.root, value.configs, "config");
  const sources = savedPaths(identity.root, value.sources, "source");
  if (configs.length === 0 && sources.length === 0) {
    throw new Error("Migration manifest has no selected inputs.");
  }
  validateMigrationStatePaths({ root: identity.root, configs, sources }, true);
  const dependencies = configDependencies({ root: identity.root, configs, sources });
  if (JSON.stringify(value.configDependencies) !== JSON.stringify(dependencies)) {
    throw new Error(
      "Governing migration config dependencies changed since the manifest was saved.",
    );
  }
  return {
    manifestVersion: 1,
    ...identity,
    sourceVersion,
    configs,
    sources,
    configDependencies: dependencies,
    statePaths: MIGRATION_STATE_PATHS,
  };
}
