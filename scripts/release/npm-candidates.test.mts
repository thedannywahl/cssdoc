import { execFileSync } from "node:child_process";
import type * as ChildProcess from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { candidateCheckout, packFixtureArchive } from "./fixtures/candidate-checkout.mts";
import { removeFixtureDirectories } from "./fixtures/test-directories.mts";
import {
  assertSafeNpmArchive,
  CandidateSet,
  packNpmCandidates,
  readNpmCandidates,
} from "./npm-candidates.mts";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn<() => never>(() => {
    throw new Error("Unexpected child process call");
  }),
}));
const directories: string[] = [];

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  removeFixtureDirectories(directories);
});

async function fixture() {
  const native = await vi.importActual<typeof ChildProcess>("node:child_process");
  const executeFixture = (command: string, args: string[], options?: { cwd?: string }) =>
    native.execFileSync(command, args, { ...options, encoding: "utf8" });
  const root = candidateCheckout(executeFixture, directories);
  vi.mocked(execFileSync).mockImplementation((command, args = [], options = {}) => {
    if (command !== "vp") {
      if (typeof command !== "string") throw new TypeError("Unexpected command type.");
      return native.execFileSync(command, args, options);
    }
    if (typeof options.cwd !== "string") {
      throw new TypeError("Package pack command omitted its working directory.");
    }
    return packFixtureArchive(executeFixture, [...args], options.cwd);
  });
  packNpmCandidates(root);
  const pointer = join(root, ".release-artifacts/npm/candidates.json");
  const manifest = CandidateSet.assert(JSON.parse(readFileSync(pointer, "utf8")));
  return { root, pointer, manifest, native };
}

test("packages once and verifies the same complete candidate set without repacking", async () => {
  const { root, manifest } = await fixture();
  const candidates = readNpmCandidates(root);

  expect(candidates.manifest).toEqual(manifest);
  expect(manifest.dirty).toBe(false);
  expect(manifest.artifacts.map(({ name }) => name).sort()).toEqual([
    "@cssdoc/core",
    "@cssdoc/html",
  ]);
  expect(vi.mocked(execFileSync).mock.calls.filter(([command]) => command === "vp")).toHaveLength(
    2,
  );
});

test("rejects stale, duplicate, forged, unsafe, or modified candidates", async () => {
  const { root, pointer, manifest } = await fixture();
  const cases: Array<[Partial<typeof CandidateSet.infer>, string]> = [
    [{ sourceSha: "0".repeat(40) }, "different commit"],
    [{ directory: "../outside" }, "Unsafe npm candidate directory"],
    [{ artifacts: [...manifest.artifacts, manifest.artifacts[0]] }, "duplicate npm candidate"],
    [{ artifacts: [manifest.artifacts[0]] }, "npm candidate package set"],
    [
      { artifacts: [{ ...manifest.artifacts[0], version: "2.0.0" }, manifest.artifacts[1]] },
      "Unexpected npm candidate",
    ],
    [
      { artifacts: [{ ...manifest.artifacts[0], name: "@cssdoc/unknown" }, manifest.artifacts[1]] },
      "Unexpected npm candidate",
    ],
    [
      {
        artifacts: [
          { ...manifest.artifacts[0], size: manifest.artifacts[0].size + 1 },
          manifest.artifacts[1],
        ],
      },
      "checksum mismatch",
    ],
    [
      { artifacts: [{ ...manifest.artifacts[0], sha256: "0".repeat(64) }, manifest.artifacts[1]] },
      "checksum mismatch",
    ],
    [
      {
        artifacts: [
          { ...manifest.artifacts[0], filename: "../../outside.tgz" },
          manifest.artifacts[1],
        ],
      },
      "Unsafe npm archive filename",
    ],
  ];
  for (const [change, message] of cases) {
    writeFileSync(pointer, JSON.stringify({ ...manifest, ...change }));

    expect(() => readNpmCandidates(root)).toThrow(message);
  }
  writeFileSync(pointer, JSON.stringify(manifest));
  const archive = join(
    root,
    ".release-artifacts/npm",
    manifest.directory,
    manifest.artifacts[0].filename,
  );
  writeFileSync(archive, "modified candidate bytes");

  expect(() => readNpmCandidates(root)).toThrow("checksum mismatch");
});

test("rejects symlink pointers and a checkout modified after packing", async () => {
  const { root, pointer, manifest } = await fixture();
  unlinkSync(pointer);
  const target = join(root, ".release-artifacts/target.json");
  writeFileSync(target, JSON.stringify(manifest));
  symlinkSync(target, pointer);

  expect(() => readNpmCandidates(root)).toThrow("pointer is not a regular file");

  unlinkSync(pointer);
  writeFileSync(pointer, JSON.stringify(manifest));
  writeFileSync(join(root, "package.json"), '{"name":"modified","version":"1.0.0","private":true}');

  expect(() => readNpmCandidates(root)).toThrow("Source changed after candidate packing");
});

test("failed packing preserves the previously verified candidate pointer and removes partial output", async () => {
  const { root, pointer, manifest } = await fixture();
  const output = join(root, ".release-artifacts/npm");
  const before = readdirSync(output).sort();
  const run = vi.mocked(execFileSync).getMockImplementation();
  if (!run) throw new Error("Missing package command fixture.");
  vi.mocked(execFileSync).mockImplementation((...args) => {
    if (args[0] === "vp") throw new Error("packing failed");
    return run(...args);
  });

  expect(() => packNpmCandidates(root)).toThrow("packing failed");
  expect(JSON.parse(readFileSync(pointer, "utf8"))).toEqual(manifest);
  expect(readdirSync(output).sort()).toEqual(before);
  expect(readNpmCandidates(root).manifest).toEqual(manifest);
});

test("archive validation rejects duplicate entries and links before extraction", async () => {
  const { root, native } = await fixture();
  const staging = join(root, "unsafe");
  mkdirSync(join(staging, "package"), { recursive: true });
  writeFileSync(join(staging, "package/package.json"), "{}");
  const archive = join(root, "unsafe.tgz");
  native.execFileSync("tar", [
    "-czf",
    archive,
    "-C",
    staging,
    "package/package.json",
    "package/package.json",
  ]);

  expect(() => assertSafeNpmArchive(root, archive)).toThrow("Unsafe or duplicate");

  symlinkSync("../../outside", join(staging, "package/linked"));
  native.execFileSync("tar", ["-czf", archive, "-C", staging, "package"]);

  expect(() => assertSafeNpmArchive(root, archive)).toThrow("link or special file");
});

test("refuses an output-tree symlink rather than reading or writing outside the checkout", async () => {
  const { root } = await fixture();
  rmSync(join(root, ".release-artifacts/npm"), { recursive: true, force: true });
  symlinkSync(tmpdir(), join(root, ".release-artifacts/npm"), "dir");

  expect(() => readNpmCandidates(root)).toThrow("Unsafe artifact output directory");
  expect(() => packNpmCandidates(root)).toThrow("Unsafe artifact output directory");
});
