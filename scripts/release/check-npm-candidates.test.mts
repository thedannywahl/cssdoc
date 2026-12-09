import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { beforeEach, expect, test, vi } from "vite-plus/test";

import { checkNpmCandidates } from "./check-npm-candidates.mts";
import { readNpmCandidates } from "./npm-candidates.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));
vi.mock(import("./npm-candidates.mts"), () => ({
  readNpmCandidates: vi.fn<typeof readNpmCandidates>(),
}));

beforeEach(() => {
  vi.mocked(execFileSync).mockReset();
  vi.mocked(readNpmCandidates)
    .mockReset()
    .mockReturnValue({
      directory: "/fixture/verified",
      manifest: {
        schemaVersion: 1,
        sourceSha: "a".repeat(40),
        dirty: false,
        node: "v26.0.0",
        platform: "linux",
        architecture: "x64",
        directory: "fixture",
        artifacts: ["core", "html"].map((name) => ({
          name: `@cssdoc/${name}`,
          version: "1.0.0",
          filename: `${name}.tgz`,
          size: 1,
          sha256: "0".repeat(64),
        })),
      },
    });
});

test("strict publint and a single ATTW JSON call consume each verified tarball", () => {
  vi.mocked(execFileSync).mockReturnValue('{"analysis":{"types":{"resolvedVersion":"1.0.0"}}}');
  checkNpmCandidates("/fixture");

  expect(readNpmCandidates).toHaveBeenCalledWith("/fixture");
  expect(execFileSync).toHaveBeenCalledTimes(4);

  for (const [index, name] of ["core", "html"].entries()) {
    const tarball = `/fixture/verified/${name}.tgz`;

    expect(vi.mocked(execFileSync).mock.calls[index * 2]).toEqual([
      "vp",
      ["exec", "publint", "--strict", tarball],
      { cwd: "/fixture", stdio: "inherit" },
    ]);
    expect(vi.mocked(execFileSync).mock.calls[index * 2 + 1][1]).toEqual([
      "exec",
      "attw",
      "--profile",
      "esm-only",
      "--no-definitely-typed",
      "--no-summary",
      "--format",
      "json",
      tarball,
    ]);
  }
});

test("doesn't run validators when candidate verification fails", () => {
  vi.mocked(readNpmCandidates).mockImplementation(() => {
    throw new Error("checksum mismatch");
  });

  expect(() => checkNpmCandidates("/fixture")).toThrow("checksum mismatch");
  expect(execFileSync).not.toHaveBeenCalled();
});

test("CLI refuses a checkout without verified candidate inputs", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-candidate-cli-"));
  try {
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL("./check-npm-candidates.mts", import.meta.url))],
      { cwd: directory, encoding: "utf8" },
    );

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(".release-artifacts");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("propagates strict validator failures without continuing to another package", () => {
  vi.mocked(execFileSync).mockImplementation(() => {
    throw new Error("strict validator failed");
  });

  expect(() => checkNpmCandidates("/fixture")).toThrow("strict validator failed");
  expect(execFileSync).toHaveBeenCalledOnce();
});

test.each([
  ["{}", "analysis must"],
  ['{"analysis":{"types":null}}', "ATTW found no type declarations"],
  ["not JSON", "JSON"],
])("rejects missing declarations or malformed ATTW reports: %s", (report, message) => {
  vi.mocked(execFileSync).mockReturnValue(report);

  expect(() => checkNpmCandidates("/fixture")).toThrow(message);
  expect(execFileSync).toHaveBeenCalledTimes(2);
});
