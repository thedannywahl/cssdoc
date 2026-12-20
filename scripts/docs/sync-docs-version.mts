import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { docsAuthoringSource } from "../../docs/.vitepress/versions/authoring-source.ts";
import { parseDocsVersions } from "../../docs/.vitepress/versions/version-registry.ts";
import { promoteDocsAuthoring, startDocsPreview } from "../../docs/scripts/authoring-source.mts";
import {
  restoreArchivedPlayground,
  retireArchivedPlayground,
} from "../../docs/scripts/retire-archived-playground.mts";
import { cssDocSchema } from "../../packages/core/src/generated/model-schema.ts";
import { previewReleaseChannel } from "../release/release-channel.mts";
import {
  advanceDocsVersion,
  compareReleases,
  docsReleaseEntry,
  releaseChannel,
} from "../release/release-version.mts";
import { writeSnapshotProvenance } from "./docs-snapshot-hash.mts";

/** Retained whenever a release rewrites the registry. */
const REGISTRY_HEADER =
  "// Release-managed file. Do not edit manually; the release hook updates this registry.\n";

/** Plans and writes a release registry update after capturing its immutable artifacts. */
export async function syncDocsVersion(
  root: string,
  version: string,
  npmTag?: string,
  resume = false,
): Promise<void> {
  const channel = releaseChannel(version, npmTag);
  const registry = join(root, "docs/.vitepress/versions/versions.jsonc");
  const state = parseDocsVersions(readFileSync(registry, "utf8"));
  const releases = join(root, "docs/releases");
  const target = join(releases, version);
  const schemas = {
    cssdoc: readFileSync(join(root, "packages/config/cssdoc.schema.json"), "utf8"),
    cssdocignore: readFileSync(join(root, "packages/config/cssdocignore.schema.json"), "utf8"),
    model: `${JSON.stringify(cssDocSchema, null, 2)}\n`,
  };
  if (resume) {
    assertPreparedResume(root, state, version, npmTag);
    verifySnapshot(target, schemas, !channel.prerelease);
    return;
  }
  const { next, preparedPreview } = prepareDocsRelease(root, state, version, npmTag);
  const stable = !channel.prerelease;
  const key = stable ? next.latest : next.next!;
  const registrySource = execFileSync("vp", ["fmt", "--stdin-filepath", registry], {
    cwd: root,
    input: `${REGISTRY_HEADER}${JSON.stringify(next, null, 2)}\n`,
    encoding: "utf8",
  });
  const docsStaging = mkdtempSync(join(root, "docs/.snapshot-"));
  const stagedDocs = stable ? join(docsStaging, "current") : undefined;
  let capturedStable = false;
  let registryCommitted = false;
  const writeRegistry = () => {
    const file = join(docsStaging, "versions.jsonc");
    writeFileSync(file, registrySource);
    if (stable && next.next === undefined) {
      promoteDocsAuthoring(root, () => renameSync(file, registry));
    } else renameSync(file, registry);
    registryCommitted = true;
  };
  try {
    await captureSnapshot(
      root,
      version,
      key,
      schemas,
      stable,
      preparedPreview,
      stagedDocs,
      prepareAuthoringSource(root, stable, next.next !== undefined),
    );
    capturedStable = stable;
    const archiveKey = state.latest === next.latest ? undefined : state.latest;
    if (stagedDocs) {
      writeSnapshotProvenance(stagedDocs, sourceCommit(root));
      promoteDocs(root, stagedDocs, archiveKey, writeRegistry);
    } else {
      writeRegistry();
    }
  } catch (error) {
    if (capturedStable && !registryCommitted) rmSync(target, { recursive: true, force: true });
    throw error;
  } finally {
    rmSync(docsStaging, { recursive: true, force: true });
  }
}

/** A stable patch must not snapshot a newer preview's sources. */
function prepareAuthoringSource(
  root: string,
  stable: boolean,
  previewRetained: boolean,
): "stable" | "next" {
  if (stable && previewRetained) return "stable";
  if (!stable && !existsSync(join(root, "docs/next"))) startDocsPreview(root);
  return docsAuthoringSource(root);
}

