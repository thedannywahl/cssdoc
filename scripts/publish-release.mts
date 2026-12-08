import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import { assertReleaseBranchVersion, ReleaseBranch } from "./release-branch.mts";
import { readReleaseChannel } from "./release-channel.mts";
import { compareReleases, releaseChannel } from "./release-version.mts";
import { downloadVerifiedNpmCandidates } from "./release/download-npm-candidates.mts";
import { readNpmCandidates } from "./release/npm-candidates.mts";
import {
  distributionTags,
  publishedIntegrity,
  verifyRegistryWrite,
} from "./release/npm-registry.mts";

/** Successful CI identity supplied by the permission-separated release workflow. */
const PublicationEnvironment = type({
  CSSDOC_CI_RUN_ID: "string.integer.parse",
  CSSDOC_CI_RUN_ATTEMPT: "string.integer.parse",
  CSSDOC_RELEASE_SHA: "string.hex == 40",
  CSSDOC_CI_EVENT: "'push' | 'workflow_dispatch'",
  CSSDOC_CI_BRANCH: ReleaseBranch,
});

/** Only the publisher's structured staged-version conflict permits read-only recovery. */
const parseStagedPublishError = type("string.json.parse").to({
  error: { code: "'ERR_PNPM_FAILED_TO_PUBLISH'", message: "string" },
});

/** Prevent a release or retry from moving either its publication channel or next backwards. */
function assertTagProgress(
  name: string,
  current: string | undefined,
  target: string,
  tag: string,
): void {
  if (current !== undefined && compareReleases(current, target) > 0) {
    throw new Error(`Package ${name} has newer ${tag} ${current} than release ${target}`);
  }
}

/** Moves or removes next, then verifies each public package against the documentation registry. */
function syncNextTags(
  root: string,
  names: string[],
  progressVersion: string,
  nextVersion: string | undefined,
): void {
  for (const name of names) {
    const current = distributionTags(root, name).next;
    assertTagProgress(name, current, progressVersion, "next");
    if (current === nextVersion) continue;
    const args = nextVersion ? ["add", `${name}@${nextVersion}`, "next"] : ["rm", name, "next"];
    execFileSync("vp", ["pm", "dist-tag", ...args], { cwd: root, stdio: "inherit" });
  }
  for (const name of names) {
    verifyRegistryWrite(`${name} next = ${nextVersion ?? "absent"}`, () => {
      const actual = distributionTags(root, name).next;
      assertTagProgress(name, actual, progressVersion, "next");
      return actual === nextVersion;
    });
  }
}

/** Reads the committed channel so CI publishes exactly the release prepared locally. */
function preparedRelease(root: string) {
  const { version } = type({ version: "string" }).assert(
    JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")),
  );
  const { npmTag, nextVersion } = readReleaseChannel(root, version);
  const channel = releaseChannel(version, npmTag);
  if (env.GITHUB_REF_TYPE === "tag" && env.GITHUB_REF_NAME !== `v${version}`) {
    throw new Error(
      `Git tag ${env.GITHUB_REF_NAME ?? "<missing>"} does not match package version ${version}`,
    );
  }
  return { version, channel, nextVersion };
}

/** Actual publication downloads server-bound bytes; a local dry run never authorizes writes. */
function publicationCandidates(
  root: string,
  mode: string | undefined,
): ReturnType<typeof readNpmCandidates> & { remove?: () => void } {
  if (mode === "--dry-run") return readNpmCandidates(root);
  const context = PublicationEnvironment.assert(env);
  assertReleaseBranchVersion(
    context.CSSDOC_CI_BRANCH,
    type({ version: "string.semver" }).assert(
      JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
    ).version,
  );
  return downloadVerifiedNpmCandidates(
    root,
    {
      repository: "thedannywahl/cssdoc",
      workflow: ".github/workflows/ci.yml",
      branch: context.CSSDOC_CI_BRANCH,
      event: context.CSSDOC_CI_EVENT,
      runId: context.CSSDOC_CI_RUN_ID,
      runAttempt: context.CSSDOC_CI_RUN_ATTEMPT,
    },
    context.CSSDOC_RELEASE_SHA,
  );
}

/** An archive whose local bytes and any existing registry version passed preflight. */
interface PublicationItem {
  name: string;
  version: string;
  archive: string;
  integrity: string;
  published: boolean;
}

/** Match only npm's staged-version conflict for this exact package and version. */
function isStagedPublishConflict(output: string, item: PublicationItem): boolean {
  const failure = parseStagedPublishError(output);
  return (
    !(failure instanceof type.errors) &&
    failure.error.message.startsWith(
      `Failed to publish package ${item.name}@${item.version} (status 409 Conflict):`,
    ) &&
    failure.error.message.includes(
      JSON.stringify(`Cannot publish over previously staged version "${item.version}".`),
    )
  );
}

