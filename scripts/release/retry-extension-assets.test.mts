import { expect, test } from "vite-plus/test";

import { assertExtensionRetryPublication } from "./retry-extension-assets.mts";

const source = "a".repeat(40);
const run = {
  id: 700,
  run_attempt: 1,
  path: ".github/workflows/release.yml",
  head_sha: source,
  head_branch: "release/2.0",
  event: "workflow_dispatch",
  repository: { full_name: "thedannywahl/cssdoc" },
  head_repository: { full_name: "thedannywahl/cssdoc" },
  status: "completed",
  conclusion: "failure",
};
const jobs = [{ jobs: [{ name: "publish", status: "completed", conclusion: "success" }] }];
const release = {
  tag_name: "v2.0.0-beta.1",
  target_commitish: source,
  prerelease: true,
  draft: false,
};
const context = {
  GITHUB_REPOSITORY: "thedannywahl/cssdoc",
  GITHUB_REF: "refs/heads/release/2.0",
  GITHUB_REF_NAME: "release/2.0",
  GITHUB_SHA: "b".repeat(40),
  GITHUB_EVENT_NAME: "workflow_dispatch",
  GITHUB_WORKFLOW_REF: "thedannywahl/cssdoc/.github/workflows/release.yml@refs/heads/release/2.0",
  CSSDOC_RELEASE_SHA: source,
  CSSDOC_CI_BRANCH: "release/2.0",
  CSSDOC_CI_RUN_ID: "600",
  CSSDOC_CI_RUN_ATTEMPT: "1",
  CSSDOC_CI_EVENT: "push",
  PUBLICATION_RUN_ID: "700",
  PUBLICATION_RUN_ATTEMPT: "1",
};

test("authorizes retry only from the published preview and successful publisher job", () => {
  expect(() =>
    assertExtensionRetryPublication(context, "2.0.0-beta.1", run, jobs, release),
  ).not.toThrow();
});

test.each([
  { GITHUB_REF_NAME: "release/1.0" },
  { GITHUB_WORKFLOW_REF: "thedannywahl/cssdoc/.github/workflows/release-sync.yml@refs/heads/main" },
  { CSSDOC_CI_BRANCH: "release/1.0" },
])("rejects a retry from an unrelated workflow identity: %j", (change) => {
  expect(() =>
    assertExtensionRetryPublication({ ...context, ...change }, "2.0.0-beta.1", run, jobs, release),
  ).toThrow("published release branch");
});

test.each([
  [{ ...release, target_commitish: "c".repeat(40) }, "prerelease tag"],
  [{ ...release, prerelease: false }, "prerelease tag"],
  [{ ...release, draft: true }, "prerelease tag"],
])("rejects an unpublished or mismatched release tag", (wrongRelease, message) => {
  expect(() =>
    assertExtensionRetryPublication(context, "2.0.0-beta.1", run, jobs, wrongRelease),
  ).toThrow(message);
});

test("rejects a retry unless the original npm and GitHub release job succeeded", () => {
  expect(() =>
    assertExtensionRetryPublication(
      context,
      "2.0.0-beta.1",
      run,
      [{ jobs: [{ name: "publish", status: "completed", conclusion: "failure" }] }],
      release,
    ),
  ).toThrow("successful npm and GitHub publication");
});

test("rejects a stable version for preview-only retry", () => {
  expect(() =>
    assertExtensionRetryPublication(
      context,
      "2.0.0",
      { ...run, head_branch: "release/2.0" },
      jobs,
      { ...release, tag_name: "v2.0.0" },
    ),
  ).toThrow("published prerelease");
});
