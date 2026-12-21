import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";

import { BENCHMARK_WORKLOADS } from "../../benchmarks/workloads.mts";
import { readBenchmarkResults, type BenchmarkMetric } from "./benchmark-results.mts";

/** Stable workload IDs expected in each benchmark run. */
const expectedWorkloads: string[] = Object.values(BENCHMARK_WORKLOADS);
/** Environment fields that must match before benchmark runs can be compared. */
const environmentKeys = [
  "runtime",
  "platform",
  "architecture",
  "cpu",
  "runner",
  "vitePlus",
  "vitest",
  "fixtureRevision",
  "fingerprint",
  "units",
] as const;

/** Schema-versioned metadata for one benchmark run. */
interface BenchmarkMetadata {
  schemaVersion: 2;
  commit: string;
  runtime: string;
  platform: string;
  architecture: string;
  cpu: string;
  runner: string;
  vitePlus: string;
  vitest: string;
  fixtureRevision: string;
  fingerprint: string;
  units: string;
  lookupsPerBatch: number;
  sampling: { time: number; warmupTime: number };
  workloads: string[];
}

/** One validated benchmark run, including its inputs and measured task results. */
interface BenchmarkRun {
  directory: string;
  metadata: BenchmarkMetadata;
  results: Map<string, BenchmarkMetric>;
}

/** One row rendered in the benchmark comparison. */
interface ComparisonRow {
  workload: string;
  baseMedian: number | undefined;
  headMedian: number | undefined;
  change: number | undefined;
}

/** Runs belonging to one side of the comparison. */
type SideRuns = readonly [side: "base" | "head", runs: readonly BenchmarkRun[]];

/** Inputs for a comparison of repeated base and head runs. */
interface CompareBenchmarkRunsOptions {
  baseDirectories: string[];
  headDirectories: string[];
}

/** Result of comparing benchmark workloads across commits. */
interface BenchmarkComparison {
  baselineChanges: string[];
  rows: ComparisonRow[];
  text: string;
}

/** Narrows JSON objects without trusting `JSON.parse`'s return type. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Checks a finite numeric setting from untrusted benchmark data. */
function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Checks a positive integer setting from untrusted benchmark data. */
function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

/** Reads a required non-empty string field from benchmark metadata. */
function requiredString(metadata: Record<string, unknown>, key: string): string {
  const value = metadata[key];
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError(`Invalid benchmark metadata field ${key}.`);
  }
  return value;
}

/** Reads a positive benchmark numeric setting. */
function requiredPositiveNumber(metadata: Record<string, unknown>, key: string): number {
  const value = metadata[key];
  if (!isPositiveInteger(value)) {
    throw new Error(`Invalid benchmark ${key}.`);
  }
  return value;
}

/** Reads benchmark workload names after validation. */
function benchmarkWorkloads(metadata: Record<string, unknown>): string[] {
  if (!Array.isArray(metadata.workloads)) return [];
  return metadata.workloads.filter((workload): workload is string => typeof workload === "string");
}

/** Reads a finite benchmark timing setting. */
function requiredFiniteNumber(metadata: Record<string, unknown>): {
  time: number;
  warmupTime: number;
} {
  if (!isRecord(metadata.sampling)) throw new Error("Invalid benchmark settings.");
  const { time, warmupTime } = metadata.sampling;
  if (!isFiniteNumber(time) || !isFiniteNumber(warmupTime)) {
    throw new TypeError("Invalid benchmark settings.");
  }
  return { time, warmupTime };
}

