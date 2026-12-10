import { expect, test } from "vite-plus/test";

import { assertPublication, selectedHotfixes } from "./sync-authorization.mts";

const repo = { full_name: "thedannywahl/cssdoc" };
const sha = "a".repeat(40);
const context = {
  GITHUB_REPOSITORY: "thedannywahl/cssdoc" as const,
  GITHUB_SHA: sha,
  GITHUB_REF: "refs/heads/release/1.0" as const,
  GITHUB_EVENT_NAME: "workflow_dispatch" as const,
  GITHUB_RUN_ID: 123,
  GITHUB_RUN_ATTEMPT: 2,
  RELEASE_SOURCE: sha,
  RELEASE_ACTOR: "bot",
  GITHUB_WORKFLOW_REF: "thedannywahl/cssdoc/.github/workflows/release.yml@refs/heads/release/1.0",
};
const run = {
  id: 123,
  run_attempt: 2,
  path: ".github/workflows/release.yml",
  head_sha: sha,
  head_branch: "release/1.0",
  event: "workflow_dispatch",
  repository: repo,
  head_repository: repo,
  status: "in_progress",
  conclusion: null,
};
const jobs = [{ jobs: [{ name: "publish", status: "completed", conclusion: "success" }] }];

test("authorizes only the active publication workflow and successful publish job", () => {
  expect(() => assertPublication(run, jobs, context)).not.toThrow();
  expect(() => assertPublication(run, jobs, { ...context, GITHUB_SHA: "b".repeat(40) })).toThrow(
    "exact active",
  );
  expect(() => assertPublication(run, jobs, { ...context, GITHUB_WORKFLOW_REF: "forged" })).toThrow(
    "exact active",
  );
  expect(() => assertPublication(run, [{ jobs: [] }], context)).toThrow("successful npm");
});

test("rejects malformed or repeated hotfix selections before querying GitHub", () => {
  expect(selectedHotfixes(".", sha, "", "release/1.0")).toEqual([]);
  expect(() => selectedHotfixes(".", sha, "1,1", "release/1.0")).toThrow("Duplicate");

  for (const value of ["0", "1,02", "1;2", "1,"]) {
    expect(() => selectedHotfixes(".", sha, value, "release/1.0")).toThrow("comma-separated");
  }
});
