import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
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

import { assertSafeNpmArchive, packNpmCandidates, readNpmCandidates } from "./npm-candidates.mts";

vi.mock(import("node:child_process"), async (original) => {
  const native = await original();
  return { ...native, execFileSync: vi.fn(native.execFileSync) };
});
const directories = [];

afterEach(() => {
  vi.mocked(execFileSync).mockReset();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

async function fixture() {
  const native = await vi.importActual("node:child_process");
  const root = mkdtempSync(join(tmpdir(), "cssdoc-candidate-set-"));
  directories.push(root);
  writeFileSync(join(root, "package.json"), '{"name":"fixture","version":"1.0.0","private":true}');
  writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n");
  writeFileSync(join(root, ".gitignore"), ".release-artifacts/\n");
  for (const name of ["core", "html"]) {
    mkdirSync(join(root, "packages", name), { recursive: true });
    writeFileSync(
      join(root, "packages", name, "package.json"),
      JSON.stringify({
        name: `@cssdoc/${name}`,
        version: "1.0.0",
        ...(name === "html" ? { dependencies: { "@cssdoc/core": "1.0.0" } } : {}),
      }),
    );
  }
  native.execFileSync("git", ["init", "-q"], { cwd: root });
  native.execFileSync("git", ["add", "."], { cwd: root });
  native.execFileSync(
    "git",
    [
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "-qm",
      "fixture",
    ],
    { cwd: root },
  );
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    if (command !== "vp") return native.execFileSync(command, args, options);
    const staging = mkdtempSync(join(tmpdir(), "cssdoc-pack-fixture-"));
    try {
      mkdirSync(join(staging, "package"));
      writeFileSync(
        join(staging, "package/package.json"),
        readFileSync(join(options.cwd, "package.json")),
      );
      native.execFileSync("tar", ["-czf", args[3], "-C", staging, "package"]);
      return "";
    } finally {
      rmSync(staging, { recursive: true, force: true });
    }
  });
  packNpmCandidates(root);
  const pointer = join(root, ".release-artifacts/npm/candidates.json");
  const manifest = JSON.parse(readFileSync(pointer, "utf8"));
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
  for (const [change, message] of [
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
      "Unexpected npm candidate",
    ],
  ]) {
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
