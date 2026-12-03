import { mkdirSync, mkdtempSync, rmSync, symlinkSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { checkSiteBudget } from "../../.vitepress/plugins/site-budget/index.js";

test("counts the whole site and reports oversized HTML without rejecting it", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-site-budget-"));
  try {
    mkdirSync(join(root, "nested"));
    writeFileSync(join(root, "nested", "page.html"), "é".repeat(30_001));
    writeFileSync(join(root, "index.html"), "x".repeat(60_000));
    writeFileSync(join(root, "asset.js"), "x".repeat(60_001));
    expect(checkSiteBudget(root)).toEqual({
      bytes: 180_003,
      oversizedPages: 1,
      largestPage: { path: join("nested", "page.html"), bytes: 60_002 },
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("enforces the complete site's exact byte limit", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-site-budget-"));
  try {
    const file = join(root, "large.bin");
    writeFileSync(file, "");
    truncateSync(file, 200_000_000);
    expect(checkSiteBudget(root).bytes).toBe(200_000_000);
    truncateSync(file, 200_000_001);
    expect(() => checkSiteBudget(root)).toThrow("200000001 bytes");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects links that could hide output from the size check", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-site-budget-"));
  try {
    symlinkSync("missing", join(root, "asset"));
    expect(() => checkSiteBudget(root)).toThrow("Unsupported site output entry");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
