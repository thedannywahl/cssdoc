import {
  readGeneratedPages as readManifest,
  writeGeneratedPages as writeManifest,
} from "@cssdoc/index/output";

/** Records only pages created by this emitter, not other files in the output directory. */
export const PAGE_MANIFEST = ".cssdoc-pages.json";

/** Loads and validates a previous generated-page manifest before modifying output. */
export function readGeneratedPages(outDir: string): string[] {
  return readManifest(outDir, PAGE_MANIFEST, "md", validPagePath);
}

/** Requires relative Markdown pages without allowing the reserved index. */
function validPagePath(value: string): boolean {
  return value.endsWith(".md") && value.toLowerCase() !== "index.md";
}

/** Removes only stale pages recorded by the preceding successful build. */
export function writeGeneratedPages(
  outDir: string,
  previous: readonly string[],
  current: readonly string[],
  reserved: readonly string[],
): void {
  writeManifest(outDir, PAGE_MANIFEST, previous, current, reserved);
}
