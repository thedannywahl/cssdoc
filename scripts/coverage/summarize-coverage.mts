import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { arch, platform, release } from "node:os";
import { dirname, resolve } from "node:path";

import { readPackageVersion } from "../package/package-version.mts";
import {
  isCoverageMetric,
  packageForPath,
  parseCoverageSummary,
  type CoverageMetric,
  type CoverageMetrics,
  type MetricName,
} from "./coverage-summary.mts";

/** Coverage counts with the computed percentage for one dimension. */
type ReportedMetric = CoverageMetric & { pct: number | null };
/** Reported percentages keyed by coverage dimension. */
type ReportedMetrics = Record<MetricName, ReportedMetric>;

/** Workspace root used to classify report paths. */
const root = resolve(".");
/** Coverage report path from the CLI or the default report location. */
const reportPath = resolve(process.argv[2] ?? ".coverage-reports/coverage-summary.json");
/** Validated coverage report with one entry per file and an aggregate total. */
const summary = parseCoverageSummary(JSON.parse(readFileSync(reportPath, "utf8")), reportPath);
/** Installed Vite+ package version. */
const vitePlusVersion = readPackageVersion(resolve("node_modules/vite-plus/package.json"));
/** Installed Vitest coverage package version. */
const vitestVersion = readPackageVersion(resolve("node_modules/@vitest/coverage-v8/package.json"));
/** Coverage dimensions included in reports. */
const metricNames = ["statements", "branches", "functions", "lines"] as const;
/** Aggregated coverage metrics keyed by package name. */
const packages = new Map<string, CoverageMetrics>();
/** Number of source files included in the report. */
let sourceFileCount = 0;

/**
 * Create an empty accumulator for each coverage dimension.
 *
 * @returns Zeroed coverage metrics.
 */
function newMetrics(): CoverageMetrics {
  return {
    statements: { covered: 0, total: 0 },
    branches: { covered: 0, total: 0 },
    functions: { covered: 0, total: 0 },
    lines: { covered: 0, total: 0 },
  };
}

/**
 * Add source counts into a target metrics accumulator.
 *
 * @param target - Metrics being accumulated.
 * @param source - Metrics to add.
 */
function addMetrics(target: CoverageMetrics, source: CoverageMetrics): void {
  for (const name of metricNames) {
    const metric = source[name];
    addMetric(target[name], metric, name);
  }
}

/** Adds one validated coverage dimension to an accumulator. */
function addMetric(target: CoverageMetric, metric: CoverageMetric, name: MetricName): void {
  if (!isCoverageMetric(metric)) {
    throw new Error(`Coverage report is missing valid ${name} counts.`);
  }
  target.covered += metric.covered;
  target.total += metric.total;
}

/** File-level coverage entries, excluding the aggregate row. */
const fileReports = Object.entries(summary).filter(([file]) => file !== "total");

for (const [file, report] of fileReports) {
  const packageName = packageForPath(file, root);
  const aggregate = packages.get(packageName) ?? newMetrics();
  addMetrics(aggregate, report);
  packages.set(packageName, aggregate);
  sourceFileCount++;
}

/** Overall metrics aggregated from the package totals. */
const overall = newMetrics();
for (const metrics of packages.values()) addMetrics(overall, metrics);
if (metricNames.every((name) => overall[name].total === 0)) {
  throw new Error(`Coverage report has no measurable metrics: ${reportPath}`);
}
for (const name of metricNames) {
  if (
    overall[name].covered !== summary.total?.[name]?.covered ||
    overall[name].total !== summary.total?.[name]?.total
  ) {
    throw new Error(`Package coverage totals do not reconcile with the overall ${name} total.`);
  }
}

/**
 * Format a coverage percentage for a Markdown table.
 *
 * @param metric - Coverage counts to format.
 * @returns Percentage or `n/a` when the total is zero.
 */
function percentage(metric: CoverageMetric): string {
  return metric.total === 0 ? "n/a" : `${((metric.covered / metric.total) * 100).toFixed(1)}%`;
}

