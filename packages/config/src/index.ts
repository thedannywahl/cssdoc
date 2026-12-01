/**
 * `@cssdoc/config` — load a `cssdoc.json` file into an `@cssdoc/core` `CssDocConfiguration`, the way
 * `@microsoft/tsdoc-config` loads `tsdoc.json` into a `TSDocConfiguration`. Kept a separate package
 * because it pulls in Node (fs/path) and ajv, whereas `@cssdoc/core` is self-contained.
 *
 * @example
 * ```ts
 * import { CssDocConfigFile } from "@cssdoc/config";
 * import { parseCssDocs } from "@cssdoc/core";
 *
 * const configFile = CssDocConfigFile.loadForFolder(process.cwd());
 * const model = parseCssDocs(css, { configuration: configFile.toConfiguration() });
 * ```
 *
 * @module \@cssdoc/config
 */
import { CssDocConfigFile } from "./CssDocConfigFile.ts";

export {
  migrateCssDocDirectivesText,
  migrateCssDocHostConfigText,
  migrateConfigText,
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
} from "./migration.ts";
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
export {
  CssDocConfigFile,
  CSSDOC_CONFIG_FILENAME,
  CSSDOC_CONFIG_FILENAMES,
  type ProviderRef,
  type ResolvedRuleOverrideBlock,
  type RuleOverrideBlock,
  type InheritanceConfig,
  type InheritancePolicy,
  type MembershipConfig,
  type RuleOptionsConfig,
  type SinceFormat,
  type SinceFormatPattern,
} from "./CssDocConfigFile.ts";
export {
  resolveProviders,
  resolveProvidersOrThrow,
  type ResolveProvidersOptions,
  type ResolvedProviders,
} from "./providers.ts";
export { cssDocSchema } from "./schema.ts";

/**
 * Create a folder-scoped config loader that caches valid results and rejects invalid configs.
 *
 * @returns A loader for the nearest config to a source folder.
 */
export function createConfigLoader(): (folder: string) => CssDocConfigFile {
  const cache = new Map<string, CssDocConfigFile>();
  return (folder) => {
    let config = cache.get(folder);
    if (!config) {
      config = CssDocConfigFile.loadForFolder(folder);
      if (config.hasErrors) throw new Error(config.getErrorSummary());
      cache.set(folder, config);
    }

    return config;
  };
}
