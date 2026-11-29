import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";

import { BENCHMARK_WORKLOADS } from "../benchmarks/workloads.mjs";
import { readBenchmarkResults } from "./benchmark-results.mjs";

const expectedWorkloads = Object.values(BENCHMARK_WORKLOADS);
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
];

function readMetadata(directory) {
  const metadata = JSON.parse(readFileSync(resolve(directory, "metadata.json"), "utf8"));
  if (metadata.schemaVersion !== 2 || !Array.isArray(metadata.workloads)) {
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
  if (
    !Number.isInteger(metadata.lookupsPerBatch) ||
    metadata.lookupsPerBatch <= 0 ||
    !Number.isFinite(metadata.sampling?.time) ||
    !Number.isFinite(metadata.sampling?.warmupTime)
  ) {
    throw new Error(`Invalid benchmark settings in ${directory}.`);
  }
  return metadata;
}

function readLatency(latency, directory, workload) {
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

function readResults(directory) {
  if (existsSync(resolve(directory, "vitest.json"))) {
    return new Map(
      [...readBenchmarkResults(directory)].map(([name, task]) => [
        name,
        readLatency(task.latency, directory, name),
      ]),
    );
  }
  const results = new Map();
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".json") || entry.name === "metadata.json") {
      continue;
    }
    const workload = basename(entry.name, ".json");
    const { latency } = JSON.parse(readFileSync(resolve(directory, entry.name), "utf8"));
    results.set(workload, readLatency(latency, directory, workload));
  }
  return results;
}

function readRun(directory) {
  const resolvedDirectory = resolve(directory);
  return {
    directory: resolvedDirectory,
    metadata: readMetadata(resolvedDirectory),
    results: readResults(resolvedDirectory),
  };
}

function median(values) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function formatLatency(value) {
  return value === undefined ? "n/a" : value.toFixed(6);
}

function assertSameEnvironment(allRuns) {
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

function workloadSetChanges(run, label) {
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

function findBaselineChanges(runsBySide) {
  return runsBySide.flatMap(([side, runs]) =>
    runs.flatMap((run, index) => workloadSetChanges(run, `trial ${index + 1} ${side}`)),
  );
}

function createRows(baseRuns, headRuns) {
  const rows = expectedWorkloads.map((workload) => {
    const latency = (run) => {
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

function renderComparison(baseRuns, headRuns, rows, baselineChanges) {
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

export function compareBenchmarkRuns({ baseDirectories, headDirectories }) {
  if (baseDirectories.length < 2 || headDirectories.length < 2) {
    throw new Error("Provide at least two base runs and two head runs.");
  }

  const baseRuns = baseDirectories.map((directory) => readRun(directory));
  const headRuns = headDirectories.map((directory) => readRun(directory));
  for (const [side, runs] of [
    ["base", baseRuns],
    ["head", headRuns],
  ]) {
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

function parseArguments(args) {
  const baseDirectories = [];
  const headDirectories = [];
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

function main() {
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
