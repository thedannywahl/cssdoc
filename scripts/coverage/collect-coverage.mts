import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

/** Run Vite+ and propagate interruptions explicitly. */
export function runVp(args: string[]): number {
  const result = spawnSync("vp", args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status === null) throw new Error(`Vite+ interrupted: ${String(result.signal)}.`);
  return result.status;
}

/** Collect and merge coverage before applying the configured thresholds. */
export function collectCoverage(reportsDirectory: string, patch = false): number {
  const temp = resolve(".test-tmp");
  mkdirSync(temp, { recursive: true });
  const directory = mkdtempSync(join(temp, "coverage-blobs-"));
  const blobs = join(directory, "blobs");
  mkdirSync(blobs);
  const disabledThresholds = [
    "--coverage.thresholds.perFile=false",
    "--coverage.thresholds.statements=0",
    "--coverage.thresholds.branches=0",
    "--coverage.thresholds.functions=0",
    "--coverage.thresholds.lines=0",
  ];
  try {
    const main = runVp([
      "test",
      "--run",
      "--coverage",
      "--config",
      "vite.coverage.config.ts",
      "--maxWorkers=1",
      "--reporter=dot",
      "--reporter=blob",
      `--outputFile.blob=${join(blobs, "main.json")}`,
      `--coverage.reportsDirectory=${join(directory, "main")}`,
      ...disabledThresholds,
    ]);
    if (main !== 0) return main;
    const roots = runVp([
      "test",
      "--run",
      "--coverage",
      "--config",
      "scripts/coverage/vitest.root-coverage.config.ts",
      "--testNamePattern=coverage (resolves|rejects)",
      "--reporter=dot",
      "--reporter=blob",
      `--outputFile.blob=${join(blobs, "roots.json")}`,
      `--coverage.reportsDirectory=${join(directory, "roots")}`,
      ...disabledThresholds,
    ]);
    if (roots !== 0) return roots;
    return runVp([
      "test",
      "--run",
      "--coverage",
      "--config",
      "vite.coverage.config.ts",
      `--mergeReports=${blobs}`,
      `--coverage.reportsDirectory=${reportsDirectory}`,
      ...(patch ? ["--coverage.reporter=lcovonly", ...disabledThresholds] : []),
    ]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  process.exitCode = collectCoverage(resolve(".coverage-reports"));
}
