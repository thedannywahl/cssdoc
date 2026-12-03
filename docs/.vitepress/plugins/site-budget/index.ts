import { lstatSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

/** Maximum uncompressed size of the complete published site. */
export const SITE_LIMIT = 200_000_000;
/** Advisory size for a generated HTML page, in bytes. */
const PAGE_GUIDELINE = 60_000;

/** One measured output file, relative to the output directory. */
type SiteFile = { path: string; bytes: number };

/** Whole-site size and every HTML page over the advisory guideline, largest first. */
type SiteBudget = { bytes: number; oversizedPages: SiteFile[] };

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
export function checkSiteBudget(outDir: string): SiteBudget {
  const files = outputFiles(outDir).map((path) => measureFile(path));
  const bytes = files.reduce((total, file) => total + file.bytes, 0);
  if (bytes > SITE_LIMIT) {
    throw new Error(`Site output exceeds the ${SITE_LIMIT}-byte budget: ${bytes} bytes`);
  }
  const oversizedPages = files
    .filter((file) => file.path.endsWith(".html") && file.bytes > PAGE_GUIDELINE)
    .map((file) => ({ path: relative(outDir, file.path), bytes: file.bytes }))
    .toSorted((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path));
  return { bytes, oversizedPages };
}

/** List every oversized page, one per line, or return nothing when all pages fit. */
export function oversizedPagesWarning({ oversizedPages }: SiteBudget): string | undefined {
  if (oversizedPages.length === 0) return undefined;
  const count =
    oversizedPages.length === 1
      ? "1 HTML page exceeds"
      : `${oversizedPages.length} HTML pages exceed`;
  return [
    `${count} the ${PAGE_GUIDELINE}-byte guideline:`,
    ...oversizedPages.map(({ path, bytes }) => `  ${path} (${bytes} bytes)`),
  ].join("\n");
}
