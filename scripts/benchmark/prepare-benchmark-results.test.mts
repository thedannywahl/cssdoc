import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

const temporary: string[] = [];
const script = resolve("scripts/benchmark/prepare-benchmark-results.mts");

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

test("creates separate directories without removing earlier runs", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-bench-prepare-"));
  temporary.push(dir);
  const first = spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" });
  const second = spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" });

  expect(first.status).toBe(0);
  expect(second.status).toBe(0);
  expect(first.stdout).not.toBe(second.stdout);
  expect(existsSync(join(dir, first.stdout.trim()))).toBe(true);
  expect(existsSync(join(dir, second.stdout.trim()))).toBe(true);
});
