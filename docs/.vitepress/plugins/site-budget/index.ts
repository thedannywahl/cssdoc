import { lstatSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

/** Maximum uncompressed size of the complete published site. */
const SITE_LIMIT = 200_000_000;
/** Advisory size for a generated HTML page, in bytes. */
const PAGE_GUIDELINE = 60_000;

/** Enumerate output files without following symbolic links. */
function outputFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? outputFiles(path) : [path];
  });
}

/** Measure one output file and reject non-regular entries. */
function measureFile(path: string): { path: string; bytes: number } {
  const stat = lstatSync(path);
  if (!stat.isFile()) throw new Error(`Unsupported site output entry: ${path}`);
  return { path, bytes: stat.size };
}

/** Measure the final output, including static assets and redirects. */
export function checkSiteBudget(outDir: string): {
  bytes: number;
  oversizedPages: number;
  largestPage?: { path: string; bytes: number };
} {
  const files = outputFiles(outDir).map((path) => measureFile(path));
  const bytes = files.reduce((total, file) => total + file.bytes, 0);
  const pages = files
    .filter((file) => file.path.endsWith(".html") && file.bytes > PAGE_GUIDELINE)
    .toSorted((a, b) => b.bytes - a.bytes);
  const largest = pages.at(0);
  if (bytes > SITE_LIMIT) {
    throw new Error(`Site output exceeds the ${SITE_LIMIT}-byte budget: ${bytes} bytes`);
  }
  return {
    bytes,
    oversizedPages: pages.length,
    ...(largest === undefined
      ? {}
      : { largestPage: { path: relative(outDir, largest.path), bytes: largest.bytes } }),
  };
}