/** Check every candidate and registry integrity before any package is published. */
function planPublication(
  root: string,
  candidates: ReturnType<typeof readNpmCandidates>,
  version: string,
  mode: string | undefined,
): PublicationItem[] {
  return candidates.manifest.artifacts.map((artifact) => {
    if (artifact.version !== version) {
      throw new Error(`Candidate version doesn't match prepared release: ${artifact.name}`);
    }
    const archive = join(candidates.directory, artifact.filename);
    const integrity = `sha512-${createHash("sha512").update(readFileSync(archive)).digest("base64")}`;
    const existing =
      mode === "--dry-run"
        ? undefined
        : publishedIntegrity(root, artifact.name, version, mode !== "--sync-tags");
    if (existing !== undefined && existing !== integrity) {
      throw new Error(`Published integrity mismatch: ${artifact.name}@${version}`);
    }
    if (mode === "--sync-tags" && existing === undefined) {
      throw new Error(`Version isn't published: ${artifact.name}@${version}`);
    }
    return { name: artifact.name, version, archive, integrity, published: existing !== undefined };
  });
}

/** Submit exact bytes once; an existing stage still requires public integrity verification. */
function publishArchive(
  root: string,
  item: PublicationItem,
  npmTag: string,
  mode: string | undefined,
): void {
  if (item.published) return;
  try {
    const output = execFileSync(
      "vp",
      [
        "pm",
        "publish",
        item.archive,
        "--provenance",
        "--access",
        "public",
        "--no-git-checks",
        "--tag",
        npmTag,
        "--json",
        ...(mode === "--dry-run" ? ["--dry-run"] : []),
      ],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
    );
    if (output) process.stdout.write(output);
  } catch (error) {
    if (!(error instanceof Error) || !("stdout" in error) || typeof error.stdout !== "string") {
      throw error;
    }
    console.error(error.stdout);
    if (mode === "--dry-run" || !isStagedPublishConflict(error.stdout, item)) {
      throw error;
    }
    console.error(
      `${item.name}@${item.version} is already staged; waiting for public integrity verification without uploading again.`,
    );
  }
}

/** Give the whole submitted batch one scanning window, not a separate wait for every package. */
function verifyPublishedArchives(root: string, plan: PublicationItem[]): void {
  const pending = new Set(plan);
  verifyRegistryWrite(
    "npm package batch (check npm scanning/review status if still pending)",
    () => {
      for (const item of pending) {
        const integrity = publishedIntegrity(root, item.name, item.version, false);
        if (integrity !== undefined && integrity !== item.integrity) {
          throw new Error(`Post-publication integrity mismatch: ${item.name}@${item.version}`);
        }
        if (integrity === item.integrity) pending.delete(item);
      }
      if (pending.size > 0) {
        console.error(
          `Awaiting npm validation: ${[...pending].map((item) => `${item.name}@${item.version}`).join(", ")}`,
        );
      }
      return pending.size === 0;
    },
    20 * 60_000,
  );
}

/** Check both channel and preview progress before starting a batch of irreversible writes. */
function assertPublicationProgress(
  root: string,
  names: string[],
  release: ReturnType<typeof preparedRelease>,
  mode: string | undefined,
): void {
  if (mode === "--dry-run") return;
  for (const name of names) {
    const tags = distributionTags(root, name, mode !== "--sync-tags");
    assertTagProgress(name, tags.next, release.nextVersion ?? release.version, "next");
    assertTagProgress(name, tags[release.channel.npmTag], release.version, release.channel.npmTag);
  }
}

/** Repair the release channel after an interrupted publish without republishing immutable versions. */
function syncPublicationTags(root: string, names: string[], version: string, tag: string): void {
  for (const name of names) {
    const current = distributionTags(root, name)[tag];
    assertTagProgress(name, current, version, tag);
    if (current !== version) {
      execFileSync("vp", ["pm", "dist-tag", "add", `${name}@${version}`, tag], {
        cwd: root,
        stdio: "inherit",
      });
    }
    verifyRegistryWrite(`${name} ${tag} = ${version}`, () => {
      const actual = distributionTags(root, name)[tag];
      assertTagProgress(name, actual, version, tag);
      return actual === version;
    });
  }
}

/** Publishes a prepared release and synchronizes its npm next tag. */
export function publishRelease(root: string, mode?: string): void {
  const release = preparedRelease(root);
  const { version, channel, nextVersion } = release;
  if (mode === "--metadata") {
    const deployDocs = Boolean(channel.prerelease) || nextVersion === undefined;
    console.log(
      `npm-tag=${channel.npmTag}\nprerelease=${Boolean(channel.prerelease)}\ndeploy-docs=${deployDocs}`,
    );
    return;
  }
  if (mode !== undefined && mode !== "--dry-run" && mode !== "--sync-tags") {
    throw new Error(`Unknown publish mode: ${mode}`);
  }
  const candidates = publicationCandidates(root, mode);
  try {
    const names = candidates.manifest.artifacts.map((artifact) => artifact.name);
    const progressVersion = nextVersion ?? version;
    assertPublicationProgress(root, names, release, mode);
    const plan = planPublication(root, candidates, version, mode);
    for (const item of plan) {
      publishArchive(root, item, channel.npmTag, mode);
    }
    if (mode !== "--dry-run") {
      verifyPublishedArchives(root, plan);
      syncPublicationTags(root, names, version, channel.npmTag);
      syncNextTags(root, names, progressVersion, nextVersion);
    }
  } finally {
    candidates.remove?.();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  publishRelease(fileURLToPath(new URL("..", import.meta.url)), process.argv[2]);
}
