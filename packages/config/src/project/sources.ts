import { existsSync, globSync, readdirSync, statSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";

import { CSSDOC_CONFIG_FILENAMES, type CssDocConfigFile } from "../CssDocConfigFile.ts";

/** Whether a directory is a boundary owned by a nested configuration. */
function isNestedProject(directory: string, root: string): boolean {
  return (
    directory !== root &&
    CSSDOC_CONFIG_FILENAMES.some((name) => existsSync(resolve(directory, name)))
  );
}

/** Whether default discovery should enter a directory. */
function isDiscoverableDirectory(name: string): boolean {
  return !name.startsWith(".") && !["node_modules", "dist", "build", "generated"].includes(name);
}

/** Finds CSS beneath one config without entering nested projects or generated directories. */
function discoverCss(root: string): string[] {
  const files: string[] = [];
  const visit = (directory: string): void => {
    if (isNestedProject(directory, root)) return;
    const entries = readdirSync(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const path = resolve(directory, entry.name);
      if (entry.isDirectory() && isDiscoverableDirectory(entry.name)) visit(path);
      if (entry.isFile() && entry.name.endsWith(".css")) files.push(path);
    }
  };
  visit(root);
  return files;
}

/** Validates one explicit project-relative glob. */
function validateSourceGlob(pattern: string): void {
  if (isAbsolute(pattern) || pattern.replaceAll("\\", "/").split("/").includes("..")) {
    throw new TypeError(`Source glob must be project-relative: ${JSON.stringify(pattern)}.`);
  }
}

/** Resolves a match while checking that it stays inside the project root. */
function sourceMatchPath(root: string, match: string): string {
  const path = resolve(root, match);
  const key = relative(root, path);
  if (!key || key === ".." || key.startsWith(`..${sep}`) || isAbsolute(key)) {
    throw new TypeError(`Source glob matched a path outside the project: ${match}.`);
  }
  return path;
}

/** Resolves explicit source globs without allowing source keys outside the project root. */
function matchSourceGlobs(root: string, patterns: readonly string[]): string[] {
  const files = new Set<string>();
  for (const pattern of patterns) {
    validateSourceGlob(pattern);
    for (const match of globSync(pattern, { cwd: root }).toSorted()) {
      const path = sourceMatchPath(root, match);
      if (statSync(path).isFile()) files.add(path);
    }
  }
  return [...files];
}

/**
 * Resolve a config's project sources into absolute file paths. Explicit globs retain their order,
 * with matches sorted within each glob; default discovery sorts the entire result.
 *
 * @param config - Governing configuration.
 * @returns Project source paths.
 * @throws If the configuration or a source glob is invalid.
 */
export function discoverProjectSources(config: CssDocConfigFile): string[] {
  if (config.hasErrors) throw new Error(config.getErrorSummary());
  if (config.fileNotFound) throw new Error(`Project configuration not found: ${config.filePath}`);
  const root = dirname(config.filePath);
  return config.sources === undefined
    ? discoverCss(root).toSorted()
    : matchSourceGlobs(root, config.sources);
}
