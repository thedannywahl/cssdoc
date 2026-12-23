import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { env } from "node:process";

import { type } from "arktype";

import { api, repository } from "./github-proof.mts";

/** GitHub release fields used to establish publication. */
const Release = type({
  tag_name: "string",
  draft: "boolean",
  prerelease: "boolean",
  published_at: "string | null",
});
/** Commit resolved by GitHub from the release tag. */
const Commit = type({ sha: "string" });

/** Resolve a completed GitHub Release's tag using authoritative repository data. */
export function publishedSourceCommit(
  version: string,
  read: (path: string) => unknown = api,
): string {
  const tag = `v${version}`;
  const encoded = encodeURIComponent(tag);
  const release = Release.assert(read(`repos/${repository}/releases/tags/${encoded}`));
  if (
    release.tag_name !== tag ||
    release.draft ||
    release.prerelease !== version.includes("-") ||
    !release.published_at
  ) {
    throw new Error("Workspace version has no complete published GitHub Release.");
  }
  return Commit.assert(read(`repos/${repository}/commits/${encoded}`)).sha;
}

/** Write proof only after GitHub confirms the exact local release tag. */
export function writePublishedSourceProof(
  version: string | undefined,
  expected: string | undefined,
  output: string | undefined,
  read: (path: string) => unknown = api,
): void {
  if (!version || !expected || !output) {
    throw new Error("Incomplete published-source identity.");
  }
  const commit = publishedSourceCommit(version, read);
  if (commit !== expected) {
    throw new Error("Local release tag doesn't match the published GitHub release.");
  }
  appendFileSync(output, `version=${version}\ncommit=${commit}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  writePublishedSourceProof(
    env.PUBLISHED_SOURCE_VERSION,
    env.PUBLISHED_SOURCE_COMMIT,
    env.GITHUB_OUTPUT,
  );
}
