import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { collectCoverage } from "./collect-coverage.mts";

vi.mock(import("node:child_process"));

const spawn = vi.mocked(spawnSync);

function child(
  status: number | null,
  signal: NodeJS.Signals | null = null,
): SpawnSyncReturns<Buffer<ArrayBuffer>> {
  return {
    pid: 1,
    output: [null, null, null],
    stdout: Buffer.alloc(0),
    stderr: Buffer.alloc(0),
    status,
    signal,
  };
}

function scratch() {
  const output = spawn.mock.calls[0]?.[1]?.find((arg) => arg.startsWith("--outputFile.blob="));
  if (output === undefined) throw new Error("Missing coverage blob output argument.");
  const blobs = dirname(output.slice("--outputFile.blob=".length));
  const directory = dirname(blobs);

  expect(dirname(directory)).toBe(resolve(".test-tmp"));
  expect(basename(directory).startsWith("coverage-blobs-")).toBe(true);

  return { directory, blobs };
}

beforeEach(() => {
  spawn.mockReset();
  spawn.mockReturnValue(child(0));
});

afterEach(() => {
  if (spawn.mock.calls.length > 0) {
    rmSync(scratch().directory, { recursive: true, force: true });
  }
});

const disabledThresholds = [
  "--coverage.thresholds.perFile=false",
  "--coverage.thresholds.statements=0",
  "--coverage.thresholds.branches=0",
  "--coverage.thresholds.functions=0",
  "--coverage.thresholds.lines=0",
];

test("collects separate suite blobs and enforces thresholds only on the merged report", () => {
  const reports = resolve(".coverage-reports");
  spawn.mockImplementation(() => {
    const { directory, blobs } = scratch();

    expect(existsSync(directory)).toBe(true);
    expect(existsSync(blobs)).toBe(true);

    return child(0);
  });

  expect(collectCoverage(reports)).toBe(0);

  const { directory, blobs } = scratch();

  expect(spawn.mock.calls).toEqual([
    [
      "vp",
      [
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
      ],
      { stdio: "inherit" },
    ],
    [
      "vp",
      [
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
      ],
      { stdio: "inherit" },
    ],
    [
      "vp",
      [
        "test",
        "--run",
        "--coverage",
        "--config",
        "vite.coverage.config.ts",
        `--mergeReports=${blobs}`,
        `--coverage.reportsDirectory=${reports}`,
      ],
      { stdio: "inherit" },
    ],
  ]);
  expect(existsSync(directory)).toBe(false);
});

test("collects patch reports as LCOV without applying whole-workspace thresholds", () => {
  const reports = resolve(".test-tmp/patch-report");

  expect(collectCoverage(reports, true)).toBe(0);
  expect(spawn).toHaveBeenCalledTimes(3);
  expect(spawn.mock.calls[2]?.[1]).toEqual([
    "test",
    "--run",
    "--coverage",
    "--config",
    "vite.coverage.config.ts",
    `--mergeReports=${scratch().blobs}`,
    `--coverage.reportsDirectory=${reports}`,
    "--coverage.reporter=lcovonly",
    ...disabledThresholds,
  ]);
  expect(existsSync(scratch().directory)).toBe(false);
});

test.each([
  { stage: "main", successful: 0, status: 7 },
  { stage: "roots", successful: 1, status: 9 },
  { stage: "merge", successful: 2, status: 11 },
])("stops at a failed $stage process and removes its scratch reports", ({ successful, status }) => {
  for (let index = 0; index < successful; index++) spawn.mockReturnValueOnce(child(0));
  spawn.mockReturnValueOnce(child(status));

  expect(collectCoverage(resolve(".coverage-reports"))).toBe(status);
  expect(spawn).toHaveBeenCalledTimes(successful + 1);
  expect(existsSync(scratch().directory)).toBe(false);
});

test("propagates process startup errors and removes scratch reports", () => {
  const error = new Error("Vite+ executable not found.");
  spawn.mockReturnValueOnce({ ...child(null), error });

  expect(() => collectCoverage(resolve(".coverage-reports"))).toThrow(error);
  expect(spawn).toHaveBeenCalledOnce();
  expect(existsSync(scratch().directory)).toBe(false);
});

test("reports an interrupted process and removes scratch reports", () => {
  spawn.mockReturnValueOnce(child(null, "SIGTERM"));

  expect(() => collectCoverage(resolve(".coverage-reports"))).toThrow(
    "Vite+ interrupted: SIGTERM.",
  );
  expect(spawn).toHaveBeenCalledOnce();
  expect(existsSync(scratch().directory)).toBe(false);
});
