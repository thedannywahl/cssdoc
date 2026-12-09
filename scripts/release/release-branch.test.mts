import { expect, test } from "vite-plus/test";

import {
  assertReleaseBranchVersion,
  CandidateBranch,
  generatedReleaseBranch,
  generatedReleaseIdentity,
  preparationBranch,
  releaseBranchFromRef,
  releaseBranchFromVersion,
  ReleaseBranch,
} from "./release-branch.mts";

test("derives maintenance lines independently of prerelease channels", () => {
  expect(releaseBranchFromVersion("1.0.0-rc.1")).toBe("release/1.0");
  expect(releaseBranchFromVersion("2.3.4-beta.2")).toBe("release/2.3");
  expect(releaseBranchFromRef("refs/heads/release/2.3")).toBe("release/2.3");
  expect(() => assertReleaseBranchVersion("release/2.3", "2.3.4-rc.1")).not.toThrow();
  expect(() => assertReleaseBranchVersion("release/2.3", "2.4.0-rc.1")).toThrow("doesn't belong");
});

test.each(["release/01.0", "release/1", "release/1.0/extra", "release/1.0-rc", "feature"])(
  "rejects noncanonical release branches: %s",
  (branch) => {
    expect(() => ReleaseBranch.assert(branch)).toThrow("release/<major>.<minor>");
  },
);

test("main remains docs-only and tags cannot masquerade as release branches", () => {
  expect(CandidateBranch.assert("main")).toBe("main");
  expect(() => ReleaseBranch.assert("main")).toThrow("release/<major>.<minor>");
  expect(() => releaseBranchFromRef("refs/tags/release/2.3")).toThrow("refs/heads/release");
});

test.each(["changeset-release", "reconcile"] as const)(
  "binds generated %s identities to a specific line, run, and attempt",
  (kind) => {
    const branch = generatedReleaseBranch("release/2.3", kind, "123", "2");

    expect(branch).toBe(`${kind}/release-2.3-123-2`);
    expect(generatedReleaseIdentity(branch, kind)).toEqual({
      branch: "release/2.3",
      runId: 123,
      runAttempt: 2,
    });
    expect(generatedReleaseIdentity(`${kind}/release-02.3-123-2`, kind)).toBeUndefined();
    expect(generatedReleaseIdentity(`${kind}/release-2.3-123-02`, kind)).toBeUndefined();
    expect(generatedReleaseIdentity(`${kind}/release-2.3-123-2-extra`, kind)).toBeUndefined();
    expect(generatedReleaseIdentity("feature", kind)).toBeUndefined();
    expect(() => generatedReleaseIdentity(`${kind}/release-2.3-9007199254740992-2`, kind)).toThrow(
      "9007199254740991",
    );
    expect(() => generatedReleaseBranch("release/2.3", kind, "0", "2")).toThrow(
      "Invalid generated",
    );
  },
);

test("resolves both preparation branch forms without accepting unrelated generated branches", () => {
  expect(preparationBranch("release/2.3")).toBe("release/2.3");
  expect(preparationBranch("changeset-release/release-2.3")).toBe("release/2.3");
  expect(preparationBranch("changeset-release/release-2.3-123-2")).toBe("release/2.3");
  expect(() => preparationBranch("reconcile/release-2.3-123-2")).toThrow("release/<major>.<minor>");
});
