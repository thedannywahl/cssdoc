import { existsSync, realpathSync } from "node:fs";

import { findUnselectedLegacyConfigs, resolveMigrationProjectPath } from "@cssdoc/config/migrate";

import { selectMigrationConfigs, selectMigrationSources } from "./selection.ts";

/** Coordinator and runner state paths reserved by the combined command. */
export const MIGRATION_STATE_PATHS = {
  manifest: ".cssdoc-combined-migration.json",
  configReport: ".cssdoc-migration-report.json",
  configJournal: ".cssdoc-migration-journal.json",
  sourceReport: ".cssdoc-source-migration-report.json",
  sourceJournal: ".cssdoc-source-migration-journal.json",
} as const;

/** Frozen inputs for a combined migration. */
export interface MigrationSelection {
  root: string;
  configs: string[];
  sources: string[];
}

/** Check reserved paths before either runner can overwrite input or prior state. */
export function validateMigrationStatePaths(
  selection: MigrationSelection,
  allowExisting = false,
): void {
  const { root, configs, sources } = selection;
  const selected = new Set([...configs, ...sources]);
  if (selected.size !== configs.length + sources.length) {
    throw new Error("A file cannot be selected as both a config and a source.");
  }
  const required = new Set([
    MIGRATION_STATE_PATHS.manifest,
    ...(configs.length > 0
      ? [MIGRATION_STATE_PATHS.configReport, MIGRATION_STATE_PATHS.configJournal]
      : []),
    ...(sources.length > 0
      ? [MIGRATION_STATE_PATHS.sourceReport, MIGRATION_STATE_PATHS.sourceJournal]
      : []),
  ]);
  for (const path of Object.values(MIGRATION_STATE_PATHS)) {
    const resolved = resolveMigrationProjectPath(root, path);
    if (selected.has(resolved.relative)) {
      throw new Error(`Migration input collides with reserved state path: ${path}.`);
    }
    if (!allowExisting && required.has(path) && existsSync(resolved.absolute)) {
      throw new Error(`Migration state already exists: ${path}. Resume or choose a clean project.`);
    }
  }
}

/**
 * Validate all inputs and state locations before starting either mutating migration phase.
 */
export function preflightMigration(
  root: string,
  configInputs: readonly string[],
  sourceInputs: readonly string[],
): MigrationSelection {
  const resolvedRoot = realpathSync(root);
  const configs = selectMigrationConfigs(resolvedRoot, configInputs);
  const sources = selectMigrationSources(resolvedRoot, sourceInputs);
  if (configs.length === 0 && sources.length === 0) {
    throw new Error("Select at least one config or source input.");
  }

  const selection = { root: resolvedRoot, configs, sources };
  validateMigrationStatePaths(selection);

  const missing = findUnselectedLegacyConfigs(resolvedRoot, configs, sources);
  if (missing.length > 0) {
    throw new Error(`Select required legacy configs before migration: ${missing.join(", ")}.`);
  }
  return selection;
}
