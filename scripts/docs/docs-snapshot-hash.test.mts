import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import {
  hashSnapshotFiles,
  PROVENANCE_PATH,
  readSnapshotTree,
  SnapshotProvenance,
  writeSnapshotProvenance,
} from "./docs-snapshot-hash.mts";

const directories: string[] = [];

afterEach(() => {
  for (const root of directories.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

function directory() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-hash-"));
  directories.push(root);
  return root;
}

function provenance(root: string) {
  const value: unknown = JSON.parse(readFileSync(join(root, PROVENANCE_PATH), "utf8"));
  return SnapshotProvenance.assert(value);
}

test("hashes ignore file order and provenance without changing the input order", () => {
  const files = [
    { path: "guide/intro.md", content: Buffer.from("intro\n") },
    { path: "index.md", content: Buffer.from("index\n") },
    { path: PROVENANCE_PATH, content: Buffer.from("old provenance") },
  ];

  expect(hashSnapshotFiles(files)).toBe(hashSnapshotFiles(files.toReversed()));
  expect(hashSnapshotFiles(files)).toBe(hashSnapshotFiles(files.slice(0, 2)));
  expect(files.map(({ path }) => path)).toEqual(["guide/intro.md", "index.md", PROVENANCE_PATH]);
});

test("hashes distinguish file paths, binary content, and path/content boundaries", () => {
  const original = hashSnapshotFiles([{ path: "index.md", content: Buffer.from([0, 255]) }]);

  expect(hashSnapshotFiles([{ path: "other.md", content: Buffer.from([0, 255]) }])).not.toBe(
    original,
  );
  expect(hashSnapshotFiles([{ path: "index.md", content: Buffer.from([0, 254]) }])).not.toBe(
    original,
  );
  expect(hashSnapshotFiles([{ path: "a", content: Buffer.from("bc") }])).not.toBe(
    hashSnapshotFiles([{ path: "ab", content: Buffer.from("c") }]),
  );
});

test("reads nested files with POSIX-relative paths and unchanged binary bytes", () => {
  const root = directory();
  mkdirSync(join(root, "guide"));
  writeFileSync(join(root, "index.md"), "index\n");
  writeFileSync(join(root, "guide/binary.bin"), Buffer.from([0, 255, 13, 10]));

  expect(readSnapshotTree(root)).toEqual(
    expect.arrayContaining([
      { path: "index.md", content: Buffer.from("index\n") },
      { path: "guide/binary.bin", content: Buffer.from([0, 255, 13, 10]) },
    ]),
  );
  expect(readSnapshotTree(root)).toHaveLength(2);
});

test("refuses symbolic links instead of following them into a snapshot", () => {
  const root = directory();
  writeFileSync(join(root, "index.md"), "index\n");
  symlinkSync("index.md", join(root, "link.md"));

  expect(() => readSnapshotTree(root)).toThrow(
    "Docs snapshots can only contain files and directories: link.md",
  );
});

test("writes repeatable provenance after removing ignored metadata at every depth", () => {
  const root = directory();
  mkdirSync(join(root, "guide"));
  writeFileSync(join(root, "index.md"), "index\n");
  writeFileSync(join(root, ".DS_Store"), "metadata");
  writeFileSync(join(root, "guide/.DS_Store"), "nested metadata");

  writeSnapshotProvenance(root, "source-1");

  expect(existsSync(join(root, ".DS_Store"))).toBe(false);
  expect(existsSync(join(root, "guide/.DS_Store"))).toBe(false);
  expect(readFileSync(join(root, "index.md"), "utf8")).toBe("index\n");

  const first = provenance(root);

  expect(first).toEqual({ source: "source-1", hash: hashSnapshotFiles(readSnapshotTree(root)) });

  writeSnapshotProvenance(root, "source-2");

  expect(provenance(root)).toEqual({ ...first, source: "source-2" });
});

test("preserves existing provenance when its replacement source is invalid", () => {
  const root = directory();
  writeFileSync(join(root, "index.md"), "index\n");
  writeSnapshotProvenance(root, "source-1");
  const previous = readFileSync(join(root, PROVENANCE_PATH), "utf8");

  expect(() => writeSnapshotProvenance(root, "")).toThrow("source");
  expect(readFileSync(join(root, PROVENANCE_PATH), "utf8")).toBe(previous);
});

test("provenance CLI requires explicit acceptance", () => {
  const result = spawnSync(process.execPath, [resolve("scripts/docs/docs-snapshot-hash.mts")], {
    encoding: "utf8",
  });

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("Usage: node scripts/docs/docs-snapshot-hash.mts --accept");
});

test("acceptance CLI resolves its checkout independently of the caller directory", () => {
  const root = directory();
  const current = join(root, "docs/current");
  const scripts = join(root, "scripts/docs");
  mkdirSync(current, { recursive: true });
  mkdirSync(scripts, { recursive: true });
  writeFileSync(join(current, "index.md"), "accepted\n");
  copyFileSync(
    resolve("scripts/docs/docs-snapshot-hash.mts"),
    join(scripts, "docs-snapshot-hash.mts"),
  );
  symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
  execFileSync("git", ["init", "-q"], { cwd: root });
  execFileSync(
    "git",
    [
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.invalid",
      "-c",
      "core.hooksPath=/dev/null",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "--allow-empty",
      "-qm",
      "fixture",
    ],
    { cwd: root },
  );
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const result = spawnSync(
    process.execPath,
    [join(scripts, "docs-snapshot-hash.mts"), "--accept"],
    {
      cwd: tmpdir(),
      encoding: "utf8",
    },
  );

  expect(result.status).toBe(0);
  expect(result.stderr).toBe("");
  expect(result.stdout).toContain(`Recorded docs/current provenance at ${head}`);
  expect(provenance(current)).toEqual({
    source: head,
    hash: hashSnapshotFiles(readSnapshotTree(current)),
  });
});
