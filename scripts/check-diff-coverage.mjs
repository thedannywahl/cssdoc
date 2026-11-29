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
import picomatch from "picomatch";

import config from "../vite.config.ts";

const patchFloor = 85;
const { include, exclude } = config.test.coverage;
const inCoverageScope = picomatch(include, { dot: true, ignore: exclude });

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
}

function checkedHead(staged) {
  const tracked = git("diff", "--name-only", ...(staged ? [] : ["HEAD"]), "--");
  const untracked = git("ls-files", "--others", "--exclude-standard");
  if (tracked || untracked) {
    const target = staged ? "the index. Stage or stash the remaining changes." : "HEAD.";
    throw new Error(`Coverage requires the working tree to match ${target}`);
  }
  return git("rev-parse", "HEAD");
}

function stagedSnapshot() {
  return `${checkedHead(true)}\n${git("diff", "--cached", "--binary", "--no-ext-diff", "--", ".")}`;
}

function assertSameStagedSnapshot(snapshot) {
  if (stagedSnapshot() !== snapshot) {
    throw new Error("The staged snapshot changed during coverage. Rerun the check.");
  }
}

function runVp(args) {
  const result = spawnSync("vp", args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status === null) throw new Error(`Vite+ interrupted: ${result.signal}.`);
  return result.status;
}

function scorePatch(files, reportPath) {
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

function collectAndScoreStaged(files, snapshot) {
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

function main() {
  const { values } = parseArgs({ options: { base: { type: "string" } } });
  const staged = values.base === undefined;
  const snapshot = staged ? stagedSnapshot() : checkedHead(false);
  const files = getGitDiff(values.base ?? "HEAD", "...", {
    ignoreStaged: !staged,
    ignoreUnstaged: true,
  }).filter((file) => file.addedLines.size > 0 && inCoverageScope(file.filePath));

  if (files.length === 0) {
    console.log("No changed files in Vitest's coverage scope.");
    return 0;
  }
  if (staged) return collectAndScoreStaged(files, snapshot);

  const metadata = JSON.parse(readFileSync(".coverage-reports/metadata.json", "utf8"));
  if (metadata.commit !== snapshot || metadata.dirty !== false) {
    throw new Error("Expected a coverage report from the current clean commit.");
  }
  return scorePatch(files, ".coverage-reports/lcov.info");
}

process.exitCode = main();
