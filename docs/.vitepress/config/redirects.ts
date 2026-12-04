import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

/** Replacements for the flat guide routes used before the 1.0 layout. */
export const guideRedirects: Readonly<Record<string, string>> = {
  introduction: "/guide/",
  authoring: "/guide/write/authoring",
  "variants-and-states": "/guide/write/variants-and-states",
  layouts: "/guide/write/layouts",
  "embedded-css": "/guide/write/embedded-css",
  emitters: "/guide/publish/emitters",
  "publish-with-typedoc": "/guide/publish/publish-with-typedoc",
  generators: "/guide/publish/generators",
  config: "/guide/setup/config",
  linting: "/guide/setup/linting",
  editor: "/guide/setup/editor",
  reference: "/reference/",
  "doc-comment-tags": "/reference/authoring/doc-comment-tags",
  "selectors-and-structure": "/reference/authoring/selectors-and-structure",
  "config-reference": "/reference/project/config",
  "lint-reference": "/reference/project/lint",
  "language-server-reference": "/reference/project/language-server",
  "embedded-css-support": "/reference/project/embedded-css-support",
  grammar: "/reference/specification/grammar",
  patterns: "/reference/specification/patterns",
  packages: "/api/",
  "syntax-highlighting": "/api/syntax-highlighting",
  playground: "/playground",
  "core-api": "/api/packages/@cssdoc/core/",
  "index-reference": "/api/packages/@cssdoc/index/",
  "regex-contributing": "/reference/specification/patterns",
};

/** Writes redirects only for versions using the new layout, never over existing pages. */
export function writeGuideRedirects(
  outDir: string,
  base: string,
  versions: ReadonlyArray<{ key: string; source: string; latest: boolean }>,
): void {
  for (const version of versions) {
    if (!existsSync(join(version.source, "guide/write/authoring.md"))) continue;
    writeVersionRedirects(outDir, base, version);
  }
}

/** Generated API pages, relative to a version's source tree. */
const apiPackages = "api/packages/@cssdoc";

/** Builds a page that sends readers to a moved route. */
function redirectPage(target: string): string {
  return (
    `<!doctype html>\n<meta http-equiv="refresh" content="0; url=${target}">\n` +
    `<link rel="canonical" href="https://cssdoc.dev${target}">\n` +
    `<title>Documentation moved</title>\n<a href="${target}">Continue to the documentation</a>\n`
  );
}

/** Lists generated API pages as routes relative to the package directory. */
function apiRoutes(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) =>
      relative(directory, join(entry.parentPath, entry.name)).split(sep).join("/").slice(0, -3),
    )
    .toSorted();
}

/**
 * Maps a generated API route to the old pages that served it. The 1.0 layout published the API
 * under `/reference/@cssdoc/`, and rendered `@cssdoc/regex` at its source path.
 */
function oldApiPages(route: string): string[] {
  const pages = [`reference/@cssdoc/${route}.html`];
  if (route.startsWith("regex/")) {
    pages.push(`reference/packages/regex/src/${route.slice("regex/".length)}.html`);
  }
  return pages;
}

/** Emit each redirect under the version and, for current, the root. */
function writeVersionRedirects(
  outDir: string,
  base: string,
  version: { key: string; source: string; latest: boolean },
): void {
  const prefixes = version.latest ? [version.key, ""] : [version.key];
  for (const [oldName, destination] of Object.entries(guideRedirects)) {
    if (oldName === "playground" && !existsSync(join(version.source, "playground.md"))) continue;
    const html = redirectPage(`${base}${version.key}${destination}`);
    for (const prefix of prefixes) {
      writeRedirect(join(outDir, prefix, "guide", `${oldName}.html`), html);
    }
  }
  writeApiRedirects(outDir, base, version, prefixes);
}

/** Redirect old API routes for each published version prefix. */
function writeApiRedirects(
  outDir: string,
  base: string,
  version: { key: string; source: string },
  prefixes: string[],
): void {
  for (const route of apiRoutes(join(version.source, apiPackages))) {
    const destination = route.endsWith("/index") ? route.slice(0, -"index".length) : route;
    const html = redirectPage(`${base}${version.key}/${apiPackages}/${destination}`);
    for (const page of oldApiPages(route)) {
      for (const prefix of prefixes) writeRedirect(join(outDir, prefix, page), html);
    }
  }
}

/** Avoid replacing a real documentation page. */
function writeRedirect(file: string, html: string): void {
  if (existsSync(file)) throw new Error(`Refusing to overwrite documentation page: ${file}`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