/** Refreshes current docs from matching stable sources without changing release artifacts. */
export async function refreshCurrentDocs(root: string, allowTopic = false): Promise<void> {
  const registry = join(root, "docs/.vitepress/versions/versions.jsonc");
  const state = parseDocsVersions(readFileSync(registry, "utf8"));
  if (!Object.hasOwn(state.versions, state.latest)) {
    throw new Error("Missing stable current documentation release");
  }
  const release = state.versions[state.latest];
  if (releaseChannel(release.release).prerelease) {
    throw new Error("Missing stable current documentation release");
  }
  const branch = execFileSync("git", ["branch", "--show-current"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (branch !== `release/${state.latest}`) {
    if (!allowTopic || !branch || branch === "main" || branch.startsWith("release/")) {
      throw new Error(
        `Refresh current docs on release/${state.latest}, not ${branch || "detached HEAD"}; use --allow-topic on a matching stable topic branch`,
      );
    }
    const { version } = type({ version: "string.semver" }).assert(
      JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
    );
    if (version !== release.release) {
      throw new Error(
        `Topic snapshot requires workspace version ${release.release}, not ${version}; use release/${state.latest}`,
      );
    }
  }
  const changes = execFileSync(
    "git",
    ["status", "--porcelain", "--untracked-files=all", "--", "docs/current"],
    {
      cwd: root,
      encoding: "utf8",
    },
  );
  if (changes) throw new Error("Commit or remove changes in docs/current before refreshing it");
  const staging = mkdtempSync(join(root, "docs/.snapshot-"));
  try {
    const snapshot = join(staging, "current");
    const { snapshotDocs } = await import("../../docs/scripts/snapshot-release.mts");
    await snapshotDocs(root, snapshot, { key: state.latest, version: release.release }, "stable");
    writeSnapshotProvenance(snapshot, sourceCommit(root));
    promoteDocs(root, snapshot, undefined);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

/** The commit a snapshot was generated from, recorded in its provenance. */
function sourceCommit(root: string): string {
  return execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
}

/** Only the prepared, tagged release may use its existing artifacts. */
function assertPreparedResume(
  root: string,
  state: ReturnType<typeof parseDocsVersions>,
  version: string,
  npmTag?: string,
): void {
  const active = docsReleaseEntry(state, version);
  if (
    active?.release !== version ||
    (npmTag !== undefined && previewReleaseChannel(root, version) !== npmTag)
  ) {
    throw new Error(`Cannot resume an unprepared release ${version}`);
  }
  assertResumeTag(root, version);
}

/** Reuses a prepared preview only when its release tag doesn't exist. */
function prepareDocsRelease(
  root: string,
  state: ReturnType<typeof parseDocsVersions>,
  version: string,
  npmTag?: string,
): { next: ReturnType<typeof parseDocsVersions>; preparedPreview: boolean } {
  const channel = releaseChannel(version, npmTag);
  const active = docsReleaseEntry(state, version);
  if (!channel.prerelease || active?.release !== version) {
    return { next: advanceDocsVersion(state, version, npmTag), preparedPreview: false };
  }
  if (
    previewReleaseChannel(root, version) !== channel.npmTag ||
    compareReleases(version, state.versions[state.latest].release) <= 0
  ) {
    throw new Error(`Invalid prepared preview ${version}`);
  }
  assertUnreleasedTag(root, version);
  return { next: state, preparedPreview: true };
}

/** Captures a release snapshot or verifies an existing identical snapshot. */
async function captureSnapshot(
  root: string,
  version: string,
  key: string,
  schemas: Record<string, string>,
  stable: boolean,
  preparedPreview: boolean,
  stagedDocs: string | undefined,
  source: "stable" | "next",
): Promise<void> {
  const releases = join(root, "docs/releases");
  const target = join(releases, version);
  if (existsSync(target)) {
    if (stable) throw new Error(`Refusing to overwrite stable release artifacts in ${target}`);
    if (preparedPreview) refreshPreviewSnapshot(target, schemas);
    else verifySnapshot(target, schemas, stable);
    return;
  }
  mkdirSync(releases, { recursive: true });
  const staging = mkdtempSync(join(releases, ".staging-"));
  try {
    mkdirSync(join(staging, "snapshot"));
    for (const [name, content] of Object.entries(schemas)) {
      writeFileSync(join(staging, "snapshot", `${name}.schema.json`), content);
    }
    if (stable) {
      if (!stagedDocs) throw new Error("Missing staged documentation path");
      const { snapshotRelease } = await import("../../docs/scripts/snapshot-release.mts");
      await snapshotRelease(root, staging, { key, version }, stagedDocs, source);
    }
    renameSync(staging, target);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

/** Refreshes an untagged preview's schemas without discarding other snapshot files. */
function refreshPreviewSnapshot(target: string, schemas: Record<string, string>): void {
  const snapshot = join(target, "snapshot");
  const staging = mkdtempSync(join(target, ".snapshot-"));
  const replacement = join(staging, "replacement");
  const previous = join(staging, "previous");
  let committed = false;
  try {
    cpSync(snapshot, replacement, { recursive: true });
    for (const [name, content] of Object.entries(schemas)) {
      writeFileSync(join(replacement, `${name}.schema.json`), content);
    }
    renameSync(snapshot, previous);
    try {
      renameSync(replacement, snapshot);
      committed = true;
    } catch (error) {
      renameSync(previous, snapshot);
      throw error;
    }
  } finally {
    if (committed || !existsSync(previous)) rmSync(staging, { recursive: true, force: true });
  }
}

/** Refuses to regenerate artifacts once a release tag exists locally or on origin. */
function assertUnreleasedTag(root: string, version: string): void {
  const tag = `v${version}`;
  const local = execFileSync("git", ["tag", "--list", tag], { cwd: root, encoding: "utf8" }).trim();
  if (local) throw new Error(`Release tag ${tag} already exists`);
  const remote = execFileSync(
    "git",
    ["ls-remote", "--refs", "--tags", "origin", `refs/tags/${tag}`],
    {
      cwd: root,
      encoding: "utf8",
    },
  ).trim();
  if (remote) throw new Error(`Release tag ${tag} already exists`);
}

/** Only an existing release tag at HEAD can resume an already prepared release. */
function assertResumeTag(root: string, version: string): void {
  const head = execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  const tag = execFileSync("git", ["rev-parse", "--verify", `refs/tags/v${version}^{commit}`], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (tag !== head) throw new Error(`Release tag v${version} doesn't point to HEAD`);
}

/** Restores both documentation trees even if the archived playground cannot be restored. */
function rollbackPromotion(
  current: string,
  previous: string,
  replacement: string,
  archive: string | undefined,
  playgroundBackup: string,
  playgroundFiles: string[],
): unknown {
  let playgroundError: unknown;
  try {
    if (archive) restoreArchivedPlayground(archive, playgroundBackup, playgroundFiles);
  } catch (restoreError) {
    playgroundError = restoreError;
  }
  restoreDocs(current, previous, replacement, archive);
  return playgroundError;
}

/** Keeps the backup if rollback left a previous tree or playground behind. */
function promotionHasNoRecoveryData(
  previous: string,
  archive: string | undefined,
  playgroundBackup: string,
): boolean {
  return promotionHasNoBackup(previous, archive) && !existsSync(playgroundBackup);
}

/** Publishes a frozen current tree, restoring both source locations if promotion fails. */
function promoteDocs(
  root: string,
  snapshot: string,
  archiveKey: string | undefined,
  writeRegistry?: () => void,
): void {
  const docs = join(root, "docs");
  const current = join(docs, "current");
  const archive = archiveKey ? join(docs, "archive", archiveKey) : undefined;
  assertPromotionPreflight(docs, snapshot, current, archive);
  promoteDocsTransaction(docs, snapshot, current, archive, archiveKey, writeRegistry);
}

/** Validates promotion paths before staging or replacing docs. */
function assertPromotionPreflight(
  docs: string,
  snapshot: string,
  current: string,
  archive: string | undefined,
): void {
  if (archive && existsSync(archive)) throw new Error(`Refusing to overwrite archive ${archive}`);
  assertNoExamples(snapshot, current);
}

/** Executes promotion staging, commit, and rollback. */
function promoteDocsTransaction(
  docs: string,
  snapshot: string,
  current: string,
  archive: string | undefined,
  archiveKey: string | undefined,
  writeRegistry?: () => void,
): void {
  const staging = mkdtempSync(join(docs, ".promotion-"));
  const replacement = join(staging, "replacement");
  const previous = join(staging, "previous");
  const playgroundBackup = join(staging, "playground-backup");
  const playgroundFiles: string[] = [];
  let committed = false;
  let restored = false;
  try {
    renameSync(snapshot, replacement);
    renameSync(current, previous);
    try {
      renameSync(replacement, current);
      if (archive && archiveKey) {
        archivePreviousDocs(previous, archive, archiveKey, playgroundBackup, playgroundFiles);
      }
      writeRegistry?.();
      committed = true;
    } catch (error) {
      const playgroundError = rollbackPromotion(
        current,
        previous,
        replacement,
        archive,
        playgroundBackup,
        playgroundFiles,
      );
      if (playgroundError !== undefined) {
        throw new AggregateError(
          [error, playgroundError],
          `Promotion failed and restored docs/current without its playground files; recover them from ${playgroundBackup}`,
          { cause: error },
        );
      }
      restored = true;
      throw error;
    }
  } finally {
    // Keep the backup if rollback itself fails.
    if (committed || restored || promotionHasNoRecoveryData(previous, archive, playgroundBackup)) {
      rmSync(staging, { recursive: true, force: true });
    }
  }
}

/**
 * Examples are inlined into guides and bundled into release playgrounds, so a copied `examples/`
 * folder is unused and would be frozen into every later archive.
 */
function assertNoExamples(snapshot: string, current: string): void {
  for (const tree of [snapshot, current]) {
    if (existsSync(join(tree, "examples"))) {
      throw new Error(`Remove ${join(tree, "examples")} before promoting documentation`);
    }
  }
}

/** Moves the previous current tree to its archive and retires its playground. */
function archivePreviousDocs(
  previous: string,
  archive: string,
  version: string,
  backup: string,
  files: string[],
): void {
  mkdirSync(dirname(archive), { recursive: true });
  renameSync(previous, archive);
  retireArchivedPlayground(archive, version, backup, files);
}

/** A failed rollback must retain staging whenever either original tree remains there or archived. */
function promotionHasNoBackup(previous: string, archive: string | undefined): boolean {
  return !existsSync(previous) && !existsSync(archive ?? previous);
}

/** Restores the prior source locations after a failed promotion. */
function restoreDocs(
  current: string,
  previous: string,
  replacement: string,
  archive: string | undefined,
): void {
  if (archive && existsSync(archive)) renameSync(archive, previous);
  if (existsSync(current)) renameSync(current, replacement);
  renameSync(previous, current);
}

/** Rejects attempts to replace an already-captured release with different artifacts. */
function verifySnapshot(target: string, schemas: Record<string, string>, stable: boolean): void {
  for (const [name, content] of Object.entries(schemas)) {
    const existing = readFileSync(join(target, "snapshot", `${name}.schema.json`), "utf8");
    if (existing !== content) throw new Error(`Refusing to overwrite ${name} schema in ${target}`);
  }
  if (stable && !existsSync(join(target, "playground/dist/playground.js"))) {
    throw new Error(`Missing stable release playground in ${target}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  if (process.argv[2] === "--snapshot") {
    if (process.argv[3] !== undefined && process.argv[3] !== "--allow-topic") {
      throw new Error("Usage: vp run docs:snapshot [--allow-topic]");
    }
    await refreshCurrentDocs(root, process.argv[3] === "--allow-topic");
  } else {
    await checkPreparedRelease(root, process.argv[2]);
  }
}

/** Checks or resumes the release represented by the workspace manifest. */
export async function checkPreparedRelease(root: string, mode: string | undefined): Promise<void> {
  const state = parseDocsVersions(
    readFileSync(join(root, "docs/.vitepress/versions/versions.jsonc"), "utf8"),
  );
  const { version } = type({ version: "string" }).assert(
    JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
  );
  if (mode === "--resume") {
    await syncDocsVersion(root, version, undefined, true);
  } else if (mode !== "--check") {
    throw new Error("Usage: node scripts/docs/sync-docs-version.mts --check|--resume|--snapshot");
  }
  const active = docsReleaseEntry(state, version);
  if (active?.release !== version) {
    if (isPendingPreview(root, state, version)) return;
    throw new Error(`Docs release does not match package version ${version}`);
  }
  for (const name of ["cssdoc", "model"]) {
    if (!existsSync(join(root, "docs/releases", version, "snapshot", `${name}.schema.json`))) {
      throw new Error(`Missing ${version} release ${name} schema`);
    }
  }
}

/**
 * A prepared preview can sit at an untagged prerelease version before the release hook registers
 * it as `next` and captures its schemas. It must still be a valid next step for the registry.
 */
function isPendingPreview(
  root: string,
  state: ReturnType<typeof parseDocsVersions>,
  version: string,
): boolean {
  if (!releaseChannel(version).prerelease) return false;
  try {
    advanceDocsVersion(state, version);
  } catch {
    return false;
  }
  const tag = execFileSync("git", ["tag", "--list", `v${version}`], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  return !tag;
}
