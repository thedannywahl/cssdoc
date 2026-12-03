import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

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
  packages: "/api/packages",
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

/** Emit each redirect under the version and, for current, the root. */
function writeVersionRedirects(
  outDir: string,
  base: string,
  version: { key: string; source: string; latest: boolean },
): void {
  for (const [oldName, destination] of Object.entries(guideRedirects)) {
    if (oldName === "playground" && !existsSync(join(version.source, "playground.md"))) continue;
    const target = `${base}${version.key}${destination}`;
    const html =
      `<!doctype html>\n<meta http-equiv="refresh" content="0; url=${target}">\n` +
      `<link rel="canonical" href="https://cssdoc.dev${target}">\n` +
      `<title>Documentation moved</title>\n<a href="${target}">Continue to the documentation</a>\n`;
    for (const prefix of version.latest ? [version.key, ""] : [version.key]) {
      const file = join(outDir, prefix, "guide", `${oldName}.html`);
      writeRedirect(file, html);
    }
  }
}

/** Avoid replacing a real documentation page. */
function writeRedirect(file: string, html: string): void {
  if (existsSync(file)) throw new Error(`Refusing to overwrite documentation page: ${file}`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
