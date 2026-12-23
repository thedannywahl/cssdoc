import { globSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { compareReleases, releaseChannel } from "../release/release-version.mts";

/** Marks a documentation link maintained by the release hook. */
const MARKER = "<!-- cssdoc-docs-link -->";
/** Manifest locations for the published workspace packages. */
const WORKSPACE_MANIFESTS = [
  "packages/*/package.json",
  "emitters/*/package.json",
  "generators/*/package.json",
  "plugins/*/package.json",
  "servers/*/package.json",
  "syntaxes/*/*/package.json",
];

/** Authored documentation entry points; other packages link to their generated API. */
const DOCUMENTATION_ROUTES: Readonly<Record<string, string>> = {
  "@cssdoc/cssdoc": "guide/getting-started",
  "@cssdoc/core": "guide/getting-started",
  "@cssdoc/cli": "reference/project/cli",
  "@cssdoc/config": "guide/setup/config",
  "@cssdoc/dialects": "reference/project/config-parsing",
  "@cssdoc/embedded": "guide/write/embedded-css",
  "@cssdoc/providers": "guide/setup/providers",
  "@cssdoc/lint-core": "reference/project/lint",
  "@cssdoc/rules": "reference/project/lint",
  "@cssdoc/spec": "reference/specification/grammar",
  "@cssdoc/regex": "reference/specification/patterns",
  "@cssdoc/markdown": "guide/publish/emitters",
  "@cssdoc/html": "guide/publish/emitters",
  "@cssdoc/json": "guide/publish/emitters",
  "@cssdoc/llms": "guide/publish/emitters",
  "@cssdoc/cem": "guide/publish/generators",
  "@cssdoc/dtcg": "guide/publish/generators",
  "@cssdoc/vscode-custom-data": "guide/publish/generators",
  "@cssdoc/eslint-plugin": "guide/setup/linting",
  "@cssdoc/stylelint-plugin": "guide/setup/linting",
  "@cssdoc/typedoc": "guide/publish/publish-with-typedoc",
  "@cssdoc/language-server": "reference/project/language-server",
  "@cssdoc/codemirror": "guide/setup/syntax-highlighting",
  "@cssdoc/tmlanguage": "guide/setup/syntax-highlighting",
  "@cssdoc/grammarkdown-codemirror": "guide/setup/syntax-highlighting",
  "@cssdoc/grammarkdown-tmlanguage": "guide/setup/syntax-highlighting",
};

/** Updates release-managed documentation links in public package READMEs. */
export function syncReadmeLinks(root: string, version: string): void {
  const release = releaseChannel(version);
  const base = `https://cssdoc.dev/${release.prerelease ? "next" : release.line}/`;
  const legacy = !release.prerelease && compareReleases(version, "1.0.0") < 0;
  const updates: Array<{ path: string; text: string }> = [];
  for (const manifest of globSync(WORKSPACE_MANIFESTS, { cwd: root }).toSorted()) {
    const update = readmeLinkUpdate(root, manifest, base, legacy);
    if (update) updates.push(update);
  }
  for (const update of updates) writeFileSync(update.path, update.text);
}

/** Links prose and API documentation independently, retaining the legacy docs layout. */
function documentationLinks(name: string, base: string, legacy: boolean): string {
  if (legacy) return `[Documentation](${base}guide/packages)`;
  const links = [`[API Reference](${base}api/packages/${name}/)`];
  const route = DOCUMENTATION_ROUTES[name];
  if (route) links.unshift(`[Documentation](${base}${route})`);
  return links.join(" | ");
}

/** Reads a public package name from a managed package manifest. */
function readManagedManifestName(data: unknown, manifest: string): string | undefined {
  if (
    data === null ||
    typeof data !== "object" ||
    !("name" in data) ||
    typeof data.name !== "string"
  ) {
    throw new TypeError(`Invalid package manifest: ${manifest}`);
  }
  if ("private" in data && data.private === true) return undefined;
  return data.name;
}

/** Plans one managed link update without writing before the other inputs are checked. */
function readmeLinkUpdate(
  root: string,
  manifest: string,
  base: string,
  legacy: boolean,
): { path: string; text: string } | undefined {
  const data: unknown = JSON.parse(readFileSync(join(root, manifest), "utf8"));
  const name = readManagedManifestName(data, manifest);
  if (name === undefined) return undefined;
  const readme = join(root, dirname(manifest), "README.md");
  const text = readFileSync(readme, "utf8");
  const lines = text.split("\n");
  const index = lines.indexOf(MARKER);
  if (index === -1) throw new Error(`Missing managed documentation link in ${readme}`);
  let linkIndex = index + 1;
  while (lines[linkIndex] === "") linkIndex++;
  if (
    lines.lastIndexOf(MARKER) !== index ||
    !["Documentation", "API Reference"].some((label) =>
      lines[linkIndex]?.startsWith(`[${label}](https://cssdoc.dev/`),
    ) ||
    !lines[linkIndex]?.endsWith(")")
  ) {
    throw new Error(`Invalid managed documentation link in ${readme}`);
  }

  lines[linkIndex] = documentationLinks(name, base, legacy);
  const updated = lines.join("\n");
  return updated === text ? undefined : { path: readme, text: updated };
}
