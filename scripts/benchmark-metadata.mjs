import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { arch, platform, release } from "node:os";
import { resolve } from "node:path";

import { BENCHMARK_FIXTURE_REVISION, BENCHMARK_WORKLOADS } from "../benchmarks/workloads.mjs";

const reportDirectory = resolve(".bench-reports");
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

for (const file of expectedFiles) JSON.parse(readFileSync(resolve(reportDirectory, file), "utf8"));

/* oxlint-disable node/no-process-env -- The report records the runner used for each measurement. */
const runner =
  process.env.GITHUB_ACTIONS === "true"
    ? `${process.env.RUNNER_OS ?? "unknown"}/${process.env.RUNNER_ARCH ?? arch()}`
    : "local";
/* oxlint-enable node/no-process-env */

const metadata = {
  schemaVersion: 1,
  commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  runtime: process.version,
  platform: `${platform()} ${release()}`,
  architecture: arch(),
  runner,
  vitePlus: vitePlus.version,
  vitest: vitest.version,
  fixtureRevision: BENCHMARK_FIXTURE_REVISION,
  workloads: [...expectedWorkloads].sort(),
};

writeFileSync(resolve(reportDirectory, "metadata.json"), `${JSON.stringify(metadata, null, 2)}\n`);
process.stdout.write(`Wrote metadata for ${expectedWorkloads.length} benchmark workloads.\n`);
