/** @module \@cssdoc/index/output */
import { existsSync, lstatSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

import {
  isPortableSourceKey,
  isReservedOutputName,
  isValidOutputDestination,
  resolveEntryDestination,
  type CssDocEntry,
} from "@cssdoc/core";

/** Reject an existing non-directory or a symlink inside the output tree. */
function validateParent(outDir: string, parent: string): void {
  const fromRoot = relative(resolve(outDir), resolve(parent));
  const info = lstatSync(parent, { throwIfNoEntry: false });
  if (!info) return;
  if (fromRoot && fromRoot !== ".." && !fromRoot.startsWith(`..${sep}`) && info.isSymbolicLink()) {
    throw new TypeError(`CSS output parent is a symbolic link: "${parent}".`);
  }
  if (!statSync(parent).isDirectory()) {
    throw new TypeError(`CSS output parent is not a directory: "${parent}".`);
  }
}

/** Validate an output path before any files are written. */
function validateOutputPath(outDir: string, page: string): void {
  const pathFromRoot = relative(resolve(outDir), resolve(page));
  if (
    pathFromRoot === "" ||
    pathFromRoot === ".." ||
    pathFromRoot.startsWith(`..${sep}`) ||
    isAbsolute(pathFromRoot)
  ) {
    throw new TypeError(`CSS output destination escapes the output directory: "${page}".`);
  }
  for (let parent = dirname(page); parent !== dirname(parent); parent = dirname(parent)) {
    validateParent(outDir, parent);
  }
  const info = lstatSync(page, { throwIfNoEntry: false });
  if (info && !info.isFile()) {
    throw new TypeError(`CSS output path is not a file: "${page}".`);
  }
}

/** Reject nonportable slugs even when no current record selects them. */
function validateDestinations(destinations: Readonly<Record<string, string>> | undefined): void {
  for (const [reference, destination] of Object.entries(destinations ?? {})) {
    if (!isValidOutputDestination(destination)) {
      throw new TypeError(
        `Invalid output destination ${JSON.stringify(destination)} for ${JSON.stringify(reference)}; use lowercase, hyphenated, extensionless path segments.`,
      );
    }
  }
}

/** Reject derived Windows device names before any output is written. */
function validateRecordDestination(entry: CssDocEntry, destination: string): void {
  if (destination.split("/").some((segment) => isReservedOutputName(segment))) {
    throw new TypeError(
      `Invalid output destination "${destination}" for ${entry.kind}:${entry.name}; configure a portable destination.`,
    );
  }
}

/** Reject output files that would need to act as directories. */
function validatePathHierarchy(paths: ReadonlyMap<string, string>): void {
  for (const [path, owner] of paths) {
    let parent = dirname(path);
    while (parent !== dirname(parent)) {
      const previous = paths.get(parent);
      if (previous !== undefined) {
        throw new TypeError(
          `CSS output destination collision: ${previous} is a parent of ${owner}. Configure distinct destinations for these records.`,
        );
      }
      parent = dirname(parent);
    }
  }
}

/** Preflight record and reserved paths before writing an emitter's output. */
export function preflightOutputDestinations(
  entries: readonly CssDocEntry[],
  outDir: string,
  extension: string,
  destinations: Readonly<Record<string, string>> | undefined,
  reserved: readonly string[],
  directory = "",
): void {
  const paths = new Map<string, string>();
  const register = (path: string, owner: string) => {
    const key = resolve(path).normalize("NFC").toLowerCase();
    const previous = paths.get(key);
    if (previous !== undefined) {
      throw new TypeError(
        `CSS output destination collision: ${previous} and ${owner} both resolve to "${path}". Configure distinct destinations for these records.`,
      );
    }
    paths.set(key, owner);
    validateOutputPath(outDir, path);
  };
  for (const path of reserved) register(join(outDir, path), `reserved path "${path}"`);
  validateParent(outDir, join(outDir, directory));
  for (const entry of entries) {
    const destination = resolveEntryDestination(entry, destinations);
    if (!isValidOutputDestination(destination)) {
      throw new TypeError(
        `Invalid output destination "${destination}" for ${entry.kind}:${entry.name}; configure a portable destination.`,
      );
    }
    validateRecordDestination(entry, destination);
    const path = join(outDir, directory, `${destination}.${extension}`);
    if (directory) validateOutputPath(join(outDir, directory), path);
    register(path, `${entry.kind}:${entry.name} (${entry.source?.file ?? "source unavailable"})`);
  }
  validatePathHierarchy(paths);
  validateDestinations(destinations);
}

/** Loads and preflights the paths owned by an emitter's previous build. */
export function readGeneratedPages(
  outDir: string,
  manifest: string,
  extension: string,
  accepts: (path: string) => boolean,
): string[] {
  const path = join(outDir, manifest);
  if (!existsSync(path)) return [];
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof value !== "object" ||
    value === null ||
    !("version" in value) ||
    value.version !== 1 ||
    !("pages" in value) ||
    !Array.isArray(value.pages)
  ) {
    throw new TypeError(`Invalid CSS page manifest: "${path}".`);
  }
  const pages: unknown[] = value.pages;
  if (!pages.every((page): page is string => isPortableSourceKey(page) && accepts(page))) {
    throw new TypeError(`Invalid CSS page manifest: "${path}".`);
  }
  preflightOutputDestinations([], outDir, extension, undefined, pages);
  return pages;
}

/** Removes stale owned pages and records the successful build's output. */
export function writeGeneratedPages(
  outDir: string,
  manifest: string,
  previous: readonly string[],
  current: readonly string[],
  reserved: readonly string[],
): void {
  const retained = new Set(
    [...current, ...reserved].map((path) => path.normalize("NFC").toLowerCase()),
  );
  for (const path of previous) {
    if (!retained.has(path.normalize("NFC").toLowerCase())) {
      rmSync(join(outDir, path), { force: true });
    }
  }
  writeFileSync(
    join(outDir, manifest),
    `${JSON.stringify({ version: 1, pages: current }, null, 2)}\n`,
  );
}
