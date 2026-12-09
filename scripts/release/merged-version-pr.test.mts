import { execFileSync } from "node:child_process";
import type * as ChildProcess from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { checkVersionPr } from "./check-version-pr.mts";
import { PullEvent } from "./github-proof.mts";
import { checkMergedVersionPr } from "./merged-version-pr.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));
vi.mock(import("./check-version-pr.mts"), () => ({
  checkVersionPr: vi.fn<typeof checkVersionPr>(),
}));
const directories: string[] = [];

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  vi.mocked(checkVersionPr).mockReset();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

async function fixture(fetchMismatch = false) {
  const native = await vi.importActual<typeof ChildProcess>("node:child_process");
  const root = mkdtempSync(join(tmpdir(), "cssdoc-merged-pr-test-"));
  directories.push(root);
  const git = (...args: string[]) =>
    native.execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
  git("init", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "1.0.0-beta.2" }));
  git("add", ".");
  git("commit", "-m", "Initial source");
  const base = git("rev-parse", "HEAD");
  git("checkout", "-b", "version");
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "1.0.0-rc.1" }));
  git("add", ".");
  git("commit", "-m", "Prepared version");
  const head = git("rev-parse", "HEAD");
  git("checkout", "main");
  git("merge", "--squash", "version");
  git("commit", "-m", "chore(release): version packages");
  const source = git("rev-parse", "HEAD");
  const pr = {
    number: 1,
    merged_at: "2026-01-01T00:00:00Z",
    merge_commit_sha: source,
    user: { login: "release-bot" },
    base: { ref: "release/1.0", sha: base, repo: { full_name: "thedannywahl/cssdoc" } },
    head: { ref: "version", sha: head, repo: { full_name: "thedannywahl/cssdoc" } },
  };
  const pages = [[pr]];
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (command === "gh") return JSON.stringify(pages);
    if (args[0] === "fetch") {
      if (typeof options.cwd !== "string") {
        throw new TypeError("Missing fixture checkout directory.");
      }
      writeFileSync(
        join(options.cwd, ".git/FETCH_HEAD"),
        `${fetchMismatch ? base : pr.head.sha}\n`,
      );
      return "";
    }
    if (typeof command !== "string") throw new TypeError("Unexpected command type.");
    return native.execFileSync(command, args, options);
  });
  return { root, source, base, head, pr, pages, git };
}

test("checks original prepared output on disposable checkouts and leaves the consumer index untouched", async () => {
  const { root, source, base, head, git } = await fixture();
  const index = readFileSync(join(root, ".git/index"));
  vi.mocked(checkVersionPr).mockImplementation((proofBase, proofHead, event, actor) => {
    expect(
      execFileSync("git", ["rev-parse", "HEAD"], { cwd: proofBase, encoding: "utf8" }).trim(),
    ).toBe(base);
    expect(
      execFileSync("git", ["rev-parse", "HEAD"], { cwd: proofHead, encoding: "utf8" }).trim(),
    ).toBe(head);
    expect(PullEvent.assert(event).pull_request.base.sha).toBe(base);
    expect(actor).toBe("release-bot");
  });
  checkMergedVersionPr(root, source, "release-bot", "release/1.0");

  expect(checkVersionPr).toHaveBeenCalledOnce();
  expect(readFileSync(join(root, ".git/index"))).toEqual(index);
  expect(git("status", "--porcelain")).toBe("");
  expect(existsSync(vi.mocked(checkVersionPr).mock.calls[0][0])).toBe(false);
});

test("rejects missing identity, ambiguous association, and fork/actor substitution before proof", async () => {
  const { root, source, pr, pages } = await fixture();

  expect(() => checkMergedVersionPr(root, source, undefined, "release/1.0")).toThrow(
    "RELEASE_ACTOR",
  );

  pages[0].push(pr);

  expect(() => checkMergedVersionPr(root, source, "release-bot", "release/1.0")).toThrow(
    "exactly one",
  );

  pages[0].pop();
  pr.head.repo.full_name = "fork/cssdoc";

  expect(() => checkMergedVersionPr(root, source, "release-bot", "release/1.0")).toThrow(
    "same-repository",
  );

  pr.head.repo.full_name = "thedannywahl/cssdoc";

  expect(() => checkMergedVersionPr(root, source, "other", "release/1.0")).toThrow("authenticated");
  expect(checkVersionPr).not.toHaveBeenCalled();
});

test("rejects merge-tree substitution and preserves errors from authenticated output verification", async () => {
  const { root, source, base, head, pr } = await fixture();
  pr.head.sha = base;

  expect(() => checkMergedVersionPr(root, source, "release-bot", "release/1.0")).toThrow("differs");

  pr.head.sha = head;
  vi.mocked(checkVersionPr).mockImplementation(() => {
    throw new Error("Invalid preparation digest");
  });

  expect(() => checkMergedVersionPr(root, source, "release-bot", "release/1.0")).toThrow(
    "Invalid preparation digest",
  );
  expect(existsSync(vi.mocked(checkVersionPr).mock.calls[0][0])).toBe(false);
});

test("rejects a two-parent integration instead of treating it as a validated squash", async () => {
  const { root, base, head, pr, git } = await fixture();
  git("checkout", "--detach", base);
  git("merge", "--no-ff", head, "-m", "Merge version branch");
  const merge = git("rev-parse", "HEAD");
  pr.merge_commit_sha = merge;

  expect(() => checkMergedVersionPr(root, merge, "release-bot", "release/1.0")).toThrow(
    "single-parent",
  );
  expect(checkVersionPr).not.toHaveBeenCalled();
});

test("rejects a PR ref that changes between API authorization and fetch", async () => {
  const { root, source } = await fixture(true);

  expect(() => checkMergedVersionPr(root, source, "release-bot", "release/1.0")).toThrow(
    "head changed",
  );
});

test("rejects a merged PR from another stabilization line before authenticating output", async () => {
  const { root, source } = await fixture();

  expect(() => checkMergedVersionPr(root, source, "release-bot", "release/1.1")).toThrow(
    "same-repository version PR",
  );
  expect(checkVersionPr).not.toHaveBeenCalled();
  expect(checkVersionPr).not.toHaveBeenCalled();
});
