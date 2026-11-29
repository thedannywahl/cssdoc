import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { arch, platform, release } from "node:os";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";

const root = resolve(".");
const reportPath = resolve(process.argv[2] ?? ".coverage-reports/coverage-summary.json");
const summary = JSON.parse(readFileSync(reportPath, "utf8"));
const vitePlus = JSON.parse(readFileSync(resolve("node_modules/vite-plus/package.json"), "utf8"));
const vitest = JSON.parse(
  readFileSync(resolve("node_modules/@vitest/coverage-v8/package.json"), "utf8"),
);
const metricNames = ["statements", "branches", "functions", "lines"];
const packages = new Map();
let sourceFileCount = 0;

function packageForPath(file) {
  const absolutePath = resolve(root, file);
  const relativePath = relative(root, absolutePath).split(sep).join("/");
  if (isAbsolute(relativePath) || relativePath === ".." || relativePath.startsWith("../")) {
    throw new Error(`Coverage path is outside the workspace: ${file}`);
  }
  if (relativePath.startsWith("docs/.vitepress/")) return "docs/.vitepress";
  const sourceIndex = relativePath.indexOf("/src/");
  if (sourceIndex !== -1) return relativePath.slice(0, sourceIndex);
  const [scope, name, nested] = relativePath.split("/");
  if (scope === "syntaxes" && name && nested) return `${scope}/${name}/${nested}`;
  if (["packages", "emitters", "generators", "plugins", "servers"].includes(scope) && name) {
    return `${scope}/${name}`;
  }
  if (["docs", "scripts", "benchmarks"].includes(scope)) return scope;
  if (!name) return "tooling";
  throw new Error(`Coverage source is outside the configured package scope: ${relativePath}`);
}

function newMetrics() {
  return Object.fromEntries(metricNames.map((name) => [name, { covered: 0, total: 0 }]));
}

function addMetrics(target, source) {
  for (const name of metricNames) {
    const metric = source?.[name];
    if (
      !Number.isSafeInteger(metric?.covered) ||
      !Number.isSafeInteger(metric?.total) ||
      metric.total < 0 ||
      metric.covered < 0 ||
      metric.covered > metric.total
    ) {
      throw new Error(`Coverage report is missing valid ${name} counts.`);
    }
    target[name].covered += metric.covered;
    target[name].total += metric.total;
  }
}

if (summary === null || typeof summary !== "object" || Array.isArray(summary)) {
  throw new Error(`Invalid coverage report: ${reportPath}`);
}
const fileReports = Object.entries(summary).filter(([file]) => file !== "total");
if (fileReports.length === 0 || summary.total === undefined) {
  throw new Error(`Coverage report has no source files: ${reportPath}`);
}

for (const [file, report] of fileReports) {
  const packageName = packageForPath(file);
  const aggregate = packages.get(packageName) ?? newMetrics();
  addMetrics(aggregate, report);
  packages.set(packageName, aggregate);
  sourceFileCount++;
}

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

function percentage(metric) {
  return metric.total === 0 ? "n/a" : `${((metric.covered / metric.total) * 100).toFixed(1)}%`;
}

function reportMetrics(metrics) {
  return Object.fromEntries(
    metricNames.map((name) => [
      name,
      {
        ...metrics[name],
        pct:
          metrics[name].total === 0
            ? null
            : Number(((metrics[name].covered / metrics[name].total) * 100).toFixed(2)),
      },
    ]),
  );
}

function formatRow(name, metrics, files) {
  return `| ${name} | ${files} | ${percentage(metrics.statements)} | ${percentage(metrics.branches)} | ${percentage(metrics.functions)} | ${percentage(metrics.lines)} |`;
}

const rows = [
  "| Package | Files | Statements | Branches | Functions | Lines |",
  "| --- | ---: | ---: | ---: | ---: | ---: |",
  formatRow("Overall", overall, sourceFileCount),
  ...[...packages.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, metrics]) => {
      const files = fileReports.filter(([file]) => packageForPath(file) === name).length;
      return formatRow(name, metrics, files);
    }),
];
const output = rows.join("\n");
process.stdout.write(`${output}\n`);

const packageSummaryPath = resolve(dirname(reportPath), "package-summary.json");
const packageSummary = {
  overall: reportMetrics(overall),
  packages: Object.fromEntries(
    [...packages.entries()].map(([name, metrics]) => [name, reportMetrics(metrics)]),
  ),
};
writeFileSync(packageSummaryPath, `${JSON.stringify(packageSummary, null, 2)}\n`);

const metadata = {
  schemaVersion: 1,
  commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  dirty: execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim().length > 0,
  generatedAt: new Date().toISOString(),
  node: process.version,
  platform: `${platform()} ${release()}`,
  architecture: arch(),
  vitePlus: vitePlus.version,
  vitest: vitest.version,
  testInventory: "Docs site and script tests, root script tests, and workspace tests under tests/.",
  sourceScope: [
    "packages/*/{src,bin}/**/*.{ts,tsx,js,jsx,mjs,cjs}",
    "{emitters,generators,plugins}/*/src/**/*.{ts,tsx,js,jsx,mjs,cjs}",
    "servers/*/{src,scripts}/**/*.{ts,tsx,js,jsx,mjs,cjs}",
    "syntaxes/*/*/{src,scripts}/**/*.{ts,tsx,js,jsx,mjs,cjs}",
    "docs/{.vitepress,scripts}/**/*.{ts,tsx,js,jsx,mjs,cjs,vue}",
    "{scripts,benchmarks}/**/*.{ts,tsx,js,jsx,mjs,cjs}",
    "{packages,emitters,generators,plugins,servers}/*/vite.config.ts",
    "syntaxes/*/*/vite.config.ts",
    "docs/vite.config.ts",
    "*.{ts,js,mjs,cjs}",
  ],
  excluded: [
    "**/*.d.ts",
    "**/*.{test,bench}.{ts,tsx,js,jsx,mjs,cjs}",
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
const metadataPath = resolve(dirname(reportPath), "metadata.json");
writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);

/* oxlint-disable node/no-process-env -- GitHub Actions provides the optional job-summary path. */
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Coverage\n\n${output}\n`);
}
/* oxlint-enable node/no-process-env */
