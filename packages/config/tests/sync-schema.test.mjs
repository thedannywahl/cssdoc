import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vite-plus/test";

import { findSchemaDrift } from "../../../scripts/generation/sync-schema.mts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

vi.mock(import("node:fs"), async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, readFileSync: vi.fn(original.readFileSync) };
});

test("detects both missing and modified schema mirrors", () => {
  const original = vi.mocked(readFileSync).getMockImplementation();
  if (!original) throw new Error("Missing file reader");
  vi.mocked(readFileSync).mockImplementation((path, ...args) => {
    if (path === resolve(root, "schemas/cssdoc.schema.json")) throw new Error("missing mirror");
    if (path === resolve(root, "servers/vscode/schemas/cssdoc.schema.json")) return "stale";
    return original(path, ...args);
  });
  try {
    expect(findSchemaDrift()).toEqual([
      "servers/vscode/schemas/cssdoc.schema.json",
      "schemas/cssdoc.schema.json",
    ]);
  } finally {
    vi.mocked(readFileSync).mockImplementation(original);
  }
});

test("schema check command succeeds without modifying the mirrors", () => {
  const result = spawnSync(process.execPath, ["scripts/generation/sync-schema.mts", "--check"], {
    cwd: root,
    encoding: "utf8",
  });

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("cssdoc.schema.json in sync across 3 locations");
});

test("the schema command reports drift and regenerates all mirrors", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-schema-command-"));
  const preload = join(dir, "preload.cjs");
  const recorded = join(dir, "writes.json");
  const stale = resolve(root, "schemas/cssdoc.schema.json");
  try {
    writeFileSync(
      preload,
      `const fs = require("node:fs");
const { syncBuiltinESMExports } = require("node:module");
const read = fs.readFileSync;
const write = fs.writeFileSync;
const writes = [];
fs.readFileSync = function(path, ...args) {
  if (process.argv.includes("--check") && path === ${JSON.stringify(stale)}) return "stale";
  return read.call(fs, path, ...args);
};
fs.writeFileSync = function(path, contents) { writes.push([path, contents]); };
process.on("exit", () => write.call(fs, ${JSON.stringify(recorded)}, JSON.stringify(writes)));
syncBuiltinESMExports();
`,
    );
    const invoke = (...args) =>
      spawnSync(
        process.execPath,
        ["--require", preload, "scripts/generation/sync-schema.mts", ...args],
        {
          cwd: root,
          encoding: "utf8",
        },
      );
    const check = invoke("--check");

    expect(check.status).toBe(1);
    expect(check.stderr).toContain("schemas/cssdoc.schema.json");
    expect(JSON.parse(readFileSync(recorded, "utf8"))).toEqual([]);

    const update = invoke();

    expect(update.status).toBe(0);

    const writes = JSON.parse(readFileSync(recorded, "utf8"));

    expect(writes.map(([path]) => path)).toEqual([
      resolve(root, "packages/config/cssdoc.schema.json"),
      resolve(root, "servers/vscode/schemas/cssdoc.schema.json"),
      stale,
    ]);
    expect(writes.every(([, contents]) => contents === readFileSync(stale, "utf8"))).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
