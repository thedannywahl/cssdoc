import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

const temporary = [];
const script = resolve("scripts/prepare-benchmark-results.mjs");

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

test("removes old JSON reports but leaves unrelated files and directories untouched", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-bench-prepare-"));
  temporary.push(dir);
  const reports = join(dir, ".bench-reports");
  mkdirSync(join(reports, "nested.json"), { recursive: true });
  writeFileSync(join(reports, "old.json"), "{}");
  writeFileSync(join(reports, "notes.txt"), "keep");
  const result = spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" });
  expect(result.status).toBe(0);
  expect(existsSync(join(reports, "old.json"))).toBe(false);
  expect(existsSync(join(reports, "notes.txt"))).toBe(true);
  expect(existsSync(join(reports, "nested.json"))).toBe(true);
});

test("creates the report directory when it doesn't exist", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-bench-prepare-"));
  temporary.push(dir);
  const result = spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" });
  expect(result.status).toBe(0);
  expect(existsSync(join(dir, ".bench-reports"))).toBe(true);
});
