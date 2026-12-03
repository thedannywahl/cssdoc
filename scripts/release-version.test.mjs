import { expect, test } from "vite-plus/test";

import { docsVersionPath } from "../docs/.vitepress/versions/version-registry.ts";
import { advanceDocsVersion, compareReleases, releaseChannel } from "./release-version.mts";

const current = {
  latest: "0.20",
  versions: {
    0.18: { release: "0.18.1", label: "0.18" },
    "0.20": { release: "0.20.1", label: "0.20" },
  },
};

test("derives version source paths and rejects unregistered or unsafe archive keys", () => {
  const preview = advanceDocsVersion(current, "1.0.0-beta.1");
  expect(docsVersionPath(preview, "0.18")).toBe("archive/0.18");
  expect(docsVersionPath(preview, "0.20")).toBe("current");
  expect(docsVersionPath(preview, "1.0.0")).toBe("next");
  expect(() => docsVersionPath(preview, "missing")).toThrow("Unknown documentation version");
  preview.versions["../outside"] = { release: "0.1.0", label: "bad" };
  expect(() => docsVersionPath(preview, "../outside")).toThrow("Invalid documentation archive key");
});

test("prereleases advance next without replacing current or archived versions", () => {
  const alpha = advanceDocsVersion(current, "1.0.0-alpha.1");
  const beta = advanceDocsVersion(alpha, "1.0.0-beta.1", "preview");
  expect(beta.latest).toBe("0.20");
  expect(beta.next).toBe("1.0.0");
  expect(beta.versions["0.20"]).toEqual(current.versions["0.20"]);
  expect(beta.versions["0.18"]).toEqual(current.versions["0.18"]);
  expect(beta.versions["1.0.0"]).toMatchObject({
    release: "1.0.0-beta.1",
    npmTag: "preview",
    vscode: { version: "0.20.1001", serverVersion: "1.0.0-beta.1" },
  });
  expect(alpha.versions["1.0.0"].vscode).toEqual({
    version: "0.20.1000",
    serverVersion: "1.0.0-alpha.1",
  });
  const rc = advanceDocsVersion(beta, "1.0.0-rc.1");
  expect(rc.versions["1.0.0"].vscode).toEqual({
    version: "0.20.1002",
    serverVersion: "1.0.0-rc.1",
  });
  expect(current.versions["1.0.0"]).toBeUndefined();
  expect(() => advanceDocsVersion(beta, "1.0.0-beta.1", "preview")).toThrow("already next");
});

test("stable promotion removes next, retains old current, and freezes the promoted line", () => {
  const preview = advanceDocsVersion(current, "1.0.0-beta.2");
  const stable = advanceDocsVersion(preview, "1.0.0");
  expect(stable.latest).toBe("1.0");
  expect(stable).not.toHaveProperty("next");
  expect(stable.versions["1.0"]).toMatchObject({
    release: "1.0.0",
    label: "1.0",
    npmTag: "latest",
  });
  expect(stable.versions).not.toHaveProperty("1.0.0");
  expect(stable.versions["0.20"]).toEqual(current.versions["0.20"]);
  const nextCycle = advanceDocsVersion(stable, "1.1.0-beta.1");
  expect(nextCycle.versions["1.1.0"].vscode).toEqual({
    version: "1.0.1000",
    serverVersion: "1.1.0-beta.1",
  });
});

test("refuses to infer a missing stored preview allocation", () => {
  const preview = advanceDocsVersion(current, "1.0.0-beta.1");
  delete preview.versions["1.0.0"].vscode;
  expect(() => advanceDocsVersion(preview, "1.0.0-beta.2")).toThrow(
    "Missing stored VS Code preview version",
  );
});

test.each([
  ["0.19.1000", "doesn't match"],
  ["0.20.999", "Invalid stored"],
  ["0.20.1e3", "Invalid stored"],
  ["0.20.9007199254740991", "exhausted"],
])("rejects invalid stored VS Code preview allocation %s", (version, error) => {
  const preview = advanceDocsVersion(current, "1.0.0-beta.1");
  preview.versions["1.0.0"].vscode.version = version;
  expect(() => advanceDocsVersion(preview, "1.0.0-beta.2")).toThrow(error);
});

