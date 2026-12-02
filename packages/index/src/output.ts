import { lstatSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

import { isValidOutputDestination, resolveEntryDestination, type CssDocEntry } from "@cssdoc/core";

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
        `CSS output destination collision: "${previous}" and "${owner}" both resolve to "${path}".`,
      );
    }
    paths.set(key, owner);
    validateOutputPath(outDir, path);
  };
  for (const path of reserved) register(join(outDir, path), path);
  validateParent(outDir, join(outDir, directory));
  for (const entry of entries) {
    const path = join(
      outDir,
      directory,
      `${resolveEntryDestination(entry, destinations)}.${extension}`,
    );
    if (directory) validateOutputPath(join(outDir, directory), path);
    register(path, entry.name);
  }
  for (const [path, owner] of paths) {
    let parent = dirname(path);
    while (parent !== dirname(parent)) {
      const previous = paths.get(parent);
      if (previous !== undefined) {
        throw new TypeError(
          `CSS output destination collision: "${previous}" is a parent of "${owner}".`,
        );
      }
      parent = dirname(parent);
    }
  }
  validateDestinations(destinations);
}
