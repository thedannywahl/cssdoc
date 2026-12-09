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

/** Updates release-managed documentation links in public package READMEs. */
export function syncReadmeLinks(root: string, version: string): void {
  const release = releaseChannel(version);
  const catalog = compareReleases(version, "1.0.0") < 0 ? "guide/packages" : "api/";
  const url = release.prerelease
    ? "https://cssdoc.dev/next/"
    : `https://cssdoc.dev/${release.line}/${catalog}`;
  const updates: Array<{ path: string; text: string }> = [];
  for (const manifest of globSync(WORKSPACE_MANIFESTS, { cwd: root }).toSorted()) {
    const update = readmeLinkUpdate(root, manifest, url);
    if (update) updates.push(update);
  }
  for (const update of updates) writeFileSync(update.path, update.text);
}

/** Plans one managed link update without writing before the other inputs are checked. */
function readmeLinkUpdate(
  root: string,
  manifest: string,
  url: string,
): { path: string; text: string } | undefined {
  const data: unknown = JSON.parse(readFileSync(join(root, manifest), "utf8"));
  if (
    data === null ||
    typeof data !== "object" ||
    !("name" in data) ||
    typeof data.name !== "string"
  ) {
    throw new TypeError(`Invalid package manifest: ${manifest}`);
  }
  if ("private" in data && data.private === true) return undefined;
  const readme = join(root, dirname(manifest), "README.md");
  const text = readFileSync(readme, "utf8");
  const lines = text.split("\n");
  const index = lines.indexOf(MARKER);
  if (index === -1) throw new Error(`Missing managed documentation link in ${readme}`);
  let linkIndex = index + 1;
  while (lines[linkIndex] === "") linkIndex++;
  if (
    lines.lastIndexOf(MARKER) !== index ||
    !lines[linkIndex]?.startsWith("[Documentation](https://cssdoc.dev/") ||
    !lines[linkIndex]?.endsWith(")")
  ) {
    throw new Error(`Invalid managed documentation link in ${readme}`);
  }
  lines[linkIndex] = `[Documentation](${url})`;
  const updated = lines.join("\n");
  return updated === text ? undefined : { path: readme, text: updated };
}
