import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { type } from "arktype";
import { afterEach, expect, test } from "vite-plus/test";

import { BENCHMARK_WORKLOADS } from "../../benchmarks/workloads.mts";
import { compareBenchmarkRuns } from "./compare-benchmarks.mts";

const directories: string[] = [];
const workloads = Object.values(BENCHMARK_WORKLOADS);
const Metadata = type({ "[string]": "unknown", workloads: "string[]" });

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createRun(
  commit: string,
  mean: number,
  { omit = [], runtime = "v26.13.1" }: { omit?: readonly string[]; runtime?: string } = {},
) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-benchmark-"));
  directories.push(directory);
  const resultWorkloads = workloads.filter((workload) => !omit.includes(workload));
  writeFileSync(
    join(directory, "metadata.json"),
    JSON.stringify({
      schemaVersion: 2,
      commit,
      runtime,
      platform: "Linux 1.0",
      architecture: "x64",
      cpu: "test CPU",
      runner: "Linux/X64",
      vitePlus: "1.8.0",
      vitest: "5.1.1",
      fixtureRevision: "synthetic-css-docs-v1",
      fingerprint: "test-fingerprint",
      units: "milliseconds",
      lookupsPerBatch: 256,
      sampling: { time: 250, warmupTime: 50 },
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

  const incompatible = createRun("head", 1, { runtime: "v27.0.0" });

  expect(() =>
    compareBenchmarkRuns({
      baseDirectories: base,
      headDirectories: [incompatible, createRun("head", 1)],
    }),
  ).toThrow("runtime differs");
});

test("validates metadata and latency before comparing results", () => {
  const base = [createRun("base", 1), createRun("base", 1)];
  const bad = createRun("head", 1);
  const head = [bad, createRun("head", 1)];
  const metadataPath = join(bad, "metadata.json");
  const metadata = Metadata.assert(JSON.parse(readFileSync(metadataPath, "utf8")));
  const compare = () => compareBenchmarkRuns({ baseDirectories: base, headDirectories: head });

  writeFileSync(metadataPath, JSON.stringify({ ...metadata, schemaVersion: 1 }));

  expect(compare).toThrow("Unsupported benchmark metadata");

  writeFileSync(metadataPath, JSON.stringify({ ...metadata, commit: "" }));

  expect(compare).toThrow("missing: commit");

  writeFileSync(metadataPath, JSON.stringify(metadata));
  writeFileSync(join(bad, `${workloads[0]}.json`), JSON.stringify({ latency: { mean: 0 } }));

  expect(compare).toThrow(`Invalid latency result for ${workloads[0]}`);

  writeFileSync(join(bad, `${workloads[0]}.json`), JSON.stringify({}));

  expect(compare).toThrow(`Invalid latency result for ${workloads[0]}`);
  expect(() => compareBenchmarkRuns({ baseDirectories: [], headDirectories: head })).toThrow(
    "at least two base runs",
  );
});

test("rejects malformed benchmark sampling settings", () => {
  const base = [createRun("base", 1), createRun("base", 1)];
  const bad = createRun("head", 1);
  const metadataPath = join(bad, "metadata.json");
  const metadata = Metadata.assert(JSON.parse(readFileSync(metadataPath, "utf8")));

  for (const settings of [{ sampling: null }, { lookupsPerBatch: 0 }]) {
    writeFileSync(metadataPath, JSON.stringify({ ...metadata, ...settings }));

    expect(() =>
      compareBenchmarkRuns({
        baseDirectories: base,
        headDirectories: [bad, createRun("head", 1)],
      }),
    ).toThrow("Invalid benchmark settings");
  }
});

test("normalizes query batches and rejects mixed commits on a side", () => {
  const base = [createRun("base", 256), createRun("base", 256)];
  const head = [createRun("head", 512), createRun("head", 512)];
  const comparison = compareBenchmarkRuns({ baseDirectories: base, headDirectories: head });

  expect(comparison.rows.find((row) => row.workload === "query-typical")).toMatchObject({
    baseMedian: 1,
    headMedian: 2,
  });
  expect(() =>
    compareBenchmarkRuns({ baseDirectories: [base[0], head[0]], headDirectories: head }),
  ).toThrow("Mixed base commits");
});

test("reports added workloads, mismatched inventories, and missing median values", () => {
  const base = [createRun("base", 1), createRun("base", 2)];
  const missing = workloads[0];
  const changed = createRun("head", 1, { omit: [missing] });
  const metadataPath = join(changed, "metadata.json");
  const metadata = Metadata.assert(JSON.parse(readFileSync(metadataPath, "utf8")));
  metadata.workloads.push(missing);
  writeFileSync(metadataPath, JSON.stringify(metadata));
  writeFileSync(
    join(changed, "unexpected.json"),
    JSON.stringify({
      latency: { mean: 1, rme: 1, samplesCount: 10 },
    }),
  );
  const comparison = compareBenchmarkRuns({
    baseDirectories: base,
    headDirectories: [changed, createRun("head", 0.5)],
  });

  expect(comparison.baselineChanges).toContain("trial 1 head has unexpected workload unexpected");
  expect(comparison.baselineChanges).toContain(
    "trial 1 head metadata does not match its result files",
  );
  expect(comparison.text).toContain(`| ${missing} | 1.500000 | n/a | n/a |`);
  expect(comparison.text).toContain("-50.0%");
});

test("CLI writes the comparison and optional job summary and rejects bad arguments", () => {
  const base = [createRun("base", 1), createRun("base", 1)];
  const head = [createRun("head", 1), createRun("head", 1)];
  const summary = join(base[0], "summary.md");
  const script = resolve("scripts/benchmark/compare-benchmarks.mts");
  const args = [
    ...base.flatMap((dir) => ["--base", dir]),
    ...head.flatMap((dir) => ["--head", dir]),
  ];
  const result = spawnSync(process.execPath, [script, ...args], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_STEP_SUMMARY: summary },
  });

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("Workload IDs match");
  expect(readFileSync(summary, "utf8")).toContain("Advisory benchmark comparison");

  const invalid = spawnSync(process.execPath, [script, "--base"], { encoding: "utf8" });

  expect(invalid.status).toBe(2);
  expect(invalid.stderr).toContain("Expected repeated --base");
});