/**
 * Add percentage values to metrics for JSON output.
 *
 * @param metrics - Coverage counts to serialize.
 * @returns Metrics with a rounded percentage for each dimension.
 */
function reportMetrics(metrics: CoverageMetrics): ReportedMetrics {
  const reported = (name: MetricName): ReportedMetric => ({
    ...metrics[name],
    pct:
      metrics[name].total === 0
        ? null
        : Number(((metrics[name].covered / metrics[name].total) * 100).toFixed(2)),
  });
  return {
    statements: reported("statements"),
    branches: reported("branches"),
    functions: reported("functions"),
    lines: reported("lines"),
  };
}

/**
 * Format one package's coverage table row.
 *
 * @param name - Package label.
 * @param metrics - Package coverage counts.
 * @param files - Number of files represented.
 * @returns Markdown table row.
 */
function formatRow(name: string, metrics: CoverageMetrics, files: number): string {
  return `| ${name} | ${files} | ${percentage(metrics.statements)} | ${percentage(metrics.branches)} | ${percentage(metrics.functions)} | ${percentage(metrics.lines)} |`;
}

/** Markdown coverage table rows. */
const rows = [
  "| Package | Files | Statements | Branches | Functions | Lines |",
  "| --- | ---: | ---: | ---: | ---: | ---: |",
  formatRow("Overall", overall, sourceFileCount),
  ...[...packages.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, metrics]) => {
      const files = fileReports.filter(([file]) => packageForPath(file, root) === name).length;
      return formatRow(name, metrics, files);
    }),
];
/** Rendered Markdown coverage table. */
const output = rows.join("\n");
process.stdout.write(`${output}\n`);

/** Destination for the machine-readable package summary. */
const packageSummaryPath = resolve(dirname(reportPath), "package-summary.json");
/** Machine-readable coverage summary stored next to the source report. */
const packageSummary: {
  overall: ReportedMetrics;
  packages: Record<string, ReportedMetrics>;
} = {
  overall: reportMetrics(overall),
  packages: Object.fromEntries(
    [...packages.entries()].map(([name, metrics]) => [name, reportMetrics(metrics)]),
  ),
};
writeFileSync(packageSummaryPath, `${JSON.stringify(packageSummary, null, 2)}\n`);

/** Environment and source-scope metadata for the generated coverage report. */
const metadata = {
  schemaVersion: 1,
  commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  dirty: execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim().length > 0,
  generatedAt: new Date().toISOString(),
  node: process.version,
  platform: `${platform()} ${release()}`,
  architecture: arch(),
  vitePlus: vitePlusVersion,
  vitest: vitestVersion,
  testInventory: "Docs site and script tests, root script tests, and workspace tests under tests/.",
  sourceScope: [
    "packages/*/{src,bin}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "{emitters,generators,plugins}/*/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "servers/*/{src,scripts}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "syntaxes/*/*/{src,scripts}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "docs/{.vitepress,scripts}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs,vue}",
    "{scripts,benchmarks}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "{packages,emitters,generators,plugins,servers}/*/vite.config.ts",
    "syntaxes/*/*/vite.config.ts",
    "docs/vite.config.ts",
    "*.{ts,mts,cts,js,mjs,cjs}",
  ],
  excluded: [
    "**/*.d.ts",
    "**/*.{test,bench}.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
    "**/tests/**",
    "**/node_modules/**",
    "**/dist/**",
    "docs/.vitepress/cache/**",
    "**/generated/**",
    "**/fixtures/**",
    "**/examples/**",
    "**/vendor/**",
    "**/.worktrees/**",
    "**/.claude/worktrees/**",
  ],
};
/** Destination for report-generation metadata. */
const metadataPath = resolve(dirname(reportPath), "metadata.json");
writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);

/* oxlint-disable node/no-process-env -- GitHub Actions provides the optional job-summary path. */
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Coverage\n\n${output}\n`);
}
/* oxlint-enable node/no-process-env */
