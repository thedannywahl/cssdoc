import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { type } from "arktype";

import { consumeReleaseAssets } from "./consume-release-assets.mts";
import { api, git, repository } from "./github-proof.mts";
import { assertPublishedRun } from "./publication-proof.mts";
import { assertReleaseBranchVersion, ReleaseBranch, ReleaseRef } from "./release-branch.mts";
import { releaseChannel } from "./release-version.mts";

/** Retry identity supplied by the protected release workflow. */
const retryContextDefinition = {
  GITHUB_REPOSITORY: "'thedannywahl/cssdoc'",
  GITHUB_REF: ReleaseRef,
  GITHUB_REF_NAME: ReleaseBranch,
  GITHUB_SHA: "string.hex == 40",
  GITHUB_EVENT_NAME: "'workflow_dispatch'",
  GITHUB_WORKFLOW_REF: "string",
  CSSDOC_RELEASE_SHA: "string.hex == 40",
  CSSDOC_CI_BRANCH: ReleaseBranch,
  CSSDOC_CI_RUN_ID: "string.integer.parse",
  CSSDOC_CI_RUN_ATTEMPT: "string.integer.parse",
  CSSDOC_CI_EVENT: "'push' | 'workflow_dispatch'",
  PUBLICATION_RUN_ID: "string.integer.parse",
  PUBLICATION_RUN_ATTEMPT: "string.integer.parse",
} as const;
/** Runtime validator for extension retry provenance. */
const RetryContext: type.instantiate<typeof retryContextDefinition> = type(retryContextDefinition);
/** Existing GitHub Release record for the exact prerelease tag. */
const PublishedRelease = type({
  tag_name: "string",
  target_commitish: "string",
  prerelease: "boolean",
  draft: "boolean",
});
/** SemVer schema for source-version manifests. */
const PackageVersion = type({ version: "string.semver" });

/** Require a completed publication proof and its exact prerelease tag before retrying extensions. */
export function assertExtensionRetryPublication(
  input: unknown,
  version: string,
  publicationRun: unknown,
  publicationJobs: unknown,
  releaseInput: unknown,
): void {
  const context = RetryContext.assert(input);
  if (
    context.GITHUB_REF !== `refs/heads/${context.GITHUB_REF_NAME}` ||
    context.CSSDOC_CI_BRANCH !== context.GITHUB_REF_NAME ||
    context.GITHUB_WORKFLOW_REF !==
      `${repository}/.github/workflows/release.yml@${context.GITHUB_REF}`
  ) {
    throw new Error("Extension retry must run on its published release branch.");
  }
  if (!releaseChannel(version).prerelease) {
    throw new Error("Extension retry is only for a published prerelease.");
  }
  assertReleaseBranchVersion(context.GITHUB_REF_NAME, version);
  assertPublishedRun(publicationRun, publicationJobs, {
    source: context.CSSDOC_RELEASE_SHA,
    branch: context.CSSDOC_CI_BRANCH,
    runId: context.PUBLICATION_RUN_ID,
    runAttempt: context.PUBLICATION_RUN_ATTEMPT,
    completed: true,
  });
  const release = PublishedRelease.assert(releaseInput);
  if (
    release.tag_name !== `v${version}` ||
    release.target_commitish !== context.CSSDOC_RELEASE_SHA ||
    !release.prerelease ||
    release.draft
  ) {
    throw new Error("Extension retry requires the exact published prerelease tag.");
  }
}

/** Verify the retry workflow and preserve only artifacts from the exact published source. */
export function retryExtensionAssets(root: string, input: unknown): string {
  const context = RetryContext.assert(input);
  const sourceRoot = join(root, "release-work");
  if (
    git(root, "rev-parse", "HEAD") !== context.GITHUB_SHA ||
    git(sourceRoot, "rev-parse", "HEAD") !== context.CSSDOC_RELEASE_SHA
  ) {
    throw new Error("Extension retry checkouts don't match their authenticated commits.");
  }
  const ancestor = spawnSync(
    "git",
    ["merge-base", "--is-ancestor", context.CSSDOC_RELEASE_SHA, context.GITHUB_SHA],
    { cwd: root },
  );
  if (ancestor.error) throw ancestor.error;
  if (ancestor.status !== 0) {
    throw new Error("Published source isn't an ancestor of the protected release branch.");
  }
  const { version } = PackageVersion.assert(
    JSON.parse(readFileSync(join(sourceRoot, "package.json"), "utf8")),
  );
  assertExtensionRetryPublication(
    input,
    version,
    api(`repos/${repository}/actions/runs/${context.PUBLICATION_RUN_ID}`),
    api(
      `repos/${repository}/actions/runs/${context.PUBLICATION_RUN_ID}/attempts/${context.PUBLICATION_RUN_ATTEMPT}/jobs?per_page=100`,
      true,
    ),
    api(`repos/${repository}/releases/tags/v${version}`),
  );
  return consumeReleaseAssets(sourceRoot, input, "release");
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  retryExtensionAssets(process.cwd(), env);
}
