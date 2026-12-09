import { readFileSync } from "node:fs";
import { join } from "node:path";

import { BENCHMARK_SAMPLING, BENCHMARK_WORKLOADS } from "../../benchmarks/workloads.mts";

/** A numeric metric recorded for one benchmark task. */
export interface BenchmarkMetric {
  /** Mean value reported by Vitest. */
  mean?: number;
  /** Relative margin of error, when reported. */
  rme?: number;
  /** Number of samples, when reported. */
  samplesCount?: number;
}

/** The result fields consumed from one Vitest benchmark task. */
interface BenchmarkTask {
  /** Stable workload identifier. */
  name: string;
  /** Latency distribution. */
  latency?: BenchmarkMetric;
  /** Throughput distribution. */
  throughput?: BenchmarkMetric;
  /** Total measured task duration in milliseconds. */
  totalTime?: number;
}

/** The value shape written to Bencher's JSON format. */
interface BencherMetric {
  /** Latency measurement. */
  latency: { value: number };
  /** Throughput measurement. */
  throughput: { value: number };
}

/** All Bencher workload metrics, keyed by stable workload ID. */
type BencherMetrics = Record<string, BencherMetric>;

/** Narrows JSON objects without trusting `JSON.parse`'s return type. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads a finite optional number from a parsed JSON object. */
function optionalFiniteNumber(value: Record<string, unknown>, key: string): number | undefined {
  const field = value[key];
  if (field === undefined) return undefined;
  if (typeof field !== "number" || !Number.isFinite(field)) {
    throw new TypeError(`Invalid benchmark metric field ${key}.`);
  }
  return field;
}

/** Reads a metric object while rejecting invalid authored numeric fields. */
function parseMetric(value: unknown): BenchmarkMetric | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new TypeError("Invalid benchmark metric.");
  return {
    mean: optionalFiniteNumber(value, "mean"),
    rme: optionalFiniteNumber(value, "rme"),
    samplesCount: optionalFiniteNumber(value, "samplesCount"),
  };
}

/** Parses the task fields used by comparison and Bencher conversion. */
function parseTask(value: unknown): BenchmarkTask {
  if (!isRecord(value) || typeof value.name !== "string" || value.name.length === 0) {
    throw new TypeError("Invalid benchmark task.");
  }
  const totalTime = optionalFiniteNumber(value, "totalTime");
  return {
    name: value.name,
    latency: parseMetric(value.latency),
    throughput: parseMetric(value.throughput),
    ...(totalTime === undefined ? {} : { totalTime }),
  };
}

/** Returns a required array field from a parsed Vitest report object. */
function requiredArray(value: Record<string, unknown>, key: string): unknown[] {
  const field = value[key];
  if (!Array.isArray(field)) throw new TypeError(`Invalid Vitest benchmark report: ${key}.`);
  return field;
}

/** Extracts task objects from one assertion's benchmark collections. */
function assertionTasks(test: unknown): BenchmarkTask[] {
  if (!isRecord(test)) throw new TypeError("Invalid Vitest benchmark test result.");
  const benchmarks = test.benchmarks === undefined ? [] : test.benchmarks;
  if (!Array.isArray(benchmarks)) throw new TypeError("Invalid Vitest benchmark collection.");
  return benchmarks.flatMap((benchmark) => {
    if (!isRecord(benchmark)) throw new TypeError("Invalid Vitest benchmark entry.");
    return requiredArray(benchmark, "tasks").map((task) => parseTask(task));
  });
}

/** Extracts task objects from the nested Vitest report structure. */
function collectTasks(report: unknown, directory: string): BenchmarkTask[] {
  if (!isRecord(report) || report.success !== true) {
    throw new Error(`Vitest benchmark run failed in ${directory}.`);
  }
  return requiredArray(report, "testResults").flatMap((file) => {
    if (!isRecord(file)) throw new TypeError("Invalid Vitest benchmark test file.");
    return requiredArray(file, "assertionResults").flatMap((test) => assertionTasks(test));
  });
}

