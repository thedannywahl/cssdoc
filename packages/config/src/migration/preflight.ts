import { lstatSync, realpathSync } from "node:fs";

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
