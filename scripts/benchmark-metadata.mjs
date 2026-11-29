import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { arch, cpus, platform, release } from "node:os";
import { resolve } from "node:path";

import {
  BENCHMARK_FIXTURE_REVISION,
  BENCHMARK_LOOKUPS_PER_BATCH,
  BENCHMARK_SAMPLING,
  BENCHMARK_WORKLOADS,
} from "../benchmarks/workloads.mjs";

/* oxlint-disable node/no-process-env -- The benchmark task supplies the isolated run directory. */
if (!process.env.CSSDOC_BENCH_REPORT_DIR) throw new Error("Missing CSSDOC_BENCH_REPORT_DIR.");
const reportDirectory = resolve(process.env.CSSDOC_BENCH_REPORT_DIR);
/* oxlint-enable node/no-process-env */
const vitePlus = JSON.parse(readFileSync(resolve("node_modules/vite-plus/package.json"), "utf8"));
const vitest = JSON.parse(
  readFileSync(resolve("node_modules/@vitest/coverage-v8/package.json"), "utf8"),
);
const expectedWorkloads = Object.values(BENCHMARK_WORKLOADS);
const expectedFiles = new Set(expectedWorkloads.map((id) => `${id}.json`));
const actualFiles = readdirSync(reportDirectory, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
  .map((entry) => entry.name)
  .filter((name) => name !== "metadata.json");
const missing = [...expectedFiles].filter((name) => !actualFiles.includes(name));
const unexpected = actualFiles.filter((name) => !expectedFiles.has(name));
if (missing.length > 0 || unexpected.length > 0) {
  throw new Error(
    `Benchmark result set is incomplete. Missing: ${missing.join(", ") || "none"}. ` +
      `Unexpected: ${unexpected.join(", ") || "none"}.`,
  );
}

for (const file of expectedFiles) {
  const { latency, totalTime } = JSON.parse(readFileSync(resolve(reportDirectory, file), "utf8"));
  if (
    !Number.isFinite(latency?.mean) ||
    latency.mean <= 0 ||
    !Number.isFinite(latency.rme) ||
    latency.rme < 0 ||
    !Number.isInteger(latency.samplesCount) ||
    latency.samplesCount <= 0 ||
    !Number.isFinite(totalTime) ||
    totalTime < BENCHMARK_SAMPLING.time
  ) {
    throw new Error(`Invalid benchmark result: ${file}.`);
  }
}

/* oxlint-disable node/no-process-env -- The report records the runner used for each measurement. */
const runner =
  process.env.GITHUB_ACTIONS === "true"
    ? `${process.env.RUNNER_OS ?? "unknown"}/${process.env.RUNNER_ARCH ?? arch()}`
    : "local";
/* oxlint-enable node/no-process-env */

const metadata = {
  schemaVersion: 2,
  commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  dirty: execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim().length > 0,
  runtime: process.version,
  platform: `${platform()} ${release()}`,
  architecture: arch(),
  cpu: cpus()[0].model,
  runner,
  vitePlus: vitePlus.version,
  vitest: vitest.version,
  fixtureRevision: BENCHMARK_FIXTURE_REVISION,
  fingerprint: createHash("sha256")
    .update(readFileSync(new URL("../benchmarks/workloads.mjs", import.meta.url)))
    .update(readFileSync(new URL("../benchmarks/tests/cssdoc.bench.mjs", import.meta.url)))
    .update(readFileSync(new URL("../benchmarks/fixtures/controls.css", import.meta.url)))
    .update(readFileSync(new URL("../benchmarks/fixtures/panels.css", import.meta.url)))
    .update(readFileSync(new URL("../vite.bench.config.ts", import.meta.url)))
    .update(readFileSync(new URL("../vite.config.ts", import.meta.url)))
    .digest("hex"),
  sampling: BENCHMARK_SAMPLING,
  lookupsPerBatch: BENCHMARK_LOOKUPS_PER_BATCH,
  corpus: { files: 2, bytes: 1270, records: 4 },
  units: "milliseconds per operation; query results are milliseconds per batch",
  workloads: [...expectedWorkloads].sort(),
};

writeFileSync(resolve(reportDirectory, "metadata.json"), `${JSON.stringify(metadata, null, 2)}\n`, {
  flag: "wx",
});
process.stdout.write(`Wrote metadata for ${expectedWorkloads.length} benchmark workloads.\n`);
