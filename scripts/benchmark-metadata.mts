import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { arch, cpus, platform, release } from "node:os";
import { resolve } from "node:path";

import {
  BENCHMARK_FIXTURE_REVISION,
  BENCHMARK_LOOKUPS_PER_BATCH,
  BENCHMARK_SAMPLING,
  BENCHMARK_SCENARIOS,
  BENCHMARK_WORKLOADS,
} from "../benchmarks/workloads.mts";
import { readBenchmarkResults, toBencherMetrics } from "./benchmark-results.mts";

/** Narrows JSON objects without trusting `JSON.parse`'s return type. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads and validates the package version from a package manifest. */
function readPackageVersion(path: string): string {
  const manifest: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isRecord(manifest) || typeof manifest.version !== "string") {
    throw new TypeError(`Invalid package manifest: ${path}.`);
  }
  return manifest.version;
}

/* oxlint-disable node/no-process-env -- The benchmark task supplies the isolated run directory. */
if (!process.env.CSSDOC_BENCH_REPORT_DIR) throw new Error("Missing CSSDOC_BENCH_REPORT_DIR.");
/** Isolated directory receiving this benchmark's result artifacts. */
const reportDirectory = resolve(process.env.CSSDOC_BENCH_REPORT_DIR);
/* oxlint-enable node/no-process-env */
/** Installed Vite+ package version recorded with the benchmark. */
const vitePlusVersion = readPackageVersion(resolve("node_modules/vite-plus/package.json"));
/** Installed Vitest package version recorded with the benchmark. */
const vitestVersion = readPackageVersion(resolve("node_modules/@vitest/coverage-v8/package.json"));
/** Stable workload IDs expected in the benchmark result set. */
const expectedWorkloads: string[] = Object.values(BENCHMARK_WORKLOADS);
/** Bencher metrics converted from the completed Vitest report. */
const metrics = toBencherMetrics(
  readBenchmarkResults(reportDirectory),
  BENCHMARK_LOOKUPS_PER_BATCH,
);

/* oxlint-disable node/no-process-env -- Docker supplies checkout identity because the image excludes .git. */
/** Docker checkout commit supplied by the isolated runner, when present. */
const dockerCommit = process.env.CSSDOC_BENCH_COMMIT;
/** Docker checkout dirty state supplied by the isolated runner, when present. */
const dockerDirty = process.env.CSSDOC_BENCH_DIRTY;
/** Label identifying the benchmark execution environment. */
let runner = "local";
if (dockerCommit !== undefined || dockerDirty !== undefined) {
  if (
    !/^[a-f0-9]{40}$/u.test(dockerCommit ?? "") ||
    (dockerDirty !== "true" && dockerDirty !== "false")
  ) {
    throw new Error("Invalid Docker benchmark checkout identity.");
  }
  runner = "docker";
} else if (process.env.GITHUB_ACTIONS === "true") {
  runner = `${process.env.RUNNER_OS ?? "unknown"}/${process.env.RUNNER_ARCH ?? arch()}`;
}
/* oxlint-enable node/no-process-env */

/** Hash the authored inputs as well as the benchmark definitions. */
const fingerprint = createHash("sha256")
  .update(readFileSync(new URL("../benchmarks/workloads.mts", import.meta.url)))
  .update(readFileSync(new URL("../benchmarks/tests/cssdoc.bench.mjs", import.meta.url)))
  .update(readFileSync(new URL("../benchmarks/fixtures/controls.css", import.meta.url)))
  .update(readFileSync(new URL("../benchmarks/fixtures/panels.css", import.meta.url)))
  .update(readFileSync(new URL("../vite.bench.config.ts", import.meta.url)))
  .update(readFileSync(new URL("../vite.config.ts", import.meta.url)))
  .update(readFileSync(new URL("../vite.shared.ts", import.meta.url)));
for (const { config, css } of BENCHMARK_SCENARIOS) {
  fingerprint.update(readFileSync(new URL(`../${config}`, import.meta.url)));
  fingerprint.update(readFileSync(new URL(`../${css}`, import.meta.url)));
}

/** Run metadata that accompanies benchmark results and supports comparable-run checks. */
const metadata = {
  schemaVersion: 2,
  commit: dockerCommit ?? execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  dirty:
    runner === "docker"
      ? dockerDirty === "true"
      : execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim().length > 0,
  runtime: process.version,
  platform: `${platform()} ${release()}`,
  architecture: arch(),
  cpu: cpus()[0].model,
  runner,
  vitePlus: vitePlusVersion,
  vitest: vitestVersion,
  fixtureRevision: BENCHMARK_FIXTURE_REVISION,
  fingerprint: fingerprint.digest("hex"),
  sampling: BENCHMARK_SAMPLING,
  lookupsPerBatch: BENCHMARK_LOOKUPS_PER_BATCH,
  corpus: { files: 2, bytes: 1270, records: 4 },
  units: "milliseconds per operation; query results are milliseconds per batch",
  workloads: [...expectedWorkloads].sort(),
};

writeFileSync(resolve(reportDirectory, "bencher.json"), `${JSON.stringify(metrics, null, 2)}\n`, {
  flag: "wx",
});
writeFileSync(resolve(reportDirectory, "metadata.json"), `${JSON.stringify(metadata, null, 2)}\n`, {
  flag: "wx",
});
process.stdout.write(
  `Wrote metadata for ${expectedWorkloads.length} benchmark workloads in ${reportDirectory}.\n`,
);
