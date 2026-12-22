import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { type } from "arktype";

import { compareReleases } from "./release-version.mts";

/** Semver forms emitted by the release channels. */
const versionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Z.-]+)?$/i;
/** Valid release versions, excluding build metadata. */
const ReleaseVersion = type("string.semver");
/** Required fields of a non-draft GitHub release. */
const PublishedRelease = type({
  tagName: "string",
  publishedAt: "string>0",
  isDraft: "false",
  isPrerelease: "boolean",
});
/** Full Git commit and object identifiers. */
const oid = /^[a-f0-9]{40}$/;
/** Canonical repository whose previous published release is verified. */
const repository = "thedannywahl/cssdoc";

/** Require a full lowercase Git object identifier. */
function isObjectId(value: unknown): value is string {
  return typeof value === "string" && oid.test(value);
}

/** Require a GitHub JSON object at a trust boundary. */
function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new TypeError("GitHub returned an invalid release response.");
  }
  return value;
}

/** Narrow unknown JSON to a non-array object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Treat a non-object optional API field as absent. */
function optionalRecord(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

/** Read one GitHub API response as untrusted JSON. */
const api = (path: string): unknown =>
  JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8" }));

/** Validate one GitHub release record and ignore drafts or non-SemVer tags. */
function publishedRelease(value: unknown): { tag: string; version: string } | undefined {
  const release = record(value);
  if (release.isDraft === true) return undefined;
  const { tagName: tag, isPrerelease } = PublishedRelease.assert(release);
  if (!tag.startsWith("v")) return undefined;
  const version = tag.slice(1);
  if (!versionPattern.test(version) || !ReleaseVersion.allows(version)) return undefined;
  if (isPrerelease !== version.includes("-")) {
    throw new TypeError("GitHub returned an incomplete published release.");
  }
  return { tag, version };
}

/** Select the newest complete published SemVer release, not an unpublished workspace candidate. */
function latestPublishedTag(): string {
  const releases: unknown = JSON.parse(
    execFileSync(
      "gh",
      [
        "release",
        "list",
        "--repo",
        repository,
        "--limit",
        "1000",
        "--json",
        "tagName,publishedAt,isDraft,isPrerelease",
      ],
      { encoding: "utf8" },
    ),
  );
  if (!Array.isArray(releases)) {
    throw new TypeError("GitHub returned an invalid release list.");
  }
  let latest: { tag: string; version: string } | undefined;
  for (const value of releases) {
    const candidate = publishedRelease(value);
    if (
      candidate &&
      (latest === undefined || compareReleases(candidate.version, latest.version) > 0)
    ) {
      latest = candidate;
    }
  }
  if (!latest) throw new Error("No complete published SemVer release was found.");
  return latest.tag;
}

/** Require a valid workspace version whose current commit is the claimed source. */
function currentVersion(root: string, source: string | undefined): void {
  const manifest: unknown = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const version = isRecord(manifest) ? manifest.version : undefined;
  if (
    !isObjectId(source) ||
    typeof version !== "string" ||
    !versionPattern.test(version) ||
    execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim() !== source
  ) {
    throw new TypeError(
      "Previous release guard requires an exact source and valid workspace version.",
    );
  }
}

/** Resolve an annotated or lightweight release tag to its commit object. */
function taggedCommit(tag: string): string {
  const { object: refObject } = record(api(`repos/${repository}/git/ref/tags/${tag}`));
  let object = refObject;
  for (let depth = 0; depth < 8; depth++) {
    const tagObject = optionalRecord(object);
    if (tagObject?.type !== "tag") break;
    if (!isObjectId(tagObject.sha)) {
      throw new Error("Previous release tag has an invalid object.");
    }
    object = record(api(`repos/${repository}/git/tags/${tagObject.sha}`)).object;
  }
  const finalObject = optionalRecord(object);
  if (!finalObject || finalObject.type !== "commit" || !isObjectId(finalObject.sha)) {
    throw new Error("Previous release tag doesn't resolve to a commit.");
  }
  return finalObject.sha;
}

/** Require the current source to descend from the exact published release. */
export function assertPreviousRelease(root: string, source: string | undefined): void {
  if (typeof source !== "string") {
    throw new TypeError(
      "Previous release guard requires an exact source and valid workspace version.",
    );
  }
  currentVersion(root, source);
  const commit = taggedCommit(latestPublishedTag());
  const ancestor = spawnSync("git", ["merge-base", "--is-ancestor", commit, source], {
    cwd: root,
  });
  if (ancestor.error) throw ancestor.error;
  if (ancestor.status !== 0) {
    throw new Error("Previous published release isn't in the source lineage.");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (env.GITHUB_REPOSITORY !== repository) throw new Error("Wrong release repository.");
  assertPreviousRelease(process.cwd(), env.GITHUB_SHA);
}
