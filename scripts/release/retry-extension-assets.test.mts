import type { SpawnSyncOptions, SpawnSyncReturns } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { consumeReleaseAssets } from "./consume-release-assets.mts";
import { api, git } from "./github-proof.mts";
import {
  assertExtensionRetryPublication,
  retryExtensionAssets,
} from "./retry-extension-assets.mts";

const mocks = vi.hoisted(() => ({
  spawnSync:
    vi.fn<
      (
        command: string,
        args: readonly string[],
        options: SpawnSyncOptions,
      ) => SpawnSyncReturns<Buffer>
    >(),
}));
vi.mock(import("node:child_process"), async (original) => {
  const module = { ...(await original()) };
  Object.defineProperty(module, "spawnSync", { value: mocks.spawnSync });
  return module;
});
vi.mock(import("./consume-release-assets.mts"), async (original) => ({
  ...(await original()),
  consumeReleaseAssets: vi.fn<typeof consumeReleaseAssets>(),
}));
vi.mock(import("./github-proof.mts"), async (original) => ({
  ...(await original()),
  api: vi.fn<typeof api>(),
  git: vi.fn<typeof git>(),
}));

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
const directories: string[] = [];

afterEach(() => {
  mocks.spawnSync.mockReset();
  vi.mocked(consumeReleaseAssets).mockReset();
  vi.mocked(api).mockReset();
  vi.mocked(git).mockReset();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function retryFixture() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-retry-extension-assets-"));
  directories.push(root);
  const sourceRoot = join(root, "release-work");
  mkdirSync(sourceRoot);
  writeFileSync(join(sourceRoot, "package.json"), JSON.stringify({ version: "2.0.0-beta.1" }));
  const consumed = join(root, ".release-artifacts/verified");
  const successfulAncestor = {
    pid: 1,
    output: [],
    stdout: Buffer.alloc(0),
    stderr: Buffer.alloc(0),
    status: 0,
    signal: null,
  } satisfies SpawnSyncReturns<Buffer>;
  vi.mocked(git).mockImplementation((checkout) =>
    checkout === root ? context.GITHUB_SHA : context.CSSDOC_RELEASE_SHA,
  );
  mocks.spawnSync.mockReturnValue(successfulAncestor);
  vi.mocked(api).mockImplementation((path) => {
    if (path.endsWith(`/actions/runs/${context.PUBLICATION_RUN_ID}`)) return run;
    if (path.endsWith(`/attempts/1/jobs?per_page=100`)) return jobs;
    if (path.endsWith("/releases/tags/v2.0.0-beta.1")) return release;
    throw new Error(`Unexpected GitHub API request: ${path}`);
  });
  vi.mocked(consumeReleaseAssets).mockReturnValue(consumed);
  return { root, sourceRoot, consumed, successfulAncestor };
}

test("authenticates the checkouts and consumes exact assets from the published source", () => {
  const { root, sourceRoot, consumed } = retryFixture();

  expect(retryExtensionAssets(root, context)).toBe(consumed);
  expect(vi.mocked(consumeReleaseAssets)).toHaveBeenCalledWith(sourceRoot, context, "release");
});

test.each([
  ["protected checkout", ["c".repeat(40)]],
  ["release-work checkout", [context.GITHUB_SHA, "c".repeat(40)]],
])("rejects a %s that does not match the retry workflow commit", (_checkout, commits) => {
  const { root } = retryFixture();
  let index = 0;
  vi.mocked(git).mockImplementation(() => {
    const commit = commits[index++];
    if (commit === undefined) throw new Error("Unexpected checkout verification.");
    return commit;
  });

  expect(() => retryExtensionAssets(root, context)).toThrow(
    "Extension retry checkouts don't match",
  );
});

test("surfaces errors from the ancestry check", () => {
  const { root } = retryFixture();
  const failedSpawn = {
    pid: 1,
    output: [],
    stdout: Buffer.alloc(0),
    stderr: Buffer.alloc(0),
    status: null,
    signal: null,
    error: new Error("git unavailable"),
  } satisfies SpawnSyncReturns<Buffer>;
  mocks.spawnSync.mockReturnValue(failedSpawn);

  expect(() => retryExtensionAssets(root, context)).toThrow("git unavailable");
});

test("rejects published source that is not an ancestor of the protected branch", () => {
  const { root, successfulAncestor } = retryFixture();
  mocks.spawnSync.mockReturnValue({ ...successfulAncestor, status: 1 });

  expect(() => retryExtensionAssets(root, context)).toThrow("Published source isn't an ancestor");
});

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
