import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { BENCHMARK_WORKLOADS } from "../benchmarks/workloads.mjs";
import { compareBenchmarkRuns } from "./compare-benchmarks.mjs";

const directories = [];
const workloads = Object.values(BENCHMARK_WORKLOADS);

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createRun(commit, mean, { omit = [], runtime = "v26.13.1" } = {}) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-benchmark-"));
  directories.push(directory);
  const resultWorkloads = workloads.filter((workload) => !omit.includes(workload));
  writeFileSync(
    join(directory, "metadata.json"),
    JSON.stringify({
      schemaVersion: 1,
      commit,
      runtime,
      platform: "Linux 1.0",
      architecture: "x64",
      runner: "Linux/X64",
      vitePlus: "1.8.0",
      vitest: "5.1.1",
      fixtureRevision: "synthetic-css-docs-v1",
      workloads: resultWorkloads,
    }),
  );
  for (const workload of resultWorkloads) {
    writeFileSync(
      join(directory, `${workload}.json`),
      JSON.stringify({ latency: { mean, rme: 1, samplesCount: 100 } }),
    );
  }
  return directory;
}

test("compares repeated workload medians and reports percentage changes", () => {
  const comparison = compareBenchmarkRuns({
    baseDirectories: [createRun("base", 1), createRun("base", 1)],
    headDirectories: [createRun("head", 1.2), createRun("head", 1.2)],
  });

  expect(comparison.baselineChanges).toEqual([]);
  expect(comparison.rows[0]).toMatchObject({
    workload: "core-plain-full",
    baseMedian: 1,
    headMedian: 1.2,
  });
  expect(comparison.rows[0].change).toBeCloseTo(20, 5);
  expect(comparison.text).toContain("| core-plain-full | 1.000000 | 1.200000 | +20.0% |");
});

test("reports missing workload IDs and rejects incomparable environments", () => {
  const base = [createRun("base", 1), createRun("base", 1)];
  const head = [createRun("head", 1, { omit: ["core-plain-lite"] }), createRun("head", 1)];
  const comparison = compareBenchmarkRuns({ baseDirectories: base, headDirectories: head });
  expect(comparison.baselineChanges).toContain("trial 1 head is missing core-plain-lite");
  expect(comparison.text).toContain("### Workload-set changes");

  const incompatible = createRun("other", 1, { runtime: "v27.0.0" });
  expect(() =>
    compareBenchmarkRuns({
      baseDirectories: base,
      headDirectories: [incompatible, createRun("head", 1)],
    }),
  ).toThrow("runtime differs");
});