/** Reads validated metadata from one benchmark run directory. */
function readMetadata(directory: string): BenchmarkMetadata {
  const metadata: unknown = JSON.parse(readFileSync(resolve(directory, "metadata.json"), "utf8"));
  validateBenchmarkMetadata(metadata, directory);
  if (!isRecord(metadata)) throw new Error(`Unsupported benchmark metadata in ${directory}.`);
  return {
    schemaVersion: 2,
    commit: requiredString(metadata, "commit"),
    runtime: requiredString(metadata, "runtime"),
    platform: requiredString(metadata, "platform"),
    architecture: requiredString(metadata, "architecture"),
    cpu: requiredString(metadata, "cpu"),
    runner: requiredString(metadata, "runner"),
    vitePlus: requiredString(metadata, "vitePlus"),
    vitest: requiredString(metadata, "vitest"),
    fixtureRevision: requiredString(metadata, "fixtureRevision"),
    fingerprint: requiredString(metadata, "fingerprint"),
    units: requiredString(metadata, "units"),
    workloads: benchmarkWorkloads(metadata),
    lookupsPerBatch: requiredPositiveNumber(metadata, "lookupsPerBatch"),
    sampling: requiredFiniteNumber(metadata),
  };
}

/** Validates the benchmark metadata envelope and required settings. */
function validateBenchmarkMetadata(metadata: unknown, directory: string): void {
  validateBenchmarkEnvelope(metadata, directory);
  validateBenchmarkSettings(metadata, directory);
}

/** Validates benchmark metadata envelope and required environment fields. */
function validateBenchmarkEnvelope(metadata: unknown, directory: string): void {
  if (
    !isRecord(metadata) ||
    metadata.schemaVersion !== 2 ||
    !Array.isArray(metadata.workloads) ||
    !metadata.workloads.every((workload) => typeof workload === "string")
  ) {
    throw new Error(`Unsupported benchmark metadata in ${directory}.`);
  }
  const missingMetadata = ["commit", ...environmentKeys].filter(
    (key) => typeof metadata[key] !== "string" || metadata[key].length === 0,
  );
  if (missingMetadata.length > 0) {
    throw new Error(
      `Benchmark metadata in ${directory} is missing: ${missingMetadata.join(", ")}.`,
    );
  }
}

/** Validates benchmark sampling and lookup settings. */
function validateBenchmarkSettings(metadata: unknown, directory: string): void {
  if (!isRecord(metadata)) throw new Error(`Invalid benchmark settings in ${directory}.`);
  const { sampling } = metadata;
  if (
    !isPositiveInteger(metadata.lookupsPerBatch) ||
    !isRecord(sampling) ||
    !isFiniteNumber(sampling.time) ||
    !isFiniteNumber(sampling.warmupTime)
  ) {
    throw new Error(`Invalid benchmark settings in ${directory}.`);
  }
}

/** Validates one task's latency metrics for comparison. */
function readLatency(
  latency: BenchmarkMetric | undefined,
  directory: string,
  workload: string,
): BenchmarkMetric {
  const valid =
    typeof latency?.mean === "number" &&
    Number.isFinite(latency.mean) &&
    latency.mean > 0 &&
    typeof latency.rme === "number" &&
    Number.isFinite(latency.rme) &&
    typeof latency.samplesCount === "number" &&
    latency.samplesCount > 0;
  if (!valid) throw new Error(`Invalid latency result for ${workload} in ${directory}.`);
  return latency;
}

/** Reads the latency fields from a legacy per-workload result. */
function legacyLatency(data: unknown): BenchmarkMetric | undefined {
  const latency = isRecord(data) ? data.latency : undefined;
  if (!isRecord(latency) || typeof latency.mean !== "number") return undefined;
  return {
    mean: latency.mean,
    rme: typeof latency.rme === "number" ? latency.rme : undefined,
    samplesCount: typeof latency.samplesCount === "number" ? latency.samplesCount : undefined,
  };
}

/** Reads result files from one benchmark run directory. */
function readResults(directory: string): Map<string, BenchmarkMetric> {
  if (existsSync(resolve(directory, "vitest.json"))) {
    return new Map(
      [...readBenchmarkResults(directory)].map(([name, task]) => [
        name,
        readLatency(task.latency, directory, name),
      ]),
    );
  }
  const results = new Map<string, BenchmarkMetric>();
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".json") || entry.name === "metadata.json") {
      continue;
    }
    const workload = basename(entry.name, ".json");
    const data: unknown = JSON.parse(readFileSync(resolve(directory, entry.name), "utf8"));
    results.set(workload, readLatency(legacyLatency(data), directory, workload));
  }
  return results;
}

