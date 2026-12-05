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
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { CSSDOC_MODEL_SCHEMA_VERSION } from "../packages/core/src/model-version.ts";
import { assertReleaseModelVersion } from "./check-model-release.mts";
import { writeReleaseChannel } from "./release-channel.mts";
import { syncReadmeLinks } from "./sync-readme-links.mts";
import { syncRuleDocsUrl } from "./sync-rule-docs-url.mts";
import { syncSchemaId } from "./sync-schema.mts";
import { syncVsCodeVersion } from "./sync-vscode-version.mts";
import { syncZedVersion } from "./sync-zed-version.mts";

/** Parsed root package manifest. */
const pkg: unknown = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
/** Release version from the root package manifest, when present. */
const version = isRecord(pkg) ? pkg.version : undefined;
if (typeof version === "string" && version.length > 0) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  try {
    await prepareRelease(root, version, process.argv[2]);
  } catch (error) {
    console.error(recoveryMessage(version));
    throw error;
  }
} else {
  console.error("release-changelog: could not read version from package.json");
  process.exitCode = 1;
}

/** Writes every release-owned artifact, then prepends the changelog section. */
async function prepareRelease(root: string, release: string, npmTag?: string): Promise<void> {
  assertReleaseModelVersion(release, CSSDOC_MODEL_SCHEMA_VERSION);
  syncRuleDocsUrl(root, release);
  syncSchemaId(root, release);
  execFileSync(process.execPath, [join(root, "scripts/sync-model-schema.mts")], {
    cwd: root,
    stdio: "inherit",
  });
  syncZedVersion(root, true);
  writeReleaseChannel(root, release, npmTag);
  const { syncDocsVersion } = await import("./sync-docs-version.mts");
  await syncDocsVersion(root, release, npmTag);
  syncReadmeLinks(root, release);
  syncVsCodeVersion(root);

  execFileSync("vp", ["run", "build"], { cwd: root, stdio: "inherit" });
  execFileSync("vp", ["run", "test"], { cwd: root, stdio: "inherit" });

  // `--output` (no filename) writes CHANGELOG.md; `-r` sets the release version for the heading.
  execFileSync("changelogen", ["--output", "-r", release], { stdio: "inherit" });
}

/**
 * The hook isn't atomic: once the docs step registers a release and captures its artifacts, rerunning
 * it refuses to overwrite them. bumpp also leaves the bumped versions in place. A retry therefore
 * starts from the pre-release tree. Release from a clean tree so restoring it discards nothing else.
 */
function recoveryMessage(release: string): string {
  return [
    `release-changelog: preparing v${release} failed after changing release-owned files.`,
    "To retry, discard the partial release (bumpp didn't commit or tag it) and rerun `vp run release`:",
    "  git restore --source=HEAD --staged --worktree -- .",
    `  git clean -fd -- docs/releases/${release} docs/current docs/archive release-channel.json`,
  ].join("\n");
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
