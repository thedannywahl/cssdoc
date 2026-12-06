import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { type } from "arktype";

import { CSSDOC_MODEL_SCHEMA_VERSION } from "../../packages/core/src/model-version.ts";
import { assertReleaseModelVersion } from "../check-model-release.mts";
import { writeReleaseChannel } from "../release-channel.mts";
import { releaseChannel } from "../release-version.mts";
import { syncReadmeLinks } from "../sync-readme-links.mts";
import { syncRuleDocsUrl } from "../sync-rule-docs-url.mts";
import { syncSchemaId } from "../sync-schema.mts";
import { syncVsCodeVersion } from "../sync-vscode-version.mts";
import { syncZedVersion } from "../sync-zed-version.mts";
import { ReleasePreparationMode, versionWithChangesets } from "../version-changesets.mts";
import { renderReleaseNotes, writeRootReleaseNotes } from "./release-notes.mts";

/** Local recovery state contains no credentials and isn't a publication manifest. */
const PreparationState = type({
  baseSha: "string.hex == 40",
  mode: "'rc' | 'stable'",
  status: "'running' | 'complete' | 'failed'",
  "version?": "string.semver",
  "fingerprint?": "string.hex == 64",
});

/** Run Git with argument arrays and preserve failures. */
function git(root: string, args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}

/** Keep recovery metadata in a regular repository-owned output directory. */
function statePath(root: string): string {
  const output = join(root, ".release-artifacts");
  mkdirSync(output, { recursive: true });
  if (!lstatSync(output).isDirectory()) throw new Error("Unsafe preparation output directory.");
  const path = join(output, "preparation.json");
  const state = lstatSync(path, { throwIfNoEntry: false });
  if (state && !state.isFile()) throw new Error("Unsafe preparation state file.");
  return path;
}

/** Detect edits to either tracked output or newly generated release files before resuming. */
function preparationFingerprint(root: string): string {
  const hash = createHash("sha256").update(git(root, ["diff", "--binary", "HEAD"]));
  const paths = git(root, ["ls-files", "--others", "--exclude-standard", "-z"])
    .split("\0")
    .filter(Boolean)
    .sort();
  for (const path of paths) {
    const file = join(root, path);
    if (!lstatSync(file).isFile()) {
      throw new Error(`Preparation output isn't a regular file: ${path}`);
    }
    hash.update(`${path}\0`).update(readFileSync(file));
  }
  return hash.digest("hex");
}

/** Resume only an unchanged completed preparation; retain failed checkouts for diagnosis. */
function completedPreparation(
  root: string,
  path: string,
  baseSha: string,
  mode: typeof ReleasePreparationMode.infer,
): string | undefined {
  if (!existsSync(path)) return undefined;
  const state = PreparationState.assert(JSON.parse(readFileSync(path, "utf8")));
  if (state.baseSha !== baseSha) return undefined;
  if (state.mode !== mode || state.status !== "complete") {
    throw new Error(
      `Preparation didn't complete. Use a fresh clean checkout of ${baseSha}; no changes were discarded.`,
    );
  }
  if (!state.version || state.fingerprint !== preparationFingerprint(root)) {
    throw new Error("Prepared output changed; refusing to overwrite or consume another release.");
  }
  return state.version;
}

/** Reuse release-owned helpers after Changesets has assigned the synchronized public version. */
async function synchronizeRelease(root: string, version: string): Promise<void> {
  syncRuleDocsUrl(root, version);
  syncSchemaId(root, version);
  execFileSync(process.execPath, [join(root, "scripts/sync-model-schema.mts")], {
    cwd: root,
    stdio: "inherit",
  });
  syncZedVersion(root, true);
  writeReleaseChannel(root, version);
  const { syncDocsVersion } = await import("../sync-docs-version.mts");
  await syncDocsVersion(root, version);
  syncReadmeLinks(root, version);
  syncVsCodeVersion(root);
  execFileSync("vp", ["install", "--lockfile-only", "--ignore-scripts"], {
    cwd: root,
    stdio: "inherit",
  });
}

/** Prepare deterministic version/snapshot changes, never test, tag, push, or publish. */
export async function prepareRelease(
  root: string,
  mode: typeof ReleasePreparationMode.infer,
): Promise<string> {
  ReleasePreparationMode.assert(mode);
  const branch = git(root, ["branch", "--show-current"]).trim();
  if (!["release/1.0", "changeset-release/release-1.0"].includes(branch)) {
    throw new Error("Prepare releases on release/1.0 or its generated version branch.");
  }
  const baseSha = git(root, ["rev-parse", "--verify", "HEAD^{commit}"]).trim();
  const path = statePath(root);
  const completed = completedPreparation(root, path, baseSha, mode);
  if (completed) return completed;
  if (git(root, ["status", "--porcelain", "--untracked-files=all"]).trim()) {
    throw new Error("Preparation requires a clean checkout; no changes were discarded.");
  }
  writeFileSync(path, JSON.stringify({ baseSha, mode, status: "running" }));
  try {
    let summary = "";
    const version = await versionWithChangesets(root, mode, async (plan, proposed) => {
      if (releaseChannel(proposed).line !== "1.0") {
        throw new Error("Proposed release doesn't belong to release/1.0.");
      }
      assertReleaseModelVersion(proposed, CSSDOC_MODEL_SCHEMA_VERSION);
      summary = await renderReleaseNotes(plan);
    });
    await synchronizeRelease(root, version);
    writeRootReleaseNotes(root, version, summary);
    writeFileSync(
      path,
      JSON.stringify({
        baseSha,
        mode,
        status: "complete",
        version,
        fingerprint: preparationFingerprint(root),
      }),
    );
    return version;
  } catch (error) {
    writeFileSync(path, JSON.stringify({ baseSha, mode, status: "failed" }));
    throw new Error(
      `Release preparation failed. Use a fresh clean checkout of ${baseSha}; partial output was retained.`,
      { cause: error },
    );
  }
}

if (import.meta.main) {
  await prepareRelease(process.cwd(), ReleasePreparationMode.assert(process.argv[2]));
}
