import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { type } from "arktype";
import { afterEach, expect, test } from "vite-plus/test";

import { packageForPath, parseCoverageSummary } from "./coverage-summary.mts";

const temporary: string[] = [];
const script = resolve("scripts/coverage/summarize-coverage.mts");
const env = { ...process.env };
const Metrics = type({ "[string]": { covered: "number", total: "number", pct: "number | null" } });
const Summary = type({ overall: Metrics, packages: { "[string]": Metrics } });
const Metadata = type({ testInventory: "unknown", sourceScope: "unknown" });
delete env.GITHUB_STEP_SUMMARY;

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function metrics(covered: unknown, total: number) {
  return Object.fromEntries(
    ["statements", "branches", "functions", "lines"].map((name) => [name, { covered, total }]),
  );
}

function runSummary(summary: unknown, extraEnv: NodeJS.ProcessEnv = {}) {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-coverage-summary-"));
  temporary.push(dir);
  const report = join(dir, "coverage-summary.json");
  writeFileSync(report, JSON.stringify(summary));
  const result = spawnSync(process.execPath, [script, report], {
    encoding: "utf8",
    env: { ...env, ...extraEnv },
  });
  return { dir, result };
}

test("validates and copies coverage counts before aggregation", () => {
  const input = {
    total: metrics(1, 2),
    "packages/core/src/index.ts": metrics(1, 2),
  };
  const parsed = parseCoverageSummary(input, "report.json");

  expect(parsed.total.lines).toEqual({ covered: 1, total: 2 });
  expect(parsed.total.lines).not.toBe(input.total.lines);
  expect(() =>
    parseCoverageSummary(
      { ...input, "packages/core/src/index.ts": metrics(Number.NaN, 2) },
      "report.json",
    ),
  ).toThrow("missing valid statements counts");
});

test("classifies relative workspace paths and rejects sibling paths", () => {
  const root = resolve(".");

  expect(packageForPath("packages/core/src/index.ts", root)).toBe("packages/core");
  expect(packageForPath("docs/.vitepress/theme/editor.vue", root)).toBe("docs/.vitepress");
  expect(packageForPath("syntaxes/cssdoc/tmlanguage/scripts/generate.mts", root)).toBe(
    "syntaxes/cssdoc/tmlanguage",
  );
  expect(() => packageForPath("../outside.ts", root)).toThrow("outside the workspace");
});

test("groups authored source paths, reconciles totals, and records inapplicable metrics", () => {
  const summary = {
    total: metrics(4, 8),
    [resolve("packages/core/src/index.ts")]: metrics(2, 4),
    [resolve("docs/.vitepress/theme/editor.vue")]: metrics(1, 2),
    [resolve("scripts/tool.mjs")]: metrics(0, 0),
    [resolve("syntaxes/cssdoc/tmlanguage/scripts/generate.mts")]: metrics(1, 2),
  };
  const { dir, result } = runSummary(summary);

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("| Overall | 4 | 50.0% |");

  const report = Summary.assert(
    JSON.parse(readFileSync(join(dir, "package-summary.json"), "utf8")),
  );

  expect(report.overall.lines).toEqual({ covered: 4, total: 8, pct: 50 });
  expect(report.packages["packages/core"].branches).toEqual({ covered: 2, total: 4, pct: 50 });
  expect(report.packages["docs/.vitepress"].functions).toEqual({ covered: 1, total: 2, pct: 50 });
  expect(report.packages.scripts.lines).toEqual({ covered: 0, total: 0, pct: null });
  expect(report.packages["syntaxes/cssdoc/tmlanguage"].lines.covered).toBe(1);

  const metadata = Metadata.assert(JSON.parse(readFileSync(join(dir, "metadata.json"), "utf8")));

  expect(metadata.testInventory).toContain("root script tests");
  expect(metadata.sourceScope).toContain(
    "packages/*/{src,bin}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
  );
});

test.each<[unknown, string]>([
  [{ total: metrics(0, 0) }, "no source files"],
  [
    { total: metrics(0, 0), [resolve("scripts/empty.mjs")]: metrics(0, 0) },
    "no measurable metrics",
  ],
  [{ [resolve("packages/core/src/index.ts")]: metrics(0, 1) }, "no source files"],
  [
    { total: metrics(0, 1), [resolve("packages/core/src/index.ts")]: { lines: { covered: 0 } } },
    "missing valid statements counts",
  ],
  [
    { total: metrics(2, 1), [resolve("scripts/invalid.mjs")]: metrics(2, 1) },
    "missing valid statements counts",
  ],
  ...[-1, 0.5, Number.MAX_SAFE_INTEGER + 1, "1"].map((count): [unknown, string] => [
    { total: metrics(0, 1), [resolve("scripts/invalid.mjs")]: metrics(count, 1) },
    "missing valid statements counts",
  ]),
  [
    {
      total: metrics(0, 1),
      [resolve("packages/core/src/one.ts")]: metrics(0, Number.MAX_SAFE_INTEGER),
      [resolve("packages/core/src/two.ts")]: metrics(0, 1),
    },
    "missing valid statements counts",
  ],
  [
    { total: metrics(1, 1), [resolve("packages/core/src/index.ts")]: metrics(0, 1) },
    "do not reconcile",
  ],
  [{ total: metrics(0, 1), [resolve("../outside.ts")]: metrics(0, 1) }, "outside the workspace"],
  [
    { total: metrics(0, 1), [resolve("unrelated/file.ts")]: metrics(0, 1) },
    "outside the configured",
  ],
])("rejects invalid reports", (summary, message) => {
  const { result } = runSummary(summary);

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain(message);
});
