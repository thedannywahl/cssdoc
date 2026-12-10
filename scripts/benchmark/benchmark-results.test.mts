import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { BENCHMARK_SAMPLING, BENCHMARK_WORKLOADS } from "../../benchmarks/workloads.mts";
import { readBenchmarkResults, toBencherMetrics } from "./benchmark-results.mts";

function withReport(
  value: unknown,
  run: (read: () => ReturnType<typeof readBenchmarkResults>) => void,
) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-benchmark-result-"));
  try {
    writeFileSync(join(directory, "vitest.json"), JSON.stringify(value));
    run(() => readBenchmarkResults(directory));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function report(tasks: unknown[]) {
  return {
    success: true,
    testResults: [{ assertionResults: [{ benchmarks: [{ tasks }] }] }],
  };
}

test("validates report structure and rejects duplicate workloads", () => {
  for (const [value, message] of [
    [{ success: false }, "Vitest benchmark run failed"],
    [{ success: true, testResults: [null] }, "Invalid Vitest benchmark test file"],
    [report([{ name: "" }]), "Invalid benchmark task"],
    [report([{ name: "test", latency: { mean: "fast" } }]), "Invalid benchmark metric field mean"],
    [report([{ name: "test" }, { name: "test" }]), "Duplicate benchmark workload"],
  ] satisfies Array<[unknown, string]>) {
    withReport(value, (read) => expect(read).toThrow(message));
  }
});

test("converts complete runs and rejects incomplete or invalid measurements", () => {
  const tasks = Object.values(BENCHMARK_WORKLOADS).map((name) => ({
    name,
    latency: { mean: 2, samplesCount: 20 },
    throughput: { mean: 500 },
    totalTime: BENCHMARK_SAMPLING.time,
  }));
  withReport(report(tasks), (read) => {
    const results = read();
    const metrics = toBencherMetrics(results, 10);

    expect(metrics["query-typical"]).toEqual({
      latency: { value: 200_000 },
      throughput: { value: 5000 },
    });
    expect(metrics["parse-small"]).toEqual({
      latency: { value: 2_000_000 },
      throughput: { value: 500 },
    });
    expect(() => toBencherMetrics(results, 0)).toThrow("positive integer");

    results.delete("parse-small");

    expect(() => toBencherMetrics(results, 10)).toThrow("Missing: parse-small");
  });
  tasks[0].latency.samplesCount = 0;
  withReport(report(tasks), (read) =>
    expect(() => toBencherMetrics(read(), 10)).toThrow("Invalid benchmark result"),
  );
});
