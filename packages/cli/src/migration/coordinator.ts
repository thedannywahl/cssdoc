import {
  inspectMigrationPhaseState,
  type CssDocConfigSourceVersion,
  type MigrateConfigFilesOptions,
  type MigrateConfigFilesResult,
} from "@cssdoc/config/migrate";

import { readMigrationManifest, writeMigrationManifest } from "./manifest.ts";
import { MIGRATION_STATE_PATHS, preflightMigration, type MigrationSelection } from "./preflight.ts";
import { selectMigrationConfigs, selectMigrationSources } from "./selection.ts";

/** Explicit selections and recovery options for the combined command. */
interface CombinedMigrationOptions {
  root: string;
  sourceVersion: CssDocConfigSourceVersion;
  configs: readonly string[];
  sources: readonly string[];
  resume: boolean;
}

/** Existing journaled runners used by the coordinator. */
interface CombinedMigrationRunners {
  migrateConfig: (options: MigrateConfigFilesOptions) => MigrateConfigFilesResult;
  migrateSource: (options: MigrateConfigFilesOptions) => MigrateConfigFilesResult;
}

/** One phase's result and persistent recovery locations. */
interface PhaseResult {
  status: "not-selected" | "not-started" | "completed" | "needs-review" | "blocked" | "failed";
  reportPath: string;
  journalPath: string;
  changedFiles: number;
  reviewFiles: number;
}

/** One machine-readable outcome for the selected migration phases. */
interface CombinedMigrationReport {
  sourceVersion: CssDocConfigSourceVersion;
  targetVersion: "1.0";
  status: "completed" | "needs-review" | "failed";
  config: PhaseResult;
  source: PhaseResult;
}

/** Coordinator result; failures retain completed phase data for the CLI to report. */
type CombinedMigrationResult =
  | { report: CombinedMigrationReport }
  | { report: CombinedMigrationReport; failure: unknown };

/** Check supplied resume selections against the frozen manifest. */
function validateResumeSelections(
  root: string,
  options: CombinedMigrationOptions,
  saved: { configs: readonly string[]; sources: readonly string[] },
): void {
  const configs =
    options.configs.length > 0 ? selectMigrationConfigs(root, options.configs) : saved.configs;
  const sources =
    options.sources.length > 0 ? selectMigrationSources(root, options.sources) : saved.sources;
  if (
    JSON.stringify(configs) !== JSON.stringify(saved.configs) ||
    JSON.stringify(sources) !== JSON.stringify(saved.sources)
  ) {
    throw new Error("Resume selections do not match the migration manifest.");
  }
}

/** Construct an unstarted phase result with stable state locations. */
function initialPhase(
  files: readonly string[],
  reportPath: string,
  journalPath: string,
): PhaseResult {
  return {
    status: files.length === 0 ? "not-selected" : "not-started",
    reportPath,
    journalPath,
    changedFiles: 0,
    reviewFiles: 0,
  };
}

/** Inspect selected phase evidence before either runner is allowed to write. */
function inspectPhase(
  root: string,
  sourceVersion: CssDocConfigSourceVersion,
  files: readonly string[],
  phase: PhaseResult,
): { hasReport: boolean; hasJournal: boolean } {
  if (files.length === 0) return { hasReport: false, hasJournal: false };
  return inspectMigrationPhaseState({
    root,
    files,
    sourceVersion,
    reportPath: phase.reportPath,
    journalPath: phase.journalPath,
  });
}

/** Apply one phase with strict selection and aggregate its report counts. */
function runPhase(
  runner: CombinedMigrationRunners["migrateConfig"],
  phase: PhaseResult,
  options: MigrateConfigFilesOptions,
): void {
  const result = runner({ ...options, requireExactSelection: true });
  phase.changedFiles = result.changedFiles.length;
  phase.reviewFiles = result.report.files.filter((file) => file.status === "needs-review").length;
  phase.status = phase.reviewFiles > 0 ? "needs-review" : "completed";
}

