import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { parseCoverageReport } from "./check-coverage-ratchet.mts";

const temporary: string[] = [];
const script = resolve("scripts/coverage/check-coverage-ratchet.mts");
const env = { ...process.env };
delete env.GITHUB_STEP_SUMMARY;
const floors = {
  "packages/core": [85, 70],
  "packages/regex": [95, 95],
  "packages/index": [80, 70],
  "packages/providers": [75, 60],
  "packages/lint-core": [90, 70],
  "emitters/markdown": [88, 70],
  "emitters/html": [80, 55],
  "emitters/json": [95, 95],
  "emitters/llms": [80, 50],
};

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function packageReport(): {
  packages: Record<string, { lines: { pct: number | null }; branches: { pct: number | null } }>;
} {
  return {
    packages: Object.fromEntries(
      Object.entries(floors).map(([name, [lines, branches]]) => [
        name,
        { lines: { pct: lines }, branches: { pct: branches } },
      ]),
    ),
  };
}

function runRatchet(report: unknown, enforce = false, writeSummary = false) {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-coverage-ratchet-"));
  temporary.push(dir);
  const file = join(dir, "package-summary.json");
  const summary = join(dir, "github-summary.md");
  writeFileSync(file, JSON.stringify(report));
  const result = spawnSync(process.execPath, [script, file, ...(enforce ? ["--enforce"] : [])], {
    encoding: "utf8",
    env: { ...env, ...(writeSummary ? { GITHUB_STEP_SUMMARY: summary } : {}) },
  });
  return { result, summary };
}

test("enforces exact package boundaries and appends the report to the job summary", () => {
  const { result, summary } = runRatchet(packageReport(), true, true);

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("All configured package floors are met.");
  expect(result.stdout).toContain("| packages/core | 85% | 85% | 70% | 70% | Pass |");
  expect(readFileSync(summary, "utf8")).toContain("Coverage ratchet (enforced)");
});

test("reports missing and below-floor metrics without blocking advisory runs", () => {
  const report = packageReport();
  report.packages["packages/core"].branches.pct = 69.99;
  report.packages["packages/index"].lines.pct = null;
  delete report.packages["packages/regex"];
  const { result } = runRatchet(report);

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("3 package floors not met");
  expect(result.stdout).toContain("packages/regex is missing");
  expect(result.stdout).toContain("packages/core: lines 85%, branches 69.99%");
  expect(result.stdout).toContain("| packages/index | n/a | 80% | 70% | 70% | Below floor |");
  expect(runRatchet(report, true).result.status).toBe(1);
});

test.each([
  [null, "Invalid package coverage report"],
  [{ packages: { example: null } }, "Invalid package coverage metrics for example"],
  [{ packages: { example: {} } }, "Missing lines coverage for example"],
  [{ packages: { example: { lines: { pct: -1 } } } }, "Invalid lines coverage for example"],
  [{ packages: { example: { lines: { pct: 101 } } } }, "Invalid lines coverage for example"],
  [{ packages: { example: { lines: { pct: "90" } } } }, "Invalid lines coverage for example"],
  [{ packages: { example: { lines: { pct: Number.NaN } } } }, "Invalid lines coverage for example"],
  [{ packages: { example: { lines: { pct: Infinity } } } }, "Invalid lines coverage for example"],
  [
    { packages: { example: { lines: { pct: 100 }, branches: { pct: -1 } } } },
    "Invalid branches coverage for example",
  ],
])("rejects malformed package coverage reports", (report, message) => {
  expect(() => parseCoverageReport(report, "report.json")).toThrow(message);
});

test("the CLI rejects malformed reports", () => {
  const { result } = runRatchet({ packages: { example: {} } });

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Missing lines coverage for example");
});
