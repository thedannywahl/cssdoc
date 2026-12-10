import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { dispatchKind, planDispatch, sourceDispatchKind } from "./dispatch-plan.mts";
import { installGhResponses } from "./fixtures/sealed-checkout.mts";
import { checkMergedVersionPr } from "./merged-version-pr.mts";

vi.mock(import("./merged-version-pr.mts"), () => ({
  checkMergedVersionPr: vi.fn<typeof checkMergedVersionPr>(),
}));

const directories: string[] = [];

afterEach(() => {
  vi.mocked(checkMergedVersionPr).mockReset();
  vi.unstubAllEnvs();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function checkout(prefix: string): { root: string; git: (...args: string[]) => string } {
  const root = mkdtempSync(join(tmpdir(), prefix));
  directories.push(root);
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
  git("init", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "1.0.0-beta.2" }));
  git("add", ".");
  git("commit", "-m", "Initial source");
  return { root, git };
}

function ciResponses(source: string, branch: string): Record<string, { json: string }> {
  const endpoint = "repos/thedannywahl/cssdoc/actions/runs/123";
  return {
    [endpoint]: {
      json: JSON.stringify({
        id: 123,
        run_attempt: 1,
        path: ".github/workflows/ci.yml",
        head_sha: source,
        head_branch: branch,
        event: "push",
        status: "completed",
        conclusion: "success",
        repository: { full_name: "thedannywahl/cssdoc" },
        head_repository: { full_name: "thedannywahl/cssdoc" },
      }),
    },
    [`${endpoint}/attempts/1/jobs?per_page=100`]: {
      json: JSON.stringify([
        { jobs: [{ name: "ci-gate", status: "completed", conclusion: "success" }] },
      ]),
    },
    [`repos/thedannywahl/cssdoc/git/ref/heads/${branch}`]: {
      json: JSON.stringify({
        ref: `refs/heads/${branch}`,
        object: { type: "commit", sha: source },
      }),
    },
  };
}

test("deploys verified docs inputs even alongside tooling or package changes", () => {
  expect(
    dispatchKind(["docs/next/guide.md", "examples/button.css"], "1.0.0", "1.0.0", "main"),
  ).toBe("docs");

  for (const files of [
    [".gitattributes", "docs/.vitepress/theme/styles/custom.css", "docs/current/index.md"],
    ["docs/stable/guide.md", "packages/core/src/parse.ts"],
    ["docs/current/index.md", "vite.config.ts", "scripts/docs/sync-docs-version.mts"],
  ]) {
    expect(dispatchKind(files, "1.0.0", "1.0.0", "main")).toBe("docs");
  }
});

test("does not deploy empty changes or changes without documentation inputs", () => {
  for (const files of [
    [],
    ["scripts/release/script.mts"],
    ["packages/core/src/parse.ts"],
    [".gitattributes", "vite.config.ts"],
  ]) {
    expect(dispatchKind(files, "1.0.0", "1.0.0", "main")).toBe("none");
  }
});

test("version changes require release-line publication, never a second docs-only main deployment", () => {
  expect(
    dispatchKind(
      ["package.json", "docs/next/guide.md"],
      "1.0.0-beta.2",
      "1.0.0-rc.1",
      "release/1.0",
    ),
  ).toBe("release");
  expect(
    dispatchKind(["package.json", "docs/next/guide.md"], "1.0.0-beta.2", "1.0.0-rc.1", "main"),
  ).toBe("none");
});

test("classifies the committed integration tree rather than uncommitted version metadata", () => {
  const { root, git } = checkout("cssdoc-dispatch-");
  writeFileSync(join(root, "README.md"), "Docs-only fix\n");
  writeFileSync(join(root, ".gitattributes"), "*.md linguist-generated=false\n");
  git("add", ".");
  git("commit", "-m", "docs: update readme");
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "1.0.0-rc.1" }));

  expect(sourceDispatchKind(root, "main")).toBe("docs");

  git("add", ".");
  git("commit", "-m", "chore(release): version packages");

  expect(sourceDispatchKind(root, "release/1.0")).toBe("release");
  expect(sourceDispatchKind(root, "main")).toBe("none");
});

test("actual CLI emits only authorized docs output and surfaces a superseded branch without new output", () => {
  const { root, git } = checkout("cssdoc-dispatch-cli-");
  writeFileSync(join(root, "README.md"), "Docs-only update\n");
  git("add", ".");
  git("commit", "-m", "docs: update readme");
  const source = git("rev-parse", "HEAD");
  const ref = "repos/thedannywahl/cssdoc/git/ref/heads/main";
  const responses = ciResponses(source, "main");
  mkdirSync(join(root, ".release-artifacts"));
  const bin = installGhResponses(root, responses);
  const output = join(root, ".git/dispatch-output");
  const invoke = () =>
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL("./dispatch-plan.mts", import.meta.url))],
      {
        cwd: root,
        stdio: "pipe",
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH ?? ""}`,
          GITHUB_OUTPUT: output,
          CSSDOC_CI_RUN_ID: "123",
          CSSDOC_CI_RUN_ATTEMPT: "1",
          CSSDOC_CI_EVENT: "push",
          CSSDOC_CI_BRANCH: "main",
          CSSDOC_RELEASE_SHA: source,
        },
      },
    );
  invoke();

  expect(readFileSync(output, "utf8")).toBe("kind=docs\n");

  responses[ref].json = JSON.stringify({
    ref: "refs/heads/main",
    object: { type: "commit", sha: "b".repeat(40) },
  });
  writeFileSync(join(bin, "responses.json"), JSON.stringify(responses));

  expect(invoke).toThrow("branch advanced");
  expect(readFileSync(output, "utf8")).toBe("kind=docs\n");
});

test("requires authenticated merged-version proof and binds the local checkout even when server CI passes", () => {
  const { root, git } = checkout("cssdoc-dispatch-version-");
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "1.0.0-rc.1" }));
  git("add", ".");
  git("commit", "-m", "chore(release): version packages");
  const source = git("rev-parse", "HEAD");
  mkdirSync(join(root, ".release-artifacts"));
  const bin = installGhResponses(root, ciResponses(source, "release/1.0"));
  vi.stubEnv("PATH", `${bin}:${process.env.PATH ?? ""}`);
  const request = {
    CSSDOC_CI_RUN_ID: "123",
    CSSDOC_CI_RUN_ATTEMPT: "1",
    CSSDOC_CI_EVENT: "push",
    CSSDOC_CI_BRANCH: "release/1.0",
    CSSDOC_RELEASE_SHA: source,
  };

  expect(planDispatch(root, request, "release-bot")).toBe("release");
  expect(checkMergedVersionPr).toHaveBeenCalledWith(root, source, "release-bot", "release/1.0");

  vi.mocked(checkMergedVersionPr).mockImplementation(() => {
    throw new Error("Invalid version proof");
  });

  expect(() => planDispatch(root, request, "release-bot")).toThrow("Invalid version proof");

  const other = "b".repeat(40);
  writeFileSync(join(bin, "responses.json"), JSON.stringify(ciResponses(other, "release/1.0")));

  expect(() =>
    planDispatch(root, { ...request, CSSDOC_RELEASE_SHA: other }, "release-bot"),
  ).toThrow("checkout differs");
});
