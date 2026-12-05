import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { arch, tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { BENCHMARK_FIXTURE_REVISION, BENCHMARK_WORKLOADS } from "../benchmarks/workloads.mts";

const temporary = [];
const script = resolve("scripts/benchmark-metadata.mts");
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

function clearCompletedReport(directory) {
  unlinkSync(join(directory, "metadata.json"));
  unlinkSync(join(directory, "bencher.json"));
}

function writeReport(directory, workloads, changes = {}) {
  const tasks = workloads.map((name) => ({
    name,
    latency: { mean: 2.56, samplesCount: 100 },
    throughput: { mean: 100 },
    totalTime: 250,
    ...changes[name],
  }));
  writeFileSync(
    join(directory, "vitest.json"),
    JSON.stringify({
      success: true,
      testResults: [{ assertionResults: [{ benchmarks: [{ tasks }] }] }],
    }),
  );
}

test("rejects a package manifest without a version", () => {
  const { dir } = fixture();
  writeFileSync(join(dir, "node_modules/vite-plus/package.json"), "{}");
  const result = runMetadata(dir);

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Invalid package manifest:");
});

test("rejects missing and unexpected benchmark workloads", () => {
  const { dir, reports } = fixture();
  writeReport(reports, ["unexpected"]);
  const result = runMetadata(dir);

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Benchmark result set is incomplete.");
  expect(result.stderr).toContain("Unexpected: unexpected.");
});

test("rejects a failed Vitest run before generating benchmark metadata", () => {
  const { dir, reports } = fixture();
  writeFileSync(join(reports, "vitest.json"), JSON.stringify({ success: false }));
  const result = runMetadata(dir);

  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("Vitest benchmark run failed");
  expect(() => readFileSync(join(reports, "metadata.json"))).toThrow("ENOENT");
});

test("validates every result and records local and CI runner metadata", () => {
  const { dir, reports } = fixture();
  writeReport(reports, Object.values(BENCHMARK_WORKLOADS));

  expect(runMetadata(dir).status).toBe(0);

  let metadata = JSON.parse(readFileSync(join(reports, "metadata.json"), "utf8"));

  expect(metadata.runner).toBe("local");
  expect(metadata.fixtureRevision).toBe(BENCHMARK_FIXTURE_REVISION);
  expect(metadata.schemaVersion).toBe(2);
  expect(metadata.fingerprint).toMatch(/^[a-f0-9]{64}$/);
  expect(metadata.sampling).toEqual({ warmupTime: 50, time: 250 });
  expect(metadata.workloads).toEqual(Object.values(BENCHMARK_WORKLOADS).toSorted());

  const metrics = JSON.parse(readFileSync(join(reports, "bencher.json"), "utf8"));

  expect(metrics["core-plain-full"]).toEqual({
    latency: { value: 2_560_000 },
    throughput: { value: 100 },
  });
  expect(metrics["query-typical"]).toEqual({
    latency: { value: 10_000 },
    throughput: { value: 25_600 },
  });
  expect(runMetadata(dir).status).not.toBe(0);

  clearCompletedReport(reports);

  expect(runMetadata(dir, { GITHUB_ACTIONS: "true" }).status).toBe(0);

  metadata = JSON.parse(readFileSync(join(reports, "metadata.json"), "utf8"));

  expect(metadata.runner).toBe(`unknown/${arch()}`);

  clearCompletedReport(reports);

  expect(
    runMetadata(dir, { GITHUB_ACTIONS: "true", RUNNER_OS: "Linux", RUNNER_ARCH: "X64" }).status,
  ).toBe(0);

  metadata = JSON.parse(readFileSync(join(reports, "metadata.json"), "utf8"));

  expect(metadata.runner).toBe("Linux/X64");

  clearCompletedReport(reports);
  writeFileSync(join(reports, "vitest.json"), "{");
  const invalid = runMetadata(dir);

  expect(invalid.status).not.toBe(0);
  expect(invalid.stderr).toContain("SyntaxError");
});

test("rejects parseable but invalid and under-budget results", () => {
  const { dir, reports } = fixture();
  writeReport(reports, Object.values(BENCHMARK_WORKLOADS), { "query-typical": { totalTime: 249 } });

  expect(runMetadata(dir).stderr).toContain("Invalid benchmark result: query-typical.");
  expect(() => readFileSync(join(reports, "metadata.json"))).toThrow("ENOENT");
  expect(() => readFileSync(join(reports, "bencher.json"))).toThrow("ENOENT");

  writeReport(reports, [...Object.values(BENCHMARK_WORKLOADS), "query-typical"]);

  expect(runMetadata(dir).stderr).toContain("Duplicate benchmark workload: query-typical.");
});

test("Docker reports keep the source checkout identity without access to Git", () => {
  const { dir, reports } = fixture();
  writeReport(reports, Object.values(BENCHMARK_WORKLOADS));
  const commit = "a".repeat(40);
  const dockerEnvironment = { GIT_DIR: join(dir, "missing-git"), CSSDOC_BENCH_COMMIT: commit };

  expect(runMetadata(dir, dockerEnvironment).stderr).toContain(
    "Invalid Docker benchmark checkout identity.",
  );
  expect(runMetadata(dir, { ...dockerEnvironment, CSSDOC_BENCH_DIRTY: "true" }).status).toBe(0);

  const metadata = JSON.parse(readFileSync(join(reports, "metadata.json"), "utf8"));

  expect(metadata).toMatchObject({ commit, dirty: true, runner: "docker" });
});
