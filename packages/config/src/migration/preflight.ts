import { lstatSync, realpathSync } from "node:fs";
import { dirname } from "node:path";

import { findConfigFile } from "../discovery.ts";
import { readUtf8File } from "../read-utf8.ts";
import { legacyParents } from "./parent-review.ts";
import { resolveProjectPath } from "./state-io.ts";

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
 * Find legacy configs needed by selected configs or their sources that weren't explicitly selected.
 * The same nearest-config and extends resolution rules used by the migration runners apply.
 */
export function findUnselectedLegacyConfigs(
  root: string,
  configs: readonly string[],
  sources: readonly string[],
): string[] {
  const resolvedRoot = realpathSync(root);
  const selected = new Set(configs.map((path) => resolveProjectPath(resolvedRoot, path).relative));
  const entryPoints = new Set(
    configs.map((path) => resolveProjectPath(resolvedRoot, path).absolute),
  );
  for (const source of sources) {
    const path = resolveProjectPath(resolvedRoot, source).absolute;
    const config = findConfigFile(dirname(path));
    if (config !== undefined) entryPoints.add(config);
  }
  const missing = new Set<string>();
  for (const file of entryPoints) {
    for (const path of legacyParents(resolvedRoot, file, readUtf8File(file), true)) {
      if (!selected.has(path)) missing.add(path);
    }
  }
  return [...missing].toSorted();
}
