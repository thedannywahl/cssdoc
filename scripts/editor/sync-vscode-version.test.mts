import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type } from "arktype";
import { afterEach, expect, test, vi } from "vite-plus/test";

import { syncVsCodeVersion } from "./sync-vscode-version.mts";

vi.mock(import("node:child_process"), async (importOriginal) => {
  const original = { ...(await importOriginal()) };
  vi.spyOn(original, "execFileSync").mockReturnValue("");
  return original;
});
const directories: string[] = [];
const VersionedManifest = type({ version: "string" });

afterEach(() => {
  vi.resetAllMocks();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** Answers git as a complete clone whose tags (in creation order) all exist on origin. */
function mockTags(
  tags: string[],
  { shallow = false, remote = tags }: { shallow?: boolean; remote?: string[] } = {},
) {
  vi.mocked(execFileSync).mockImplementation((_command, args) => {
    if (args?.[0] === "rev-parse") return shallow ? "true\n" : "false\n";
    if (args?.[0] === "ls-remote") return remote.map((tag) => `0\trefs/tags/${tag}\n`).join("");
    return tags.map((tag) => `${tag}\n`).join("");
  });
}

function fixture(serverVersion: string, extensionVersion = serverVersion) {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-vscode-release-"));
  directories.push(root);
  mkdirSync(join(root, "servers/language-server"), { recursive: true });
  mkdirSync(join(root, "servers/vscode"), { recursive: true });
  writeFileSync(
    join(root, "servers/language-server/package.json"),
    JSON.stringify({ version: serverVersion }),
  );
  const manifest = join(root, "servers/vscode/package.json");
  writeFileSync(
    manifest,
    JSON.stringify({
      name: "cssdoc-vscode",
      version: extensionVersion,
      ...(extensionVersion === serverVersion ? {} : { cssdoc: { serverVersion } }),
    }),
  );
  return { root, manifest };
}

test("derives preview allocation from prior tags, including on a tagged retry", () => {
  const { root, manifest } = fixture("1.0.0-beta.2");
  mockTags([
    "v0.19.0",
    "v0.20.1",
    "v1.0.0-beta.1",
    "v1.0.0-beta.2",
    "v1.0.0-beta.3",
    "v1.1.0-alpha.1",
    "vnot-semver",
  ]);

  expect(() => syncVsCodeVersion(root, true)).toThrow("does not match");

  syncVsCodeVersion(root);

  expect(JSON.parse(readFileSync(manifest, "utf8"))).toEqual({
    name: "cssdoc-vscode",
    version: "0.20.1001",
    cssdoc: { serverVersion: "1.0.0-beta.2" },
  });
  expect(() => syncVsCodeVersion(root, true)).not.toThrow();
});

test("allocates the first preview without depending on documentation registry state", () => {
  const { root, manifest } = fixture("1.0.0-beta.1");
  mockTags(["v0.20.1"]);
  syncVsCodeVersion(root);

  expect(JSON.parse(readFileSync(manifest, "utf8"))).toMatchObject({
    version: "0.20.1000",
    cssdoc: { serverVersion: "1.0.0-beta.1" },
  });
});

test("counts earlier previews from every line that shares the stable base", () => {
  const { root, manifest } = fixture("1.0.0-beta.1");
  // v0.20.2-rc.1 already holds 0.20.1000, so a 1.0 preview on the same base can't reuse it.
  mockTags(["v0.20.1", "v0.20.2-rc.1", "v0.21.0-beta.1"]);
  syncVsCodeVersion(root);

  expect(VersionedManifest.assert(JSON.parse(readFileSync(manifest, "utf8"))).version).toBe(
    "0.20.1002",
  );

  const patch = fixture("0.20.3-rc.1");
  mockTags(["v0.20.1", "v1.0.0-beta.1", "v0.20.2", "v0.20.3-rc.1"]);
  syncVsCodeVersion(patch.root);

  expect(VersionedManifest.assert(JSON.parse(readFileSync(patch.manifest, "utf8"))).version).toBe(
    "0.20.1001",
  );
});

test("allocates the next unique Marketplace patch after the published 2.0 beta", () => {
  const { root, manifest } = fixture("2.0.0-rc.1");
  mockTags([
    "v1.0.0",
    "v1.1.0-beta.1",
    "v1.1.0-beta.2",
    "v1.1.0-beta.3",
    "v1.1.0-rc.1",
    "v1.1.0-rc.2",
    "v2.0.0-beta.1",
  ]);
  syncVsCodeVersion(root);

  expect(VersionedManifest.assert(JSON.parse(readFileSync(manifest, "utf8"))).version).toBe(
    "1.0.1006",
  );
});

test("a tagged preview keeps its allocation after a later stable minor is tagged", () => {
  const { root } = fixture("1.0.0-beta.1", "0.20.1000");
  mockTags(["v0.20.1", "v1.0.0-beta.1", "v0.21.0"]);

  expect(() => syncVsCodeVersion(root, true)).not.toThrow();

  const moved = fixture("1.0.0-beta.1", "0.21.1000");

  expect(() => syncVsCodeVersion(moved.root, true)).toThrow("does not match");
});

test("an untagged preview's committed allocation stays valid as stable tags appear", () => {
  const { root, manifest } = fixture("1.0.0-beta.1", "0.20.1000");
  mockTags(["v0.20.1", "v0.21.0"]);

  expect(() => syncVsCodeVersion(root, true)).not.toThrow();

  syncVsCodeVersion(root);

  expect(VersionedManifest.assert(JSON.parse(readFileSync(manifest, "utf8"))).version).toBe(
    "0.21.1000",
  );

  for (const version of ["0.20.999", "0.22.1000", "0.20.1000"]) {
    const invalid = fixture("1.0.0-beta.2", version);
    mockTags(["v0.20.1", "v1.0.0-beta.1"]);

    expect(() => syncVsCodeVersion(invalid.root, true)).toThrow("does not match");
  }
});

test("refuses to derive previews from a shallow clone or stale tags", () => {
  const { root, manifest } = fixture("1.0.0-beta.1");
  const before = readFileSync(manifest, "utf8");
  mockTags(["v0.20.1"], { shallow: true });

  expect(() => syncVsCodeVersion(root)).toThrow("shallow clone");
  expect(() => syncVsCodeVersion(root, true)).toThrow("git fetch --unshallow --tags origin");

  mockTags([], { remote: [] });

  expect(() => syncVsCodeVersion(root, true)).toThrow("No release tags found");

  mockTags(["v0.20.1"], { remote: ["v0.20.1", "v1.0.0-beta.1"] });

  expect(() => syncVsCodeVersion(root)).toThrow("missing v1.0.0-beta.1 from origin");

  vi.mocked(execFileSync).mockImplementation((_command, args) => {
    if (args?.[0] === "ls-remote") throw new Error("offline");
    return args?.[0] === "rev-parse" ? "false\n" : "v0.20.1\n";
  });

  expect(() => syncVsCodeVersion(root)).toThrow("Can't compare release tags with origin");
  expect(readFileSync(manifest, "utf8")).toBe(before);
});

test("rejects previews without a stable tag and leaves the manifest unchanged", () => {
  const { root, manifest } = fixture("1.0.0-beta.1");
  const before = readFileSync(manifest, "utf8");
  mockTags(["v1.0.0-beta.1"]);

  expect(() => syncVsCodeVersion(root)).toThrow("No earlier stable release tag");
  expect(readFileSync(manifest, "utf8")).toBe(before);
});

test("stable releases use their package version without consulting preview tags", () => {
  const { root, manifest } = fixture("0.20.2");
  syncVsCodeVersion(root);

  expect(JSON.parse(readFileSync(manifest, "utf8"))).toMatchObject({
    version: "0.20.2",
    cssdoc: { serverVersion: "0.20.2" },
  });
  expect(execFileSync).not.toHaveBeenCalled();
  expect(() => syncVsCodeVersion(root, true)).not.toThrow();
});

test("rejects stable extension versions in the reserved preview patch range", () => {
  const { root } = fixture("1.0.1000");

  expect(() => syncVsCodeVersion(root)).toThrow("reserved preview range");
});
