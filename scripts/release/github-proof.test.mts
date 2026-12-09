import { expect, test } from "vite-plus/test";

import { matchesPullIdentity, matchesWorkflow, PullEvent, WorkflowRun } from "./github-proof.mts";

const repo = { full_name: "thedannywahl/cssdoc" };
const event = PullEvent.assert({
  repository: repo,
  pull_request: {
    user: { login: "bot" },
    base: { ref: "main", sha: "base", repo },
    head: { ref: "generated", sha: "head", repo },
  },
});
const identity = { branch: "release/1.0", runId: 123, runAttempt: 2 };
const run = WorkflowRun.assert({
  id: 123,
  run_attempt: 2,
  path: ".github/workflows/release.yml",
  head_sha: "source",
  head_branch: identity.branch,
  event: "workflow_dispatch",
  repository: repo,
  head_repository: repo,
  status: "in_progress",
  conclusion: null,
});

test("requires a configured author and same-repository base and head", () => {
  expect(matchesPullIdentity(event, "bot", "main")).toBe(true);
  expect(matchesPullIdentity(event, undefined, "main")).toBe(false);
  expect(matchesPullIdentity(event, "bot", "release/1.0")).toBe(false);
  expect(
    matchesPullIdentity(
      {
        ...event,
        pull_request: { ...event.pull_request, head: { ...event.pull_request.head, repo: null } },
      },
      "bot",
      "main",
    ),
  ).toBe(false);
});

test("binds workflow identity and accepts only active or successful completed runs", () => {
  const path = ".github/workflows/release.yml";

  expect(matchesWorkflow(run, identity, path)).toBe(true);
  expect(
    matchesWorkflow({ ...run, status: "completed", conclusion: "success" }, identity, path),
  ).toBe(true);

  for (const bad of [
    { ...run, run_attempt: 1 },
    { ...run, head_repository: { full_name: "fork/cssdoc" } },
    { ...run, event: "push" },
    { ...run, status: "queued" },
    { ...run, status: "completed", conclusion: "failure" },
  ]) {
    expect(matchesWorkflow(bad, identity, path)).toBe(false);
  }
});
