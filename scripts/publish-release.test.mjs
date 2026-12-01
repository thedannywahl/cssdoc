import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { publishRelease } from "./publish-release.mts";

vi.mock(import("node:child_process"), () => ({ execFileSync: vi.fn() }));
const directories = [];
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture(version, npmTag) {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-publish-"));
  directories.push(root);
  mkdirSync(join(root, "docs/.vitepress"), { recursive: true });
  writeFileSync(join(root, "package.json"), JSON.stringify({ version }));
  const prerelease = version.includes("-");
  writeFileSync(
    join(root, "docs/.vitepress/versions.jsonc"),
    "// Release-managed file. Do not edit manually.\n" +
      JSON.stringify({
        latest: "current",
        ...(prerelease ? { next: "next" } : {}),
        versions: {
          [prerelease ? "next" : "current"]: {
            release: version,
            npmTag,
            path: "src",
            runtime: "workspace",
            label: "test",
          },
        },
      }),
  );
  vi.stubEnv("GITHUB_REF_NAME", `v${version}`);
  return root;
}

test.each([
  ["1.0.0-beta.1", "beta"],
  ["1.0.0-beta.2", "canary"],
  ["1.0.0", "latest"],
])("publishes %s only to the committed %s channel", (version, tag) => {
  const root = fixture(version, tag);
  publishRelease(root, "--dry-run");
  expect(execFileSync).toHaveBeenCalledWith(
    "vp",
    [
      "pm",
      "publish",
      "-r",
      "--provenance",
      "--access",
      "public",
      "--no-git-checks",
      "--tag",
      tag,
      "--dry-run",
    ],
    { cwd: root, stdio: "inherit" },
  );
});

test.each([
  ["1.0.0-beta.1", "beta", "true"],
  ["1.0.0", "latest", "false"],
])("reports GitHub release metadata for %s without publishing", (version, tag, prerelease) => {
  const root = fixture(version, tag);
  const output = vi.spyOn(console, "log").mockReturnValue(undefined);
  publishRelease(root, "--metadata");
  expect(output).toHaveBeenCalledWith(`npm-tag=${tag}\nprerelease=${prerelease}`);
  expect(execFileSync).not.toHaveBeenCalled();
});

test("rejects unprepared channels, tag mismatches, and unsafe npm channels before publication", () => {
  const root = fixture("1.0.0-beta.1", "latest");
  expect(() => publishRelease(root)).toThrow("Invalid npm tag");
  const valid = fixture("1.0.0-beta.1", "beta");
  vi.stubEnv("GITHUB_REF_NAME", "v1.0.0");
  expect(() => publishRelease(valid)).toThrow("does not match");
  writeFileSync(join(valid, "package.json"), '{"version":"1.0.0-beta.2"}');
  expect(() => publishRelease(valid)).toThrow("No prepared publication channel");
  expect(execFileSync).not.toHaveBeenCalled();
});
