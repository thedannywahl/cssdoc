import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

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
};
const reportPath = resolve(process.argv[2] ?? ".coverage-reports/package-summary.json");
const report = JSON.parse(readFileSync(reportPath, "utf8"));
const enforce = process.argv.includes("--enforce");
const failures = [];
const rows = [
  "| Package | Lines | Floor | Branches | Floor | Status |",
  "| --- | ---: | ---: | ---: | ---: | --- |",
];

for (const [name, floor] of Object.entries(floors)) {
  const metrics = report.packages[name];
  if (!metrics) {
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

const heading = enforce ? "## Coverage ratchet (enforced)" : "## Coverage ratchet (advisory)";
const detail =
  failures.length === 0
    ? "All configured package floors are met."
    : `${failures.length} package floor${failures.length === 1 ? "" : "s"} not met: ${failures.join("; ")}.`;
const output = `${heading}\n\n${detail}\n\n${rows.join("\n")}`;
process.stdout.write(`${output}\n`);

/* oxlint-disable node/no-process-env -- Append the advisory table to the GitHub job summary. */
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${output}\n`);
}
/* oxlint-enable node/no-process-env */

if (enforce && failures.length > 0) process.exitCode = 1;
