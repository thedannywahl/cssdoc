import { expect, test } from "vite-plus/test";

import { assertSyncRun, syncPrIdentity } from "./check-sync-pr.mts";

const repo = { full_name: "thedannywahl/cssdoc" };
const sha = "a".repeat(40);
const event = {
  repository: repo,
  pull_request: {
    user: { login: "bot" },
    base: { ref: "main", sha, repo },
    head: { ref: "reconcile/release-1.0-123-2", sha: "b".repeat(40), repo },
  },
};
const identity = syncPrIdentity(event, "bot");
const run = {
  id: 123,
  run_attempt: 2,
  path: ".github/workflows/release-sync.yml",
  head_sha: sha,
  head_branch: "main",
  event: "workflow_dispatch",
  repository: repo,
  head_repository: repo,
  status: "in_progress",
  conclusion: null,
};
const job = { name: "sync-prepare", status: "completed", conclusion: "success" };

test("requires authenticated same-repository reconciliation identity", () => {
  expect(identity).toMatchObject({ base: sha, branch: "release/1.0", runId: 123, runAttempt: 2 });
  expect(() => syncPrIdentity(event, undefined)).toThrow("identity");
  expect(() =>
    syncPrIdentity(
      {
        ...event,
        pull_request: { ...event.pull_request, head: { ...event.pull_request.head, repo: null } },
      },
      "bot",
    ),
  ).toThrow("identity");
  expect(() =>
    syncPrIdentity(
      {
        ...event,
        pull_request: { ...event.pull_request, base: { ...event.pull_request.base, sha: "bad" } },
      },
      "bot",
    ),
  ).toThrow("exactly 40 characters");
});

test("recovery requires exactly one successful sync preparation on main", () => {
  expect(assertSyncRun(run, [{ jobs: [job] }], identity)).toBe(sha);
  expect(() =>
    assertSyncRun({ ...run, head_branch: "release/1.0" }, [{ jobs: [job] }], identity),
  ).toThrow("authenticated");
  expect(() => assertSyncRun(run, [{ jobs: [job, job] }], identity)).toThrow(
    "successful sync-prepare",
  );
  expect(() =>
    assertSyncRun(run, [{ jobs: [{ ...job, conclusion: "failure" }] }], identity),
  ).toThrow("successful sync-prepare");
});
