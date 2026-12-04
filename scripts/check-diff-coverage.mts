import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import {
  calculateDiffCoverage,
  getGitDiff,
  parseLcov,
  printReport,
  toRepoRelativePath,
} from "diff-cover-js";
import type { FileDiff } from "diff-cover-js";
import picomatch from "picomatch";

import config from "../vite.config.ts";

/** Minimum changed-line coverage required for a patch. */
const patchFloor = 85;
/** Coverage options shared with Vitest's report scope. */
const coverageOptions = config.test?.coverage;
if (!coverageOptions?.include || !coverageOptions.exclude) {
  throw new Error("Coverage include and exclude patterns must be configured.");
}
const { include, exclude } = coverageOptions;
/** Matcher for source files included in coverage reports. */
const inCoverageScope = picomatch(include, { dot: true, ignore: exclude });

/**
 * Run Git and return trimmed output.
 *
 * @param args - Git command arguments.
 * @returns Standard output from Git.
 */
function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
}

/**
 * Ensure the working tree matches the selected comparison boundary.
 *
 * @param staged - Whether the staged index is the comparison boundary.
 * @returns Current commit hash.
 */
function checkedHead(staged: boolean): string {
  const tracked = git("diff", "--name-only", ...(staged ? [] : ["HEAD"]), "--");
  const untracked = git("ls-files", "--others", "--exclude-standard");
  if (tracked || untracked) {
    const target = staged ? "the index. Stage or stash the remaining changes." : "HEAD.";
    throw new Error(`Coverage requires the working tree to match ${target}`);
  }
  return git("rev-parse", "HEAD");
}

/**
 * Capture the current commit and staged diff for later consistency checks.
 *
 * @returns Snapshot string for the staged state.
 */
function stagedSnapshot(): string {
  return `${checkedHead(true)}\n${git("diff", "--cached", "--binary", "--no-ext-diff", "--", ".")}`;
}

/**
 * Reject staged changes made while coverage is being collected.
 *
 * @param snapshot - Snapshot captured before the coverage run.
 */
function assertSameStagedSnapshot(snapshot: string): void {
  if (stagedSnapshot() !== snapshot) {
    throw new Error("The staged snapshot changed during coverage. Rerun the check.");
  }
}

/**
 * Run Vite+ and return its exit status.
 *
 * @param args - Vite+ command arguments.
 * @returns Vite+ process exit status.
 */
function runVp(args: string[]): number {
  const result = spawnSync("vp", args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status === null) throw new Error(`Vite+ interrupted: ${String(result.signal)}.`);
  return result.status;
}

/**
 * Score changed source lines against an LCOV report.
 *
 * @param files - Changed files in Vitest's coverage scope.
 * @param reportPath - LCOV report path.
 * @returns Exit status for the patch-coverage threshold.
 */
function scorePatch(files: FileDiff[], reportPath: string): number {
  const coverage = parseLcov(reportPath);
  const instrumented = new Set([...coverage.keys()].map((file) => toRepoRelativePath(file)));
  const missing = files.filter((file) => !instrumented.has(file.filePath));
  if (missing.length > 0) {
    throw new Error(
      `LCOV is missing changed source files:\n${missing.map((file) => file.filePath).join("\n")}`,
    );
  }

  const report = calculateDiffCoverage(files, coverage, { noDefaultExcludes: true });
  if (report.totalCoverable === 0) {
    console.log("No changed executable lines to measure.");
    return 0;
  }
  printReport(report);
  if (report.overallPercent < patchFloor) {
    console.error(`Changed-line coverage is below ${patchFloor}%.`);
    return 1;
  }
  return 0;
}

/**
 * Build, collect fresh coverage, and score the staged patch.
 *
 * @param files - Changed files in Vitest's coverage scope.
 * @param snapshot - Staged state captured before the build.
 * @returns Exit status for the build, tests, or coverage threshold.
 */
function collectAndScoreStaged(files: FileDiff[], snapshot: string): number {
  const build = runVp(["run", "build"]);
  if (build !== 0) return build;
  assertSameStagedSnapshot(snapshot);

  const temp = resolve(".test-tmp");
  mkdirSync(temp, { recursive: true });
  const directory = mkdtempSync(join(temp, "staged-coverage-"));
  try {
    const status = runVp([
      "test",
      "--run",
      "--coverage",
      "--config",
      "vite.coverage.config.ts",
      "--coverage.reporter=lcovonly",
      `--coverage.reportsDirectory=${directory}`,
      "--coverage.thresholds.perFile=false",
      "--coverage.thresholds.statements=0",
      "--coverage.thresholds.branches=0",
      "--coverage.thresholds.functions=0",
      "--coverage.thresholds.lines=0",
    ]);
    if (status !== 0) return status;
    assertSameStagedSnapshot(snapshot);
    return scorePatch(files, join(directory, "lcov.info"));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/**
 * Run staged or pull-request diff coverage.
 *
 * @returns Process exit status.
 */
function main(): number {
  const { values } = parseArgs({ options: { base: { type: "string" } } });
  const staged = values.base === undefined;
  const snapshot = staged ? stagedSnapshot() : checkedHead(false);
  const files: FileDiff[] = getGitDiff(values.base ?? "HEAD", "...", {
    ignoreStaged: !staged,
    ignoreUnstaged: true,
  }).filter((file) => file.addedLines.size > 0 && inCoverageScope(file.filePath));

  if (files.length === 0) {
    console.log("No changed files in Vitest's coverage scope.");
    return 0;
  }
  if (staged) return collectAndScoreStaged(files, snapshot);

  const metadata: unknown = JSON.parse(readFileSync(".coverage-reports/metadata.json", "utf8"));
  if (
    metadata === null ||
    typeof metadata !== "object" ||
    !("commit" in metadata) ||
    metadata.commit !== snapshot ||
    !("dirty" in metadata) ||
    metadata.dirty !== false
  ) {
    throw new Error("Expected a coverage report from the current clean commit.");
  }
  return scorePatch(files, ".coverage-reports/lcov.info");
}

process.exitCode = main();
