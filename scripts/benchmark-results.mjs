import { readFileSync } from "node:fs";
import { join } from "node:path";

import { BENCHMARK_SAMPLING, BENCHMARK_WORKLOADS } from "../benchmarks/workloads.mjs";

/** Read the Vitest 5 JSON report and index its benchmark tasks by workload ID. */
export function readBenchmarkResults(directory) {
  const report = JSON.parse(readFileSync(join(directory, "vitest.json"), "utf8"));
  if (report.success !== true) throw new Error(`Vitest benchmark run failed in ${directory}.`);
  const tasks = report.testResults
    .flatMap((file) => file.assertionResults)
    .flatMap((test) => test.benchmarks ?? [])
    .flatMap((benchmark) => benchmark.tasks);
  const results = new Map();
  for (const task of tasks) {
    if (results.has(task.name)) throw new Error(`Duplicate benchmark workload: ${task.name}.`);
    results.set(task.name, task);
  }
  return results;
}

/** Validate a complete run and convert its metrics to nanoseconds and operations per second. */
export function toBencherMetrics(results, lookupsPerBatch) {
  const workloads = Object.values(BENCHMARK_WORKLOADS);
  const missing = workloads.filter((name) => !results.has(name));
  const unexpected = [...results.keys()].filter((name) => !workloads.includes(name));
  if (missing.length > 0 || unexpected.length > 0) {
    throw new Error(
      `Benchmark result set is incomplete. Missing: ${missing.join(", ") || "none"}. ` +
        `Unexpected: ${unexpected.join(", ") || "none"}.`,
    );
  }
  return Object.fromEntries(
    workloads.map((name) => {
      const { latency, throughput, totalTime } = results.get(name);
      const batchSize = name.startsWith("query-") ? lookupsPerBatch : 1;
      const nanoseconds = (latency?.mean * 1_000_000) / batchSize;
      const operationsPerSecond = throughput?.mean * batchSize;
      if (
        !Number.isFinite(nanoseconds) ||
        nanoseconds <= 0 ||
        !Number.isFinite(operationsPerSecond) ||
        operationsPerSecond <= 0 ||
        !Number.isInteger(latency.samplesCount) ||
        latency.samplesCount <= 0 ||
        !Number.isFinite(totalTime) ||
        totalTime < BENCHMARK_SAMPLING.time
      ) {
        throw new Error(`Invalid benchmark result: ${name}.`);
      }
      return [
        name,
        { latency: { value: nanoseconds }, throughput: { value: operationsPerSecond } },
      ];
    }),
  );
}
