import { execFileSync } from "node:child_process";

import { afterEach, expect, test, vi } from "vite-plus/test";

import {
  assertCandidateBranchHead,
  assertSuccessfulCandidateCI,
  candidateCiProvenance,
} from "./ci-provenance.mts";

vi.mock(import("node:child_process"), () => ({
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));

const sourceSha = "a".repeat(40);
const context = {
  repository: "thedannywahl/cssdoc",
  workflow: ".github/workflows/ci.yml",
  branch: "release/1.0",
  event: "push",
  runId: 123,
  runAttempt: 2,
};
const run = {
  id: 123,
  run_attempt: 2,
  path: context.workflow,
  head_sha: sourceSha,
  head_branch: context.branch,
  event: "push",
  status: "completed",
  conclusion: "success",
  repository: { full_name: context.repository },
  head_repository: { full_name: context.repository },
};
const jobs = [{ jobs: [{ name: "ci-gate", status: "completed", conclusion: "success" }] }];

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  vi.unstubAllEnvs();
});

function actionsEnvironment() {
  for (const [name, value] of Object.entries({
    GITHUB_ACTIONS: "true",
    GITHUB_REPOSITORY: context.repository,
    GITHUB_WORKFLOW_REF: `${context.repository}/${context.workflow}@refs/heads/${context.branch}`,
    GITHUB_REF: `refs/heads/${context.branch}`,
    GITHUB_REF_NAME: context.branch,
    GITHUB_SHA: sourceSha,
    GITHUB_EVENT_NAME: "push",
    GITHUB_RUN_ID: "123",
    GITHUB_RUN_ATTEMPT: "2",
  })) {
    vi.stubEnv(name, value);
  }
  vi.mocked(execFileSync).mockReturnValue(`${sourceSha}\n`);
}

test("records local candidates without pretending they have CI identity", () => {
  vi.stubEnv("GITHUB_ACTIONS", "false");

  expect(candidateCiProvenance("/checkout")).toBeUndefined();
  expect(execFileSync).not.toHaveBeenCalled();
});

test("requires a current real branch before dispatching or deploying candidate output", () => {
  vi.mocked(execFileSync).mockReturnValue(
    JSON.stringify({
      ref: "refs/heads/release/1.0",
      object: { type: "commit", sha: sourceSha },
    }),
  );

  expect(() => assertCandidateBranchHead(context, sourceSha)).not.toThrow();
  expect(() => assertCandidateBranchHead(context, "b".repeat(40))).toThrow("branch advanced");
  expect(() => assertCandidateBranchHead({ ...context, branch: "feature" }, sourceSha)).toThrow(
    "release/<major>.<minor>",
  );

  vi.mocked(execFileSync).mockReturnValue(
    JSON.stringify({
      ref: "refs/tags/release/1.0",
      object: { type: "commit", sha: sourceSha },
    }),
  );

  expect(() => assertCandidateBranchHead(context, sourceSha)).toThrow("branch advanced");
});

test("binds Actions identity to the actual workflow checkout", () => {
  actionsEnvironment();

  expect(candidateCiProvenance("/checkout")).toEqual(context);

  vi.stubEnv(
    "GITHUB_WORKFLOW_REF",
    `${context.repository}/.github/workflows/release.yml@refs/heads/main`,
  );

  expect(() => candidateCiProvenance("/checkout")).toThrow("CI workflow");

  actionsEnvironment();
  vi.mocked(execFileSync).mockReturnValue("b".repeat(40));

  expect(() => candidateCiProvenance("/checkout")).toThrow("Actions source SHA");

  actionsEnvironment();
  vi.stubEnv("GITHUB_RUN_ATTEMPT", "0");

  expect(() => candidateCiProvenance("/checkout")).toThrow("runAttempt");
});

test("rechecks server-owned run identity and exact-attempt aggregate jobs on every retry", () => {
  vi.mocked(execFileSync).mockImplementation((_command, args = []) =>
    JSON.stringify(args[1]?.includes("/jobs?") ? jobs : run),
  );
  assertSuccessfulCandidateCI(context, sourceSha);
  assertSuccessfulCandidateCI(context, sourceSha);

  expect(execFileSync).toHaveBeenCalledTimes(4);
  expect(vi.mocked(execFileSync).mock.calls[1][1]).toEqual([
    "api",
    "repos/thedannywahl/cssdoc/actions/runs/123/attempts/2/jobs?per_page=100",
    "--paginate",
    "--slurp",
  ]);
});

test.each([
  { id: 124 },
  { run_attempt: 1 },
  { path: ".github/workflows/release.yml" },
  { head_sha: "b".repeat(40) },
  { head_branch: "main" },
  { event: "pull_request" },
  { status: "in_progress" },
  { conclusion: "failure" },
  { repository: { full_name: "other/cssdoc" } },
  { head_repository: { full_name: "fork/cssdoc" } },
])("rejects mismatched or unsuccessful server run fields: %j", (change) => {
  vi.mocked(execFileSync).mockReturnValue(JSON.stringify({ ...run, ...change }));

  expect(() => assertSuccessfulCandidateCI(context, sourceSha)).toThrow("exact-source");
  expect(execFileSync).toHaveBeenCalledOnce();
});

test.each(
  [
    [],
    [{ jobs: [] }],
    [{ jobs: [{ name: "ci-gate", status: "completed", conclusion: "failure" }] }],
    [{ jobs: [...jobs[0].jobs, ...jobs[0].jobs] }],
  ].map((pages) => ({ pages })),
)("requires exactly one successful aggregate job: %j", ({ pages }) => {
  vi.mocked(execFileSync)
    .mockReturnValueOnce(JSON.stringify(run))
    .mockReturnValueOnce(JSON.stringify(pages));

  expect(() => assertSuccessfulCandidateCI(context, sourceSha)).toThrow("successful ci-gate");
});

test("rejects fork/PR/local provenance before requesting server evidence", () => {
  expect(() => assertSuccessfulCandidateCI({ ...context, branch: "main" }, sourceSha)).toThrow(
    "release/<major>.<minor>",
  );
  expect(() =>
    assertSuccessfulCandidateCI({ ...context, event: "pull_request" }, sourceSha),
  ).toThrow("release/1.0");
  expect(() => assertSuccessfulCandidateCI(undefined, sourceSha)).toThrow("must be an object");
  expect(execFileSync).not.toHaveBeenCalled();
});

test("authorizes a different canonical line without accepting evidence from another branch", () => {
  const future = { ...context, branch: "release/2.3" };
  vi.mocked(execFileSync).mockImplementation((_command, args = []) =>
    JSON.stringify(args[1]?.includes("/jobs?") ? jobs : { ...run, head_branch: future.branch }),
  );

  expect(() => assertSuccessfulCandidateCI(future, sourceSha)).not.toThrow();
  expect(() => assertSuccessfulCandidateCI(future, sourceSha, "release/2.4")).toThrow(
    "release/2.4 branch-produced",
  );
});