test("stable patches update one line, and direct minors and majors rotate current", () => {
  expect(() => advanceDocsVersion(current, "0.20.1")).toThrow("already current");
  const patch = advanceDocsVersion(current, "0.20.2");
  expect(patch.latest).toBe("0.20");
  expect(patch.versions["0.20"].release).toBe("0.20.2");
  expect(Object.keys(patch.versions)).toEqual(["0.18", "0.20"]);
  const minor = advanceDocsVersion(patch, "0.21.0");
  const major = advanceDocsVersion(minor, "1.0.0");
  expect(major.latest).toBe("1.0");
  expect(major.versions["0.20"].release).toBe("0.20.2");
  expect(major.versions["0.21"].release).toBe("0.21.0");
  expect(major.versions["0.21"].label).toBe("0.21");
});

test.each([
  ["1.0.0-alpha.1", undefined, "alpha"],
  ["1.0.0-beta.2", undefined, "beta"],
  ["1.0.0-rc.3", undefined, "rc"],
  ["1.0.0-0", undefined, "next"],
  ["1.0.0-beta.2", "canary", "canary"],
  ["1.0.0", undefined, "latest"],
])("selects npm channel for %s", (version, requested, expected) => {
  expect(releaseChannel(version, requested).npmTag).toBe(expected);
});

test.each([
  ["1.0.0-beta.1", "latest"],
  ["1.0.0", "beta"],
  ["1.0.0-beta.1", "--bad"],
  ["1.0.0-beta.1", "../bad"],
  ["1.0.0+build", undefined],
  ["1.0", undefined],
  ["01.0.0", undefined],
])("rejects incompatible versions and npm tags: %s %s", (version, tag) => {
  expect(() => releaseChannel(version, tag)).toThrow(Error);
});

test("rejects regressions while allowing patch previews beside current", () => {
  expect(() => advanceDocsVersion(current, "0.19.1")).toThrow("older than current");
  const patchPreview = advanceDocsVersion(current, "0.20.2-beta.1");
  expect(patchPreview.next).toBe("next");
  expect(patchPreview.versions.next.label).toBe("0.20.2 (next)");
  expect(patchPreview.versions["0.20"]).toEqual(current.versions["0.20"]);
  const patchStable = advanceDocsVersion(patchPreview, "0.20.2");
  expect(patchStable.latest).toBe("0.20");
  expect(patchStable.next).toBeUndefined();
  expect(patchStable.versions).not.toHaveProperty("next");
  const preview = advanceDocsVersion(current, "1.0.0-beta.10");
  expect(() => advanceDocsVersion(preview, "1.0.0-beta.2")).toThrow("older than next");
  const patched = advanceDocsVersion(preview, "0.20.2");
  expect(patched.latest).toBe("0.20");
  expect(patched.next).toBe(preview.next);
  expect(patched.versions[patched.next]).toEqual(preview.versions[preview.next]);
  expect(patched.versions["0.20"].release).toBe("0.20.2");
  const nextBeta = advanceDocsVersion(patched, "1.0.0-beta.11");
  expect(nextBeta.versions[nextBeta.next].vscode.version).toBe("0.20.1001");
  expect(() => advanceDocsVersion(preview, "0.21.0")).toThrow("release branch");
  const laterPatchPreview = advanceDocsVersion(current, "0.20.3-beta.1");
  const earlierPatch = advanceDocsVersion(laterPatchPreview, "0.20.2");
  expect(earlierPatch.versions[earlierPatch.next]).toEqual(
    laterPatchPreview.versions[laterPatchPreview.next],
  );
  expect(advanceDocsVersion(earlierPatch, "0.20.3").next).toBeUndefined();
});

test.each([
  ["1.0.0-alpha.9", "1.0.0-alpha.10"],
  ["1.0.0-alpha", "1.0.0-alpha.1"],
  ["1.0.0-1", "1.0.0-alpha"],
  ["1.0.0-beta.99999999999999999998", "1.0.0-beta.99999999999999999999"],
  ["1.0.0-beta-beta", "1.0.0-beta-zeta"],
  ["1.0.0-rc.1", "1.0.0"],
  ["1.0.0", "1.0.1"],
])("orders releases %s before %s", (left, right) => {
  expect(compareReleases(left, right)).toBe(-1);
  expect(compareReleases(right, left)).toBe(1);
  expect(compareReleases(left, left)).toBe(0);
});
