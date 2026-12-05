import { statSync } from "node:fs";

import { CssDocConfigFile, findConfigFile } from "../CssDocConfigFile.ts";

/** An invalid cssdoc configuration and its validation diagnostics. */
export class CssDocConfigError extends Error {
  /** Create an error carrying the loader's human-readable configuration diagnostics. */
  constructor(message: string) {
    super(message);
    this.name = "CssDocConfigError";
  }
}

/**
 * Create a caller-owned nearest-config loader with inherited-layer invalidation.
 *
 * Every lookup searches again for the governing config, so adding/removing a nearer file is visible.
 * Cached valid configs are reused only while metadata for every inherited layer still matches,
 * including atomic file replacements. Missing configs aren't cached as valid project configurations.
 * The cache lives as long as the returned function; use a scoped loader for short-lived hosts.
 *
 * @returns A function accepting a source folder and returning its loaded nearest configuration.
 * @throws The returned function throws CssDocConfigError for invalid config or inherited layers;
 * filesystem metadata errors can also propagate. A missing config returns a fileNotFound instance.
 */
export function createConfigLoader(): (folder: string) => CssDocConfigFile {
  const cache = new Map<string, { config: CssDocConfigFile; versions: Map<string, string> }>();
  return (folder) => {
    const path = findConfigFile(folder);
    if (path === undefined) return CssDocConfigFile.loadForFolder(folder);
    const cached = cache.get(path);
    if (cached && configVersionsMatch(cached.versions)) return cached.config;
    const config = CssDocConfigFile.loadFile(path);
    if (config.hasErrors) throw new CssDocConfigError(config.getErrorSummary());
    cache.set(path, { config, versions: configFileVersions(config) });
    return config;
  };
}

/** Identifies a file using its metadata, including atomic replacements. */
export function configFileVersion(path: string): string {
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
