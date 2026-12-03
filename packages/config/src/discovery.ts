import { existsSync } from "node:fs";
import { dirname, parse as parsePath, resolve } from "node:path";

/**
 * The conventional file names loaders look for, in preference order. Both are parsed the same way
 * (JSON with comments); `.jsonc` just makes the comments explicit.
 */
export const CSSDOC_CONFIG_FILENAMES = ["cssdoc.json", "cssdoc.jsonc"] as const;

/** The primary config file name (`cssdoc.json`). See {@link CSSDOC_CONFIG_FILENAMES} for all names. */
export const CSSDOC_CONFIG_FILENAME: string = CSSDOC_CONFIG_FILENAMES[0];

/** Finds the nearest configuration path without loading its contents. */
export function findConfigFile(folderPath: string): string | undefined {
  let current = resolve(folderPath);
  const { root } = parsePath(current);
  for (;;) {
    for (const name of CSSDOC_CONFIG_FILENAMES) {
      const candidate = resolve(current, name);
      if (existsSync(candidate)) return candidate;
    }
    if (current === root) return undefined;
    current = dirname(current);
  }
}
