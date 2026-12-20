import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

/** Required line and branch percentages for one package. */
type CoverageFloor = { lines: number; branches: number };
/** Percentage from a serialized coverage report. */
type ReportedCoverage = { pct: number | null };
/** Line and branch percentages for one package. */
type PackageCoverage = { lines: ReportedCoverage; branches: ReportedCoverage };
/** Validated package coverage report shape. */
type CoverageReport = { packages: Record<string, PackageCoverage> };

/** Minimum accepted line and branch coverage by package. */
const floors = {
  "packages/core": { lines: 85, branches: 70 },
  "packages/regex": { lines: 95, branches: 95 },
  "packages/index": { lines: 80, branches: 70 },
  "packages/providers": { lines: 75, branches: 60 },
  "packages/lint-core": { lines: 90, branches: 70 },
  "emitters/markdown": { lines: 88, branches: 70 },
  "emitters/html": { lines: 80, branches: 55 },
  "emitters/json": { lines: 95, branches: 95 },
  "emitters/llms": { lines: 80, branches: 50 },
} satisfies Record<string, CoverageFloor>;
/** Coverage report path from the CLI or the default report location. */
const reportPath = resolve(process.argv[2] ?? ".coverage-reports/package-summary.json");
/** Validated package coverage report. */
const report = parseCoverageReport(JSON.parse(readFileSync(reportPath, "utf8")), reportPath);
/** Whether unmet floors should fail this command. */
const enforce = process.argv.includes("--enforce");
/** Package floors that are missing or below threshold. */
const failures: string[] = [];
/** Rendered Markdown table rows. */
const rows: string[] = [
  "| Package | Lines | Floor | Branches | Floor | Status |",
  "| --- | ---: | ---: | ---: | ---: | --- |",
];

/**
 * Validate that a value is a non-array object.
 *
 * @param value - Value to inspect.
 * @returns Whether the value is a string-keyed object.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Reads and validates one package coverage percentage. */
function parseCoveragePercentage(
  metrics: Record<string, unknown>,
  dimension: "lines" | "branches",
  name: string,
  file: string,
): ReportedCoverage {
  const metric = metrics[dimension];
  if (!isRecord(metric)) {
    throw new Error(`Missing ${dimension} coverage for ${name} in ${file}`);
  }
  const { pct } = metric;
  if (pct !== null && (typeof pct !== "number" || !Number.isFinite(pct) || pct < 0 || pct > 100)) {
    throw new Error(`Invalid ${dimension} coverage for ${name} in ${file}`);
  }
  return { pct };
}

/**
 * Parse the package percentages used by the configured coverage floors.
 *
 * @param value - Parsed report value.
 * @param file - Report path used in validation errors.
 * @returns Validated package coverage.
 */
function parseCoverageReport(value: unknown, file: string): CoverageReport {
  if (!isRecord(value) || !isRecord(value.packages)) {
    throw new Error(`Invalid package coverage report: ${file}`);
  }
  const packages: Record<string, PackageCoverage> = {};
  for (const [name, metrics] of Object.entries(value.packages)) {
    if (!isRecord(metrics)) {
      throw new Error(`Invalid package coverage metrics for ${name} in ${file}`);
    }
    packages[name] = {
      lines: parseCoveragePercentage(metrics, "lines", name, file),
      branches: parseCoveragePercentage(metrics, "branches", name, file),
    };
  }
  return { packages };
}

for (const [name, floor] of Object.entries(floors)) {
  const metrics = report.packages[name];
  if (metrics === undefined) {
    rows.push(`| ${name} | n/a | ${floor.lines}% | n/a | ${floor.branches}% | Missing |`);
    failures.push(`${name} is missing from the coverage report`);
    continue;
  }
  const lines = metrics.lines.pct;
  const branches = metrics.branches.pct;
  const passed =
    typeof lines === "number" &&
    typeof branches === "number" &&
    lines >= floor.lines &&
    branches >= floor.branches;
  if (!passed) failures.push(`${name}: lines ${lines ?? "n/a"}%, branches ${branches ?? "n/a"}%`);
  rows.push(
    `| ${name} | ${lines === null ? "n/a" : `${lines}%`} | ${floor.lines}% | ${branches === null ? "n/a" : `${branches}%`} | ${floor.branches}% | ${passed ? "Pass" : "Below floor"} |`,
  );
}

/** Report heading reflects whether floor violations are enforced. */
const heading = enforce ? "## Coverage ratchet (enforced)" : "## Coverage ratchet (advisory)";
/** Summary of all missing or unmet package floors. */
const detail =
  failures.length === 0
    ? "All configured package floors are met."
    : `${failures.length} package floor${failures.length === 1 ? "" : "s"} not met: ${failures.join("; ")}.`;
/** Complete Markdown coverage ratchet report. */
const output = `${heading}\n\n${detail}\n\n${rows.join("\n")}`;
process.stdout.write(`${output}\n`);

/* oxlint-disable node/no-process-env -- Append the advisory table to the GitHub job summary. */
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${output}\n`);
}
/* oxlint-enable node/no-process-env */

if (enforce && failures.length > 0) process.exitCode = 1;
