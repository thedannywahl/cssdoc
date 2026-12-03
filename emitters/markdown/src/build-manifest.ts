import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { isPortableSourceKey } from "@cssdoc/core";
import { preflightOutputDestinations } from "@cssdoc/index/output";

/** Records only pages created by this emitter, not other files in the output directory. */
export const PAGE_MANIFEST = ".cssdoc-pages.json";

/** Loads and validates a previous generated-page manifest before modifying output. */
export function readGeneratedPages(outDir: string): string[] {
  const path = join(outDir, PAGE_MANIFEST);
  if (!existsSync(path)) return [];
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof value !== "object" ||
    value === null ||
    !("version" in value) ||
    value.version !== 1 ||
    !("pages" in value) ||
    !Array.isArray(value.pages) ||
    !value.pages.every(validPagePath)
  ) {
    throw new TypeError(`Invalid CSS page manifest: "${path}".`);
  }
  preflightOutputDestinations([], outDir, "md", undefined, value.pages);
  return value.pages;
}

/** Requires relative Markdown pages without allowing the reserved index. */
function validPagePath(value: unknown): value is string {
  return isPortableSourceKey(value) && value.endsWith(".md") && value.toLowerCase() !== "index.md";
}

/** Removes only stale pages recorded by the preceding successful build. */
export function writeGeneratedPages(
  outDir: string,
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
    join(outDir, PAGE_MANIFEST),
    `${JSON.stringify({ version: 1, pages: current }, null, 2)}\n`,
  );
}
