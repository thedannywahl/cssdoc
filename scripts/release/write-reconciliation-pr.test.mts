import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import type { assertBranchProtection, assertReleaseActor } from "./github-pr.mts";
import { api, createAutoMergeGeneratedPr } from "./github-pr.mts";
import { applyCandidate } from "./version-candidate.mts";
import { writeReconciliationPr } from "./write-reconciliation-pr.mts";

vi.mock(import("./github-pr.mts"), () => ({
  api: vi.fn<typeof api>(),
  assertBranchProtection: vi.fn<typeof assertBranchProtection>(),
  assertReleaseActor: vi.fn<typeof assertReleaseActor>(),
  createAutoMergeGeneratedPr: vi.fn<typeof createAutoMergeGeneratedPr>(),
}));
vi.mock(import("./version-candidate.mts"), () => ({
  applyCandidate: vi.fn<typeof applyCandidate>(),
}));

afterEach(() => vi.resetAllMocks());

const main = "a".repeat(40);
const release = "b".repeat(40);
const input = {
  repository: "thedannywahl/cssdoc",
  branch: "release/1.0",
  actor: "bot",
  main,
  release,
  runId: "123",
  attempt: "2",
  tree: "c".repeat(40),
  hash: "d".repeat(64),
  directory: "",
};

test("binds both remote heads and the exact candidate before opening a main PR", () => {
  const directory = resolve(".test-tmp", `sync-writer-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  const candidate = { ...input, directory };
  try {
    writeFileSync(join(directory, "sync.json"), JSON.stringify(candidate));
    writeFileSync(join(directory, "sync.patch"), "patch");
    vi.mocked(api).mockImplementation((path) => ({
      object: { sha: path.endsWith("/main") ? main : release },
    }));
    vi.mocked(createAutoMergeGeneratedPr).mockReturnValue("local-pr");

    expect(writeReconciliationPr("checkout", candidate)).toBe("local-pr");
    expect(applyCandidate).toHaveBeenCalledWith(
      "checkout",
      { source: main, tree: input.tree, patchSha256: input.hash },
      Buffer.from("patch"),
      main,
      input.tree,
      input.hash,
    );
    expect(createAutoMergeGeneratedPr).toHaveBeenCalledWith(
      "checkout",
      expect.objectContaining({
        branch: "reconcile/release-1.0-123-2",
        base: "main",
      }),
    );

    vi.mocked(createAutoMergeGeneratedPr).mockImplementationOnce(() => {
      throw new Error("Auto-merge unavailable");
    });

    expect(() => writeReconciliationPr("checkout", candidate)).toThrow("Auto-merge unavailable");

    vi.mocked(createAutoMergeGeneratedPr).mockClear();

    writeFileSync(join(directory, "extra"), "unexpected");

    expect(() => writeReconciliationPr("checkout", candidate)).toThrow("inventory");
    expect(createAutoMergeGeneratedPr).not.toHaveBeenCalled();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("rejects advanced heads before reading the candidate", () => {
  vi.mocked(api).mockReturnValue({ object: { sha: "different" } });

  expect(() => writeReconciliationPr("checkout", input)).toThrow("advanced");
  expect(applyCandidate).not.toHaveBeenCalled();
  expect(createAutoMergeGeneratedPr).not.toHaveBeenCalled();
});
