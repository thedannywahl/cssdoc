import { expect, test } from "vite-plus/test";

import { assertPreparationRun, checkVersionPr, versionPrIdentity } from "./check-version-pr.mts";

const repo = { full_name: "thedannywahl/cssdoc" };
const sha = "a".repeat(40);
const event = {
  repository: repo,
  pull_request: {
    user: { login: "bot" },
    base: { ref: "release/1.0", sha, repo },
    head: { ref: "changeset-release/release-1.0-123-2", sha: "b".repeat(40), repo },
  },
};

test("distinguishes ordinary PRs from generated identities and rejects forged generated PRs", () => {
  expect(versionPrIdentity(event, "bot")).toEqual({
    source: sha,
    head: "b".repeat(40),
    branch: "release/1.0",
    runId: 123,
    runAttempt: 2,
  });
  expect(
    versionPrIdentity(
      {
        ...event,
        pull_request: {
          ...event.pull_request,
          head: { ...event.pull_request.head, ref: "feature" },
        },
      },
      undefined,
    ),
  ).toBeUndefined();
  expect(() => versionPrIdentity(event, "other")).toThrow("identity");
  expect(() => versionPrIdentity(event, undefined)).toThrow("identity");
  expect(() =>
    versionPrIdentity(
      {
        ...event,
        pull_request: { ...event.pull_request, head: { ...event.pull_request.head, sha: "bad" } },
      },
      "bot",
    ),
  ).toThrow("identity");

  const changes: Array<(input: typeof event) => void> = [
    (e) => {
      e.pull_request.user.login = "attacker";
    },
    (e) => {
      e.pull_request.head.repo.full_name = "attacker/cssdoc";
    },
    (e) => {
      e.pull_request.base.repo.full_name = "attacker/cssdoc";
    },
    (e) => {
      e.pull_request.base.ref = "main";
    },
    (e) => {
      e.pull_request.base.sha = "bad";
    },
  ];
  for (const change of changes) {
    const forged = {
      ...structuredClone(event),
      pull_request: {
        ...structuredClone(event.pull_request),
        base: structuredClone(event.pull_request.base),
        head: structuredClone(event.pull_request.head),
      },
    };
    change(forged);

    expect(() => versionPrIdentity(forged, "bot")).toThrow("identity");
  }
  const ordinary = structuredClone(event);
  ordinary.pull_request.head.ref = "changeset-release/release-1.0";

  expect(versionPrIdentity(ordinary, "bot")).toBeUndefined();
  expect(() => checkVersionPr(".", ".", ordinary, "bot")).toThrow(
    "Expected an authenticated generated version branch",
  );
});

test("requires the exact dispatch and one successful preparation job", () => {
  const identity = versionPrIdentity(event, "bot");
  if (!identity) throw new Error("Missing generated identity");
  const run = {
    id: 123,
    run_attempt: 2,
    path: ".github/workflows/release-prepare.yml",
    head_sha: sha,
    head_branch: "release/1.0",
    event: "workflow_dispatch",
    repository: repo,
    head_repository: repo,
    status: "in_progress",
    conclusion: null,
  };
  const job = { name: "prepare", status: "completed", conclusion: "success" };

  expect(() => assertPreparationRun(run, [{ jobs: [job] }], identity)).not.toThrow();

  const future = versionPrIdentity(
    {
      ...event,
      pull_request: {
        ...event.pull_request,
        base: { ...event.pull_request.base, ref: "release/2.3" },
        head: { ...event.pull_request.head, ref: "changeset-release/release-2.3-123-2" },
      },
    },
    "bot",
  );
  if (!future) throw new Error("Missing future identity");

  expect(() =>
    assertPreparationRun({ ...run, head_branch: "release/2.3" }, [{ jobs: [job] }], future),
  ).not.toThrow();
  expect(() => assertPreparationRun(run, [{ jobs: [job] }], future)).toThrow("producer");

  for (const bad of [
    { ...run, head_sha: "b".repeat(40) },
    { ...run, event: "pull_request" },
    { ...run, head_branch: "main" },
    { ...run, run_attempt: 1 },
    { ...run, path: ".github/workflows/ci.yml" },
    { ...run, status: "completed", conclusion: "failure" },
  ]) {
    expect(() => assertPreparationRun(bad, [{ jobs: [job] }], identity)).toThrow("producer");
  }

  expect(() => assertPreparationRun(run, [{ jobs: [] }], identity)).toThrow("preparation job");
  expect(() => assertPreparationRun(run, [{ jobs: [job, job] }], identity)).toThrow(
    "preparation job",
  );
  expect(() =>
    assertPreparationRun(run, [{ jobs: [{ ...job, status: "in_progress" }] }], identity),
  ).toThrow("preparation job");
});
