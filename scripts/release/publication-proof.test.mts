import { expect, test } from "vite-plus/test";

import { assertPublishedRun } from "./publication-proof.mts";

const repo = { full_name: "thedannywahl/cssdoc" };
const expected = {
  source: "a".repeat(40),
  branch: "release/1.0",
  runId: 600,
  runAttempt: 2,
  completed: true,
};
const run = {
  id: 600,
  run_attempt: 2,
  path: ".github/workflows/release.yml",
  head_sha: expected.source,
  head_branch: expected.branch,
  event: "workflow_dispatch",
  repository: repo,
  head_repository: repo,
  status: "completed",
  conclusion: "failure",
};
const publish = { name: "publish", status: "completed", conclusion: "success" };

test("recovery accepts successful publication despite a failed downstream job", () => {
  expect(() => assertPublishedRun(run, [{ jobs: [publish] }], expected)).not.toThrow();
});

test.each(["requested", "waiting", "pending", "queued", "in_progress"])(
  "active publication accepts GitHub's nonterminal %s status",
  (status) => {
    expect(() =>
      assertPublishedRun({ ...run, status, conclusion: null }, [{ jobs: [publish] }], {
        ...expected,
        completed: false,
      }),
    ).not.toThrow();
  },
);

test.each([
  { status: "completed", conclusion: "success" },
  { status: "waiting", conclusion: "failure" },
  { status: "unknown", conclusion: null },
])("active publication rejects terminal or inconsistent status: %j", (change) => {
  expect(() =>
    assertPublishedRun({ ...run, ...change }, [{ jobs: [publish] }], {
      ...expected,
      completed: false,
    }),
  ).toThrow("exact active");
});

test.each([
  { id: 601 },
  { run_attempt: 1 },
  { head_sha: "b".repeat(40) },
  { head_branch: "release/2.3" },
  { event: "pull_request" },
  { path: ".github/workflows/release-sync.yml" },
  { repository: { full_name: "attacker/cssdoc" } },
  { head_repository: { full_name: "attacker/cssdoc" } },
])("active publication rejects mismatched identity: %j", (change) => {
  expect(() =>
    assertPublishedRun(
      { ...run, status: "waiting", conclusion: null, ...change },
      [{ jobs: [publish] }],
      { ...expected, completed: false },
    ),
  ).toThrow("exact active");
});

test("reports mismatched identity field names", () => {
  expect(() =>
    assertPublishedRun(
      { ...run, head_branch: "release/2.3", head_sha: "b".repeat(40) },
      [{ jobs: [publish] }],
      expected,
    ),
  ).toThrow("Mismatched fields: head_sha, head_branch");
});

test.each([
  { id: 601 },
  { run_attempt: 1 },
  { head_sha: "b".repeat(40) },
  { head_branch: "release/2.3" },
  { event: "pull_request" },
  { path: ".github/workflows/release-sync.yml" },
  { repository: { full_name: "attacker/cssdoc" } },
  { head_repository: { full_name: "attacker/cssdoc" } },
  { status: "in_progress" },
])("recovery rejects mismatched publication identity: %j", (change) => {
  expect(() => assertPublishedRun({ ...run, ...change }, [{ jobs: [publish] }], expected)).toThrow(
    "exact completed",
  );
});

test.each([
  [],
  [publish, publish],
  [{ ...publish, conclusion: "failure" }],
  [{ ...publish, status: "in_progress" }],
  [{ ...publish, name: "publish-extension" }],
])("recovery requires exactly one completed successful npm/GitHub publisher: %j", (...jobs) => {
  expect(() => assertPublishedRun(run, [{ jobs }], expected)).toThrow("successful npm");
});
