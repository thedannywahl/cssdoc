import { globSync, statSync } from "node:fs";

import { resolveMigrationProjectPath } from "@cssdoc/config/migrate";

/** Project directories whose contents aren't source inputs for migration. */
const EXCLUDED_DIRECTORIES = new Set([
  ".git",
  ".hg",
  ".svn",
  "node_modules",
  "dist",
  "build",
  "coverage",
  "generated",
]);

/** Reject unsafe glob syntax before handing it to the filesystem walker. */
function validatePattern(root: string, input: string): string {
  const pattern = input.replaceAll("\\", "/");
  if (
    pattern
      .split("/")
      .some(
        (part) =>
          part.includes("..") &&
          ["*", "?", "{", "}", "[", "]", "(", ")", "!"].some((c) => part.includes(c)),
      )
  ) {
    throw new TypeError(`Ambiguous traversal in source glob: ${JSON.stringify(input)}.`);
  }
  resolveMigrationProjectPath(root, pattern, true);
  return pattern;
}

/** Avoid dependency, VCS, and generated output directories in explicit source selection. */
function excluded(path: string): boolean {
  return path
    .replaceAll("\\", "/")
    .split("/")
    .some((part) => EXCLUDED_DIRECTORIES.has(part));
}

/**
 * Expand explicit project-relative source globs into sorted, unique safe CSS paths.
 * Every supplied pattern must match at least one regular CSS file.
 */
export function selectMigrationSources(root: string, inputs: readonly string[]): string[] {
  const selected = new Set<string>();
  for (const input of inputs) {
    const pattern = validatePattern(root, input);
    const matches = globSync(pattern, { cwd: root, exclude: excluded });
    const files = matches
      .filter((match) => !excluded(match))
      .map((match) => resolveMigrationProjectPath(root, match.replaceAll("\\", "/")))
      .filter(({ absolute, relative }) => relative.endsWith(".css") && statSync(absolute).isFile());
    if (files.length === 0) throw new Error(`Source glob matched no CSS files: ${input}.`);
    for (const { relative } of files) selected.add(relative);
  }
  return [...selected].toSorted();
}

/** Revalidate frozen source paths without interpreting file names as glob patterns. */
export function validateFrozenMigrationSources(root: string, inputs: readonly string[]): string[] {
  const selected = new Set<string>();
  for (const input of inputs) {
    const path = resolveMigrationProjectPath(root, input);
    if (
      excluded(path.relative) ||
      !path.relative.endsWith(".css") ||
      !statSync(path.absolute).isFile()
    ) {
      throw new TypeError(`Invalid saved source input: ${input}.`);
    }
    selected.add(path.relative);
  }
  return [...selected].toSorted();
}

/** Validate, normalize, and deduplicate explicit config paths before any migration begins. */
export function selectMigrationConfigs(root: string, inputs: readonly string[]): string[] {
  const selected = new Set<string>();
  for (const input of inputs) {
    const path = resolveMigrationProjectPath(root, input.replaceAll("\\", "/"));
    if (!statSync(path.absolute).isFile()) {
      throw new TypeError(`Config input isn't a regular file: ${input}.`);
    }
    selected.add(path.relative);
  }
  return [...selected].toSorted();
}
