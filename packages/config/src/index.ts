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
import { statSync } from "node:fs";

import { CssDocConfigFile, findConfigFile } from "./CssDocConfigFile.ts";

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
  type ResolvedProvider,
} from "./providers.ts";
export { cssDocSchema } from "./schema.ts";
export { discoverProjectSources } from "./project-sources.ts";
export { loadProjectInputs, type ProjectInputs } from "./project-inputs.ts";

/**
 * Create a config loader that refreshes cached results when the file or an inherited layer changes.
 *
 * @returns A loader for the nearest config to a source folder.
 */
export function createConfigLoader(): (folder: string) => CssDocConfigFile {
  const cache = new Map<string, { config: CssDocConfigFile; versions: Map<string, string> }>();
  return (folder) => {
    const path = findConfigFile(folder);
    if (path === undefined) return CssDocConfigFile.loadForFolder(folder);
    const cached = cache.get(path);
    if (cached && configVersionsMatch(cached.versions)) return cached.config;
    const config = CssDocConfigFile.loadFile(path);
    if (config.hasErrors) throw new Error(config.getErrorSummary());
    cache.set(path, { config, versions: configFileVersions(config) });
    return config;
  };
}

/** Identifies a config file using its metadata, including atomic replacements. */
function configFileVersion(path: string): string {
  const stat = statSync(path, { bigint: true, throwIfNoEntry: false });
  return stat ? `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}:${stat.ctimeNs}` : "missing";
}

/** Captures the versions of every inherited configuration layer. */
function configFileVersions(config: CssDocConfigFile): Map<string, string> {
  const versions = new Map<string, string>();
  const visit = (file: CssDocConfigFile): void => {
    if (versions.has(file.filePath)) return;
    versions.set(file.filePath, configFileVersion(file.filePath));
    for (const parent of file.extendsFiles) visit(parent);
  };
  visit(config);
  return versions;
}

/** Tests whether all cached configuration layers are still current. */
function configVersionsMatch(versions: ReadonlyMap<string, string>): boolean {
  return [...versions].every(([path, version]) => configFileVersion(path) === version);
}
