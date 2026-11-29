import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

const temporary = [];
const script = resolve("scripts/check-coverage-floors.mjs");
const names = ["statements", "branches", "functions", "lines"];

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function metrics(covered, total) {
  return Object.fromEntries(names.map((name) => [name, { covered, total, pct: 100 }]));
}

function report() {
  const first = metrics(85, 100);
  const second = metrics(95, 100);
  first.branches.covered = 85;
  second.branches.covered = 85;
  return {
    total: { ...metrics(180, 200), branches: { covered: 170, total: 200 } },
    "first.ts": first,
    "second.ts": second,
  };
}

function run(value) {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-coverage-floors-"));
  temporary.push(dir);
  const file = join(dir, "coverage.json");
  if (value !== undefined) {
    writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
  }
  return spawnSync(process.execPath, [script, file], { encoding: "utf8" });
}

test("accepts exact file and workspace boundaries, ignoring rounded percentages", () => {
  const result = run(report());
  expect(result.status).toBe(0);
  expect(result.stdout).toContain("Coverage floors met for 2 files");
});

test.each(names)("rejects below-floor %s in a file using counts", (name) => {
  const input = report();
  input["first.ts"][name].covered = 84;
  input.total[name].covered--;
  const result = run(input);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`first.ts: ${name} 84/100 (floor 85%)`);
});

test.each(["statements", "functions", "lines"])(
  "rejects below-floor workspace %s even when each file passes",
  (name) => {
    const input = report();
    input["second.ts"][name].covered = 94;
    input.total[name].covered = 179;
    const result = run(input);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`workspace: ${name} 179/200 (floor 90%)`);
    expect(result.stderr).not.toContain("first.ts:");
    expect(result.stderr).not.toContain("second.ts:");
  },
);

test("rejects a workspace branch ratio below 85%", () => {
  const input = report();
  input["first.ts"].branches.covered = 84;
  input.total.branches.covered = 169;
  const result = run(input);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("workspace: branches 169/200 (floor 85%)");
});

test("checks ratios without rounding near a threshold", () => {
  const input = report();
  input["first.ts"].statements = { covered: 8499, total: 10_000, pct: 85 };
  input["second.ts"].statements = { covered: 9501, total: 10_000, pct: 95.01 };
  input.total.statements = { covered: 18_000, total: 20_000, pct: 90 };
  const result = run(input);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("first.ts: statements 8499/10000");
  expect(result.stderr).not.toContain("workspace: statements");
});

test("treats zero denominators as inapplicable without accepting an empty report", () => {
  const input = report();
  input["first.ts"].functions = { covered: 0, total: 0 };
  input.total.functions = { covered: 95, total: 100 };
  expect(run(input).status).toBe(0);
  input["second.ts"].functions = { covered: 0, total: 0 };
  input.total.functions = { covered: 0, total: 0 };
  expect(run(input).status).toBe(0);
  expect(run({ total: metrics(0, 0), "empty.ts": metrics(0, 0) }).stderr).toContain(
    "no measurable metrics",
  );
});

test.each([
  [undefined, "ENOENT"],
  ["{", "SyntaxError"],
  [null, "Invalid coverage report"],
  [{}, "Invalid coverage report"],
  [{ total: metrics(0, 0) }, "no source files"],
  [{ ...report(), "first.ts": null }, "Invalid coverage entry"],
  [
    { ...report(), "first.ts": { ...report()["first.ts"], branches: { covered: -1, total: 100 } } },
    "Invalid coverage counts",
  ],
  [
    {
      ...report(),
      "first.ts": { ...report()["first.ts"], branches: { covered: 101, total: 100 } },
    },
    "Invalid coverage counts",
  ],
  [
    { ...report(), "first.ts": { ...report()["first.ts"], branches: { covered: 1.5, total: 2 } } },
    "Invalid coverage counts",
  ],
  [{ ...report(), total: { ...report().total, functions: undefined } }, "Invalid coverage counts"],
  [{ ...report(), total: metrics(90, 100) }, "do not reconcile"],
])("rejects missing and malformed reports", (input, message) => {
  const result = run(input);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain(message);
});
