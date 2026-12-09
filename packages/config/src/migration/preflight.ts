import { lstatSync, realpathSync } from "node:fs";
import { dirname } from "node:path";
import process from "node:process";

import { findConfigFile } from "../discovery.ts";
import { readUtf8File } from "../read-utf8.ts";
import { inspectConfigGraph } from "./parent-review.ts";
import { resolveProjectPath } from "./state-io.ts";

/** Normalize path comparisons on case-insensitive Windows filesystems. */
function pathKey(path: string): string {
  return process.platform === "win32" ? path.toLowerCase() : path;
}

/** Retain a stable hash for each unselected config even when multiple graphs share it. */
function addDependency(
  dependencies: Map<string, string>,
  selected: ReadonlySet<string>,
  dependency: { path: string; sha256: string },
): void {
  if (selected.has(pathKey(dependency.path))) return;
  const previous = dependencies.get(dependency.path);
  if (previous !== undefined && previous !== dependency.sha256) {
    throw new Error(`Config changed during migration preflight: ${dependency.path}.`);
  }
  dependencies.set(dependency.path, dependency.sha256);
}

/** Add each source's nearest governing config to the graph entry points. */
function addSourceConfigs(root: string, sources: readonly string[], entries: Set<string>): void {
  for (const source of sources) {
    const path = resolveProjectPath(root, source).absolute;
    const config = findConfigFile(dirname(path));
    if (config !== undefined) entries.add(config);
  }
}

/**
 * Validate and normalize a project-relative migration path without writing to disk.
 * The final path may not exist; callers must check the type of input they require.
 *
 * @param root - Project root, resolved to its real path before validation.
 * @param value - Project-relative POSIX path.
 * @param allowMissingParents - Permit missing parents when validating a glob's literal prefix.
 * @returns Absolute and normalized project-relative paths.
 * @throws If the root or any path component is unsafe.
 */
export function resolveMigrationProjectPath(
  root: string,
  value: string,
  allowMissingParents = false,
): { absolute: string; relative: string } {
  const resolvedRoot = realpathSync(root);
  if (!lstatSync(resolvedRoot).isDirectory()) {
    throw new TypeError("Migration root must be a directory.");
  }
  return resolveProjectPath(resolvedRoot, value, allowMissingParents);
}

/**
 * Find unselected legacy configs and hash unselected governing configs without writing.
 * The same nearest-config and extends resolution rules used by the migration runners apply.
 */
export function inspectMigrationConfigCoverage(
  root: string,
  configs: readonly string[],
  sources: readonly string[],
): { legacy: string[]; dependencies: Array<{ path: string; sha256: string }> } {
  const resolvedRoot = realpathSync(root);
  const selectedPaths = configs.map((path) => resolveProjectPath(resolvedRoot, path));
  const selected = new Set(selectedPaths.map(({ relative }) => pathKey(relative)));
  const selectedAbsolute = new Set(selectedPaths.map(({ absolute }) => pathKey(absolute)));
  const entryPoints = new Set(selectedPaths.map(({ absolute }) => absolute));
  addSourceConfigs(resolvedRoot, sources, entryPoints);
  const missing = new Set<string>();
  const dependencies = new Map<string, string>();
  for (const file of entryPoints) {
    const graph = inspectConfigGraph(resolvedRoot, file, readUtf8File(file), true);
    for (const path of graph.legacy) {
      if (!selected.has(pathKey(path))) missing.add(path);
    }
    for (const dependency of graph.dependencies) {
      addDependency(dependencies, selectedAbsolute, dependency);
    }
  }
  return {
    legacy: [...missing].toSorted(),
    dependencies: [...dependencies]
      .map(([path, sha256]) => ({ path, sha256 }))
      .toSorted((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
  };
}

/**
 * Find legacy configs needed by selected configs or their sources that weren't explicitly selected.
 */
export function findUnselectedLegacyConfigs(
  root: string,
  configs: readonly string[],
  sources: readonly string[],
): string[] {
  return inspectMigrationConfigCoverage(root, configs, sources).legacy;
}