/** Reads and validates metadata plus results from one benchmark run directory. */
function readRun(directory: string): BenchmarkRun {
  const resolvedDirectory = resolve(directory);
  return {
    directory: resolvedDirectory,
    metadata: readMetadata(resolvedDirectory),
    results: readResults(resolvedDirectory),
  };
}

/** Calculates the median of a non-empty numeric sample. */
function median(values: readonly number[]): number {
  if (values.length === 0) throw new RangeError("Cannot calculate a median from no values.");
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const middleValue = sorted[middle];
  if (middleValue === undefined) throw new Error("Missing middle benchmark sample.");
  if (sorted.length % 2 !== 0) return middleValue;
  const previousValue = sorted[middle - 1];
  if (previousValue === undefined) throw new Error("Missing preceding benchmark sample.");
  return (previousValue + middleValue) / 2;
}

/** Formats an optional measured latency for the comparison table. */
function formatLatency(value: number | undefined): string {
  return value === undefined ? "n/a" : value.toFixed(6);
}

/** Rejects benchmark runs that used different machines or runtime settings. */
function assertSameEnvironment(allRuns: readonly BenchmarkRun[]): void {
  const referenceMetadata = allRuns[0].metadata;
  for (const run of allRuns.slice(1)) {
    const changedKey = environmentKeys.find((key) => run.metadata[key] !== referenceMetadata[key]);
    if (changedKey) {
      throw new Error(
        `Incompatible benchmark environment: ${changedKey} differs between ` +
          `${allRuns[0].directory} and ${run.directory}.`,
      );
    }
    if (
      run.metadata.lookupsPerBatch !== referenceMetadata.lookupsPerBatch ||
      run.metadata.sampling.time !== referenceMetadata.sampling.time ||
      run.metadata.sampling.warmupTime !== referenceMetadata.sampling.warmupTime
    ) {
      throw new Error(`Incompatible benchmark settings in ${run.directory}.`);
    }
  }
}

/** Reports missing, unexpected, or inconsistent workloads in one benchmark run. */
function workloadSetChanges(run: BenchmarkRun, label: string): string[] {
  const actualWorkloads = new Set(run.results.keys());
  const missing = expectedWorkloads
    .filter((workload) => !actualWorkloads.has(workload))
    .map((workload) => `${label} is missing ${workload}`);
  const unexpected = [...actualWorkloads]
    .filter((workload) => !expectedWorkloads.includes(workload))
    .map((workload) => `${label} has unexpected workload ${workload}`);
  const metadataWorkloads = new Set(run.metadata.workloads);
  const metadataMatches =
    metadataWorkloads.size === actualWorkloads.size &&
    [...metadataWorkloads].every((workload) => actualWorkloads.has(workload));
  return [
    ...missing,
    ...unexpected,
    ...(metadataMatches ? [] : [`${label} metadata does not match its result files`]),
  ];
}

/** Collects workload-set differences across all base and head trials. */
function findBaselineChanges(runsBySide: readonly SideRuns[]): string[] {
  return runsBySide.flatMap(([side, runs]) =>
    runs.flatMap((run, index) => workloadSetChanges(run, `trial ${index + 1} ${side}`)),
  );
}

/** Calculates per-workload medians and percentage changes. */
function createRows(
  baseRuns: readonly BenchmarkRun[],
  headRuns: readonly BenchmarkRun[],
): ComparisonRow[] {
  const rows = expectedWorkloads.map((workload) => {
    const latency = (run: BenchmarkRun): number | undefined => {
      const mean = run.results.get(workload)?.mean;
      return mean === undefined || !workload.startsWith("query-")
        ? mean
        : mean / run.metadata.lookupsPerBatch;
    };
    const baseValues = baseRuns.map((run) => latency(run));
    const headValues = headRuns.map((run) => latency(run));
    const baseMedian = baseValues.every((value) => value !== undefined)
      ? median(baseValues)
      : undefined;
    const headMedian = headValues.every((value) => value !== undefined)
      ? median(headValues)
      : undefined;
    const change =
      baseMedian === undefined || headMedian === undefined
        ? undefined
        : (headMedian / baseMedian - 1) * 100;
    return { workload, baseMedian, headMedian, change };
  });
  return rows;
}