/** Validates the measured distributions before converting their units. */
function measuredTask(
  name: string,
  result: BenchmarkTask,
): {
  mean: number;
  samplesCount: number;
  throughputMean: number;
  totalTime: number;
} {
  const mean = result.latency?.mean;
  const samplesCount = result.latency?.samplesCount;
  const throughputMean = result.throughput?.mean;
  const { totalTime } = result;
  if (
    mean === undefined ||
    samplesCount === undefined ||
    throughputMean === undefined ||
    totalTime === undefined
  ) {
    throw new Error(`Incomplete benchmark result: ${name}.`);
  }
  return { mean, samplesCount, throughputMean, totalTime };
}

/** Validates one task and converts its measurements to Bencher units. */
function toBencherMetric(
  name: string,
  result: BenchmarkTask,
  lookupsPerBatch: number,
): BencherMetric {
  const { mean, samplesCount, throughputMean, totalTime } = measuredTask(name, result);
  const batchSize = name.startsWith("query-") ? lookupsPerBatch : 1;
  const nanoseconds = (mean * 1_000_000) / batchSize;
  const operationsPerSecond = throughputMean * batchSize;
  if (
    nanoseconds <= 0 ||
    !Number.isFinite(nanoseconds) ||
    operationsPerSecond <= 0 ||
    !Number.isFinite(operationsPerSecond) ||
    !Number.isInteger(samplesCount) ||
    samplesCount <= 0 ||
    !Number.isFinite(totalTime) ||
    totalTime < BENCHMARK_SAMPLING.time
  ) {
    throw new Error(`Invalid benchmark result: ${name}.`);
  }
  return {
    latency: { value: nanoseconds },
    throughput: { value: operationsPerSecond },
  };
}

/** Ensures the result map exactly matches the current stable workload inventory. */
function assertCompleteWorkloadSet(
  results: ReadonlyMap<string, BenchmarkTask>,
  workloads: readonly string[],
): void {
  const missing = workloads.filter((name) => !results.has(name));
  const unexpected = [...results.keys()].filter((name) => !workloads.includes(name));
  if (missing.length > 0 || unexpected.length > 0) {
    throw new Error(
      `Benchmark result set is incomplete. Missing: ${missing.join(", ") || "none"}. ` +
        `Unexpected: ${unexpected.join(", ") || "none"}.`,
    );
  }
}

/**
 * Read the Vitest 5 JSON report and index its benchmark tasks by workload ID.
 *
 * @param directory - Directory containing `vitest.json`.
 * @returns Parsed benchmark tasks keyed by workload ID.
 * @throws If the report is malformed or contains duplicate workload IDs.
 */
export function readBenchmarkResults(directory: string): Map<string, BenchmarkTask> {
  const source = readFileSync(join(directory, "vitest.json"), "utf8");
  const report: unknown = JSON.parse(source);
  const results = new Map<string, BenchmarkTask>();
  for (const task of collectTasks(report, directory)) {
    if (results.has(task.name)) throw new Error(`Duplicate benchmark workload: ${task.name}.`);
    results.set(task.name, task);
  }
  return results;
}

/**
 * Validate a complete run and convert its metrics to nanoseconds and operations per second.
 *
 * @param results - Parsed benchmark tasks keyed by workload ID.
 * @param lookupsPerBatch - Number of lookups represented by one query workload batch.
 * @returns Bencher metrics keyed by workload ID.
 * @throws If workloads or metric values are incomplete or invalid.
 */
export function toBencherMetrics(
  results: ReadonlyMap<string, BenchmarkTask>,
  lookupsPerBatch: number,
): BencherMetrics {
  if (!Number.isInteger(lookupsPerBatch) || lookupsPerBatch <= 0) {
    throw new RangeError("lookupsPerBatch must be a positive integer.");
  }
  const workloads = Object.values(BENCHMARK_WORKLOADS);
  assertCompleteWorkloadSet(results, workloads);
  const metrics: BencherMetrics = {};
  for (const name of workloads) {
    const result = results.get(name);
    if (!result) throw new Error(`Missing benchmark result: ${name}.`);
    metrics[name] = toBencherMetric(name, result, lookupsPerBatch);
  }
  return metrics;
}
