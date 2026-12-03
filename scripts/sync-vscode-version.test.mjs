import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { syncVsCodeVersion } from "./sync-vscode-version.mts";

vi.mock(import("node:child_process"), () => ({ execFileSync: vi.fn() }));
const directories = [];
afterEach(() => {
  vi.resetAllMocks();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture(serverVersion) {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-vscode-release-"));
  directories.push(root);
  mkdirSync(join(root, "servers/language-server"), { recursive: true });
  mkdirSync(join(root, "servers/vscode"), { recursive: true });
  writeFileSync(
    join(root, "servers/language-server/package.json"),
    JSON.stringify({ version: serverVersion }),
  );
  const manifest = join(root, "servers/vscode/package.json");
  writeFileSync(manifest, JSON.stringify({ name: "cssdoc-vscode", version: serverVersion }));
  return { root, manifest };
}

test("derives preview allocation from prior tags, including on a tagged retry", () => {
  const { root, manifest } = fixture("1.0.0-beta.2");
  vi.mocked(execFileSync).mockReturnValue(
    "v0.19.0\nv0.20.1\nv1.0.0-beta.1\nv1.0.0-beta.2\nv1.0.0-beta.3\nv1.1.0-alpha.1\nvnot-semver\n",
  );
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
  vi.mocked(execFileSync).mockReturnValue("v0.20.1\nv0.21.0-beta.1\n");
  syncVsCodeVersion(root);
  expect(JSON.parse(readFileSync(manifest, "utf8"))).toMatchObject({
    version: "0.20.1000",
    cssdoc: { serverVersion: "1.0.0-beta.1" },
  });
});

test("rejects previews without a stable tag and leaves the manifest unchanged", () => {
  const { root, manifest } = fixture("1.0.0-beta.1");
  const before = readFileSync(manifest, "utf8");
  vi.mocked(execFileSync).mockReturnValue("v1.0.0-beta.1\n");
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