/** Renders a benchmark comparison and any workload inventory changes as Markdown. */
function renderComparison(
  baseRuns: readonly BenchmarkRun[],
  headRuns: readonly BenchmarkRun[],
  rows: readonly ComparisonRow[],
  baselineChanges: readonly string[],
): string {
  const baseCommits = [...new Set(baseRuns.map((run) => run.metadata.commit))].join(", ");
  const headCommits = [...new Set(headRuns.map((run) => run.metadata.commit))].join(", ");
  const lines = [
    "## Advisory benchmark comparison",
    "",
    `Base commit(s): ${baseCommits || "unknown"}`,
    `Head commit(s): ${headCommits || "unknown"}`,
    "",
    "Latency is the median of each run's Vitest mean latency in milliseconds; query values are per lookup. Positive changes are slower.",
    "",
    "| Workload | Base (ms) | Head (ms) | Change |",
    "| --- | ---: | ---: | ---: |",
    ...rows.map(({ workload, baseMedian, headMedian, change }) => {
      const formattedChange =
        change === undefined ? "n/a" : `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`;
      return `| ${workload} | ${formatLatency(baseMedian)} | ${formatLatency(headMedian)} | ${formattedChange} |`;
    }),
  ];
  if (baselineChanges.length > 0) {
    lines.push(
      "",
      "### Workload-set changes",
      "",
      ...baselineChanges.map((change) => `- ${change}`),
    );
  } else {
    lines.push("", "Workload IDs match the current benchmark inventory.");
  }

  return lines.join("\n");
}

/**
 * Compare repeated benchmark trials from base and head commits.
 *
 * @param options - Directories containing the base and head benchmark runs.
 * @returns Markdown output, workload medians, and baseline inventory differences.
 * @throws If runs are insufficient, malformed, or from incompatible commits/environments.
 */
export function compareBenchmarkRuns(options: CompareBenchmarkRunsOptions): BenchmarkComparison {
  const { baseDirectories, headDirectories } = options;
  if (baseDirectories.length < 2 || headDirectories.length < 2) {
    throw new Error("Provide at least two base runs and two head runs.");
  }

  const baseRuns = baseDirectories.map((directory) => readRun(directory));
  const headRuns = headDirectories.map((directory) => readRun(directory));
  for (const [side, runs] of [
    ["base", baseRuns],
    ["head", headRuns],
  ] as const) {
    if (new Set(runs.map((run) => run.metadata.commit)).size !== 1) {
      throw new Error(`Mixed ${side} commits in benchmark trials.`);
    }
  }
  assertSameEnvironment([...baseRuns, ...headRuns]);
  const baselineChanges = findBaselineChanges([
    ["base", baseRuns],
    ["head", headRuns],
  ]);
  const rows = createRows(baseRuns, headRuns);
  const text = renderComparison(baseRuns, headRuns, rows, baselineChanges);
  return { baselineChanges, rows, text };
}

/** Parses repeated base/head directory arguments from the command line. */
function parseArguments(args: string[]): CompareBenchmarkRunsOptions {
  const baseDirectories: string[] = [];
  const headDirectories: string[] = [];
  for (let index = 0; index < args.length; index++) {
    const option = args[index];
    const directory = args[index + 1];
    if (!directory || !["--base", "--head"].includes(option)) {
      throw new Error(`Expected repeated --base <directory> and --head <directory> arguments.`);
    }
    (option === "--base" ? baseDirectories : headDirectories).push(directory);
    index++;
  }
  return { baseDirectories, headDirectories };
}

/** Runs the comparison CLI and writes its Markdown output. */
function main(): void {
  const comparison = compareBenchmarkRuns(parseArguments(process.argv.slice(2)));
  process.stdout.write(`${comparison.text}\n`);
  /* oxlint-disable node/no-process-env -- GitHub Actions provides the optional job-summary path. */
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${comparison.text}\n`);
  }
  /* oxlint-enable node/no-process-env */
  if (comparison.baselineChanges.length > 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.filename === resolve(process.argv[1])) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  }
}
