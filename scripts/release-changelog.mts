/**
 * bumpp `--execute` hook: regenerate the changelog with the freshly-bumped version as the section
 * heading. Runs after bumpp writes the new version into the `package.json` files but before it
 * creates the release commit and tag.
 *
 * Passing the version to `changelogen` as `-r <version>` is the whole point: without it, changelogen
 * titles the section from the git range — and since the new tag doesn't exist yet, that resolves to
 * `v<last>...main` (e.g. `v0.2.0...main`). With `-r`, the heading is `## v<version>` and the compare
 * link is the clean `v<last>...v<version>`. Mirrors the coe-mcp release scheme.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { writeReleaseChannel } from "./release-channel.mts";
import { syncDocsVersion } from "./sync-docs-version.mts";
import { syncReadmeLinks } from "./sync-readme-links.mts";
import { syncRuleDocsUrl } from "./sync-rule-docs-url.mts";
import { syncVsCodeVersion } from "./sync-vscode-version.mts";
import { syncZedVersion } from "./sync-zed-version.mts";

/** Parsed root package manifest. */
const pkg: unknown = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
/** Release version from the root package manifest, when present. */
const version = isRecord(pkg) ? pkg.version : undefined;
if (typeof version === "string" && version.length > 0) {
  syncRuleDocsUrl(fileURLToPath(new URL("..", import.meta.url)), version);
  syncZedVersion(fileURLToPath(new URL("..", import.meta.url)), true);
  writeReleaseChannel(fileURLToPath(new URL("..", import.meta.url)), version, process.argv[2]);
  await syncDocsVersion(fileURLToPath(new URL("..", import.meta.url)), version, process.argv[2]);
  syncReadmeLinks(fileURLToPath(new URL("..", import.meta.url)), version);
  syncVsCodeVersion(fileURLToPath(new URL("..", import.meta.url)));

  // `--output` (no filename) writes CHANGELOG.md; `-r` sets the release version for the heading.
  execFileSync("changelogen", ["--output", "-r", version], { stdio: "inherit" });
} else {
  console.error("release-changelog: could not read version from package.json");
  process.exitCode = 1;
}

/**
 * Validate that a value is a non-array object.
 *
 * @param value - Value to inspect.
 * @returns Whether the value is a string-keyed object.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
