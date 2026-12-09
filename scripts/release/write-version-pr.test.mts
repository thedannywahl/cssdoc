import { afterEach, expect, test, vi } from "vite-plus/test";

import type { assertBranchProtection, assertReleaseActor } from "./github-pr.mts";
import { api, createGeneratedPr, run } from "./github-pr.mts";
import { readCandidate, validateCandidate } from "./version-candidate.mts";
import { writeVersionPr } from "./write-version-pr.mts";

vi.mock(import("./github-pr.mts"), () => ({
  api: vi.fn<typeof api>(),
  assertBranchProtection: vi.fn<typeof assertBranchProtection>(),
  assertReleaseActor: vi.fn<typeof assertReleaseActor>(),
  createGeneratedPr: vi.fn<typeof createGeneratedPr>(),
  run: vi.fn<typeof run>(),
}));
vi.mock(import("./version-candidate.mts"), () => ({
  readCandidate: vi.fn<typeof readCandidate>(),
  validateCandidate: vi.fn<typeof validateCandidate>(),
}));

afterEach(() => vi.resetAllMocks());

const source = "a".repeat(40);
const input = {
  repository: "thedannywahl/cssdoc",
  branch: "release/1.0",
  source,
  actor: "bot",
  runId: "123",
  attempt: "2",
  tree: "b".repeat(40),
  hash: "c".repeat(64),
  directory: "candidate",
};

test("checks source and candidate before creating and auto-merging the version PR", () => {
  const metadata = { source, mode: "rc" as const, tree: input.tree, patchSha256: input.hash };
  const patch = Buffer.from("patch");
  vi.mocked(api).mockReturnValue({ object: { sha: source } });
  vi.mocked(readCandidate).mockReturnValue({ metadata, patch });
  vi.mocked(createGeneratedPr).mockReturnValue("local-pr");

  expect(writeVersionPr("checkout", input)).toBe("local-pr");
  expect(validateCandidate).toHaveBeenCalledWith(
    "checkout",
    metadata,
    patch,
    source,
    input.tree,
    input.hash,
  );
  expect(createGeneratedPr).toHaveBeenCalledWith(
    "checkout",
    expect.objectContaining({
      branch: "changeset-release/release-1.0-123-2",
      base: "release/1.0",
    }),
  );
  expect(run).toHaveBeenCalledWith(
    "gh",
    ["pr", "merge", "local-pr", "--repo", input.repository, "--auto", "--squash"],
    { cwd: "checkout" },
  );
});

test("stops before opening a PR if the source moved or identity is invalid", () => {
  vi.mocked(api).mockReturnValue({ object: { sha: "different" } });

  expect(() => writeVersionPr("checkout", input)).toThrow("advanced");
  expect(readCandidate).not.toHaveBeenCalled();
  expect(() => writeVersionPr("checkout", { ...input, runId: "0" })).toThrow(
    "valid release workflow identity",
  );
  expect(createGeneratedPr).not.toHaveBeenCalled();
});
