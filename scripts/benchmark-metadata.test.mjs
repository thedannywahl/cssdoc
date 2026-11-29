import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { arch, tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { BENCHMARK_FIXTURE_REVISION, BENCHMARK_WORKLOADS } from "../benchmarks/workloads.mjs";

const temporary = [];
const script = resolve("scripts/benchmark-metadata.mjs");
const gitDir = execFileSync("git", ["rev-parse", "--absolute-git-dir"], {
  encoding: "utf8",
}).trim();
const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: resolve(".") };
delete env.GITHUB_ACTIONS;
delete env.RUNNER_OS;
delete env.RUNNER_ARCH;

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-bench-metadata-"));
  temporary.push(dir);
  const reports = join(dir, ".bench-reports");
  mkdirSync(reports);
  for (const name of ["vite-plus", "@vitest/coverage-v8"]) {
    const packageDir = join(dir, "node_modules", name);
    mkdirSync(packageDir, { recursive: true });
    writeFileSync(join(packageDir, "package.json"), '{"version":"1.0.0"}');
  }
  return { dir, reports };
}

function runMetadata(dir, overrides = {}) {
  return spawnSync(process.execPath, [script], {
    cwd: dir,
    env: { ...env, CSSDOC_BENCH_REPORT_DIR: ".bench-reports", ...overrides },
    encoding: "utf8",
  });
}

test("rejects missing and unexpected benchmark workloads", () => {
  const { dir, reports } = fixture();
  writeFileSync(join(reports, "unexpected.json"), "{}");
  const result = runMetadata(dir);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Benchmark result set is incomplete.");
  expect(result.stderr).toContain("Unexpected: unexpected.json");
});

test("validates every result and records local and CI runner metadata", () => {
  const { dir, reports } = fixture();
  for (const workload of Object.values(BENCHMARK_WORKLOADS)) {
    writeFileSync(
      join(reports, `${workload}.json`),
      JSON.stringify({ latency: { mean: 1, rme: 1, samplesCount: 100 }, totalTime: 250 }),
    );
  }
  expect(runMetadata(dir).status).toBe(0);
  let metadata = JSON.parse(readFileSync(join(reports, "metadata.json"), "utf8"));
  expect(metadata.runner).toBe("local");
  expect(metadata.fixtureRevision).toBe(BENCHMARK_FIXTURE_REVISION);
  expect(metadata.schemaVersion).toBe(2);
  expect(metadata.fingerprint).toMatch(/^[a-f0-9]{64}$/);
  expect(metadata.sampling).toEqual({ warmupTime: 50, time: 250 });
  expect(metadata.workloads).toEqual(Object.values(BENCHMARK_WORKLOADS).toSorted());
  expect(runMetadata(dir).status).not.toBe(0);
  unlinkSync(join(reports, "metadata.json"));
  expect(runMetadata(dir, { GITHUB_ACTIONS: "true" }).status).toBe(0);
  metadata = JSON.parse(readFileSync(join(reports, "metadata.json"), "utf8"));
  expect(metadata.runner).toBe(`unknown/${arch()}`);
  unlinkSync(join(reports, "metadata.json"));
  expect(
    runMetadata(dir, { GITHUB_ACTIONS: "true", RUNNER_OS: "Linux", RUNNER_ARCH: "X64" }).status,
  ).toBe(0);
  metadata = JSON.parse(readFileSync(join(reports, "metadata.json"), "utf8"));
  expect(metadata.runner).toBe("Linux/X64");

  unlinkSync(join(reports, "metadata.json"));
  writeFileSync(join(reports, `${Object.values(BENCHMARK_WORKLOADS)[0]}.json`), "{");
  const invalid = runMetadata(dir);
  expect(invalid.status).not.toBe(0);
  expect(invalid.stderr).toContain("SyntaxError");
});

test("rejects parseable but invalid and under-budget results", () => {
  const { dir, reports } = fixture();
  for (const workload of Object.values(BENCHMARK_WORKLOADS)) {
    writeFileSync(
      join(reports, `${workload}.json`),
      JSON.stringify({ latency: { mean: 1, rme: 1, samplesCount: 100 }, totalTime: 250 }),
    );
  }
  writeFileSync(join(reports, "query-typical.json"), "{}");
  expect(runMetadata(dir).stderr).toContain("Invalid benchmark result: query-typical.json");
});
