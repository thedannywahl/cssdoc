/**
 * Migration APIs are separate so config consumers don't load migration tooling.
 *
 * @module \@cssdoc/config/migrate
 */
export { migrateConfigText } from "./migration/config.ts";
export { migrateCssDocDirectivesText } from "./migration.ts";
export { migrateCssDocHostConfigText } from "./migration/host.ts";
export {
  findUnselectedLegacyConfigs,
  inspectMigrationConfigCoverage,
  resolveMigrationProjectPath,
} from "./migration/preflight.ts";
export {
  inspectMigrationPhaseState,
  type InspectMigrationPhaseOptions,
} from "./migration/phase-state.ts";
export {
  parseCssDocConfigMigrationReport,
  recordCssDocConfigMigrationResolution,
  type CssDocConfigMigrationFile,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationIssueCode,
  type CssDocConfigMigrationResolution,
  type CssDocConfigMigrationOptions,
  type CssDocConfigMigrationRange,
  type CssDocConfigMigrationReport,
  type CssDocConfigMigrationResult,
  type CssDocConfigSourceVersion,
  type CssDocDirectiveMigrationOptions,
  type CssDocHostConfigMigrationOptions,
} from "./migration/report.ts";
export {
  migrateCssDocDirectiveFiles,
  migrateCssDocHostConfigFiles,
  migrateConfigFiles,
  recordMigrationResolution,
  type MigrateCssDocDirectiveFilesOptions,
  type MigrateConfigFilesOptions,
  type MigrateConfigFilesResult,
  type MigrateCssDocHostConfigFilesOptions,
  type RecordMigrationResolutionOptions,
} from "./migration-runner.ts";
export { MigrationStateError } from "./migration/state-io.ts";
