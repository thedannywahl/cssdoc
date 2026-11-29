import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const metrics = ["statements", "branches", "functions", "lines"];
const workspaceFloors = { statements: 90, branches: 85, functions: 90, lines: 90 };
const fileFloor = 85;
const path = resolve(process.argv[2] ?? ".coverage-reports/coverage-summary.json");
const report = JSON.parse(readFileSync(path, "utf8"));

function counts(value, label) {
  if (
    value === null ||
    typeof value !== "object" ||
    !Number.isSafeInteger(value.total) ||
    !Number.isSafeInteger(value.covered) ||
    value.total < 0 ||
    value.covered < 0 ||
    value.covered > value.total
  ) {
    throw new Error(`Invalid coverage counts for ${label}`);
  }
  return value;
}

function belowFloor(metric, floor) {
  return metric.total !== 0 && BigInt(metric.covered) * 100n < BigInt(metric.total) * BigInt(floor);
}

if (report === null || typeof report !== "object" || Array.isArray(report) || !report.total) {
  throw new Error(`Invalid coverage report: ${path}`);
}
const files = Object.entries(report).filter(([name]) => name !== "total");
if (files.length === 0) throw new Error(`Coverage report has no source files: ${path}`);

const totals = Object.fromEntries(metrics.map((name) => [name, { covered: 0n, total: 0n }]));
const failures = [];
for (const [file, data] of files) {
  if (!file || data === null || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(`Invalid coverage entry for ${file}`);
  }
  for (const name of metrics) {
    const metric = counts(data[name], `${file} ${name}`);
    totals[name].covered += BigInt(metric.covered);
    totals[name].total += BigInt(metric.total);
    if (belowFloor(metric, fileFloor)) {
      failures.push(`${file}: ${name} ${metric.covered}/${metric.total} (floor ${fileFloor}%)`);
    }
  }
}

let measured = false;
for (const name of metrics) {
  const metric = counts(report.total[name], `workspace ${name}`);
  if (
    BigInt(metric.covered) !== totals[name].covered ||
    BigInt(metric.total) !== totals[name].total
  ) {
    throw new Error(`Coverage totals do not reconcile for ${name}`);
  }
  if (metric.total > 0) measured = true;
  if (belowFloor(metric, workspaceFloors[name])) {
    failures.push(
      `workspace: ${name} ${metric.covered}/${metric.total} (floor ${workspaceFloors[name]}%)`,
    );
  }
}
if (!measured) throw new Error("Coverage report has no measurable metrics");
if (failures.length > 0) {
  process.stderr.write(`Coverage floors not met:\n${failures.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Coverage floors met for ${files.length} files and the workspace.\n`);
}
