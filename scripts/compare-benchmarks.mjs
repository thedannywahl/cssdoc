import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";

import { BENCHMARK_WORKLOADS } from "../benchmarks/workloads.mjs";

const expectedWorkloads = Object.values(BENCHMARK_WORKLOADS);
const environmentKeys = [
  "runtime",
  "platform",
  "architecture",
  "runner",
  "vitePlus",
  "vitest",
  "fixtureRevision",
];

function readRun(directory) {
  const resolvedDirectory = resolve(directory);
  const metadata = JSON.parse(readFileSync(resolve(resolvedDirectory, "metadata.json"), "utf8"));
  if (metadata.schemaVersion !== 1 || !Array.isArray(metadata.workloads)) {
    throw new Error(`Unsupported benchmark metadata in ${resolvedDirectory}.`);
  }
  const missingMetadata = ["commit", ...environmentKeys].filter(
    (key) => typeof metadata[key] !== "string" || metadata[key].length === 0,
  );
  if (missingMetadata.length > 0) {
    throw new Error(
      `Benchmark metadata in ${resolvedDirectory} is missing: ${missingMetadata.join(", ")}.`,
    );
  }

  const results = new Map();
  for (const entry of readdirSync(resolvedDirectory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".json") || entry.name === "metadata.json") {
      continue;
    }
    const workload = basename(entry.name, ".json");
    const result = JSON.parse(readFileSync(resolve(resolvedDirectory, entry.name), "utf8"));
    if (
      typeof result.latency?.mean !== "number" ||
      !Number.isFinite(result.latency.mean) ||
      result.latency.mean <= 0 ||
      typeof result.latency?.rme !== "number" ||
      !Number.isFinite(result.latency.rme) ||
      typeof result.latency?.samplesCount !== "number" ||
      result.latency.samplesCount <= 0
    ) {
      throw new Error(`Invalid latency result for ${workload} in ${resolvedDirectory}.`);
    }
    results.set(workload, result.latency);
  }
  return { directory: resolvedDirectory, metadata, results };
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
    for (const key of environmentKeys) {
      if (run.metadata[key] !== referenceMetadata[key]) {
        throw new Error(
          `Incompatible benchmark environment: ${key} differs between ` +
            `${allRuns[0].directory} and ${run.directory}.`,
        );
      }
    }
  }
}

function findBaselineChanges(runsBySide) {
  const baselineChanges = [];
  for (const [side, runs] of runsBySide) {
    for (const [index, run] of runs.entries()) {
      const label = `trial ${index + 1} ${side}`;
      const actualWorkloads = new Set(run.results.keys());
      for (const workload of expectedWorkloads) {
        if (!actualWorkloads.has(workload)) baselineChanges.push(`${label} is missing ${workload}`);
      }
      for (const workload of actualWorkloads) {
        if (!expectedWorkloads.includes(workload)) {
          baselineChanges.push(`${label} has unexpected workload ${workload}`);
        }
      }
      const metadataWorkloads = new Set(run.metadata.workloads);
      if (
        metadataWorkloads.size !== actualWorkloads.size ||
        [...metadataWorkloads].some((workload) => !actualWorkloads.has(workload))
      ) {
        baselineChanges.push(`${label} metadata does not match its result files`);
      }
    }
  }
  return baselineChanges;
}

function createRows(baseRuns, headRuns) {
  const rows = expectedWorkloads.map((workload) => {
    const baseValues = baseRuns.map((run) => run.results.get(workload)?.mean);
    const headValues = headRuns.map((run) => run.results.get(workload)?.mean);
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
    "Latency is the median of each run's Vitest mean latency in milliseconds; positive changes are slower.",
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