/** Frozen selection and independently verified phase evidence. */
interface PreparedMigration {
  selection: MigrationSelection;
  report: CombinedMigrationReport;
  configResume: boolean;
  sourceResume: boolean;
}

/** Checks that source state is not ahead of config migration completion. */
function hasInvalidMigrationPhaseOrder(
  configState: ReturnType<typeof inspectPhase>,
  sourceState: ReturnType<typeof inspectPhase>,
): boolean {
  return (
    (sourceState.hasReport || sourceState.hasJournal) &&
    (!configState.hasReport || configState.hasJournal)
  );
}

/** Validate both phases before creating state or starting either runner. */
function prepareMigration(options: CombinedMigrationOptions): PreparedMigration {
  const selection = options.resume
    ? readMigrationManifest(options.root, options.sourceVersion)
    : preflightMigration(options.root, options.configs, options.sources);
  if (options.resume) validateResumeSelections(selection.root, options, selection);
  const report: CombinedMigrationReport = {
    sourceVersion: options.sourceVersion,
    targetVersion: "1.0",
    status: "completed",
    config: initialPhase(
      selection.configs,
      MIGRATION_STATE_PATHS.configReport,
      MIGRATION_STATE_PATHS.configJournal,
    ),
    source: initialPhase(
      selection.sources,
      MIGRATION_STATE_PATHS.sourceReport,
      MIGRATION_STATE_PATHS.sourceJournal,
    ),
  };
  const configState = inspectPhase(
    selection.root,
    options.sourceVersion,
    selection.configs,
    report.config,
  );
  const sourceState = inspectPhase(
    selection.root,
    options.sourceVersion,
    selection.sources,
    report.source,
  );
  if (selection.configs.length > 0 && hasInvalidMigrationPhaseOrder(configState, sourceState)) {
    throw new Error("Source phase state exists before config migration completed.");
  }
  if (!options.resume) writeMigrationManifest(selection, options.sourceVersion);
  return {
    selection,
    report,
    configResume: configState.hasReport || configState.hasJournal,
    sourceResume: sourceState.hasReport || sourceState.hasJournal,
  };
}

/** Run one selected phase and retain a thrown failure alongside its status. */
function attemptPhase(
  runner: CombinedMigrationRunners["migrateConfig"],
  phase: PhaseResult,
  options: MigrateConfigFilesOptions,
): { failure: unknown } | undefined {
  if (!options.files?.length) return undefined;
  try {
    runPhase(runner, phase, options);
  } catch (error) {
    phase.status = "failed";
    return { failure: error };
  }
  return undefined;
}

/**
 * Run config before source, recovering each phase from its own report or journal.
 * Preflight failures throw before a phase starts; runner failures retain prior phase outcomes.
 */
export function migrateCombined(
  options: CombinedMigrationOptions,
  runners: CombinedMigrationRunners,
): CombinedMigrationResult {
  const { selection, report, configResume, sourceResume } = prepareMigration(options);
  const configFailure = attemptPhase(runners.migrateConfig, report.config, {
    root: selection.root,
    files: selection.configs,
    sourceVersion: options.sourceVersion,
    reportPath: report.config.reportPath,
    journalPath: report.config.journalPath,
    resume: configResume,
  });
  if (configFailure) {
    if (selection.sources.length > 0) report.source.status = "blocked";
    report.status = "failed";
    return { report, ...configFailure };
  }
  if (report.config.status === "needs-review") {
    if (selection.sources.length > 0) report.source.status = "blocked";
    report.status = "needs-review";
    return { report };
  }
  const sourceFailure = attemptPhase(runners.migrateSource, report.source, {
    root: selection.root,
    files: selection.sources,
    sourceVersion: options.sourceVersion,
    reportPath: report.source.reportPath,
    journalPath: report.source.journalPath,
    resume: sourceResume,
  });
  if (sourceFailure) {
    report.status = "failed";
    return { report, ...sourceFailure };
  }
  if (report.source.status === "needs-review") report.status = "needs-review";
  return { report };
}
