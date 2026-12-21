import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

const state = vi.hoisted(() => ({ calls: 0, differentDiagnostics: false }));

vi.mock(import("node:child_process"), () => ({
  spawnSync: (_, args) => {
    if (args.includes("--version")) return { status: 0, stdout: "Version 7.1.2\n", stderr: "" };
    state.calls++;
    const timePath = args[args.indexOf("-o") + 1];
    writeFileSync(timePath, `${state.calls}\t2\t3\t1000\n`);
    return {
      status: 0,
      stdout: state.differentDiagnostics && state.calls === 2 ? "different" : "",
      stderr: "",
    };
  },
}));

const previousArgv = process.argv;
const directory = mkdtempSync(join(tmpdir(), "cssdoc-checkers-"));

afterEach(() => {
  process.argv = previousArgv;
  state.calls = 0;
  state.differentDiagnostics = false;
  vi.resetModules();
  rmSync(directory, { recursive: true, force: true });
});

test("records interleaved samples and median wall time per checker count", async () => {
  process.argv = ["node", "checkers.mjs", directory];
  await import("../typescript/checkers.mjs");

  const report = JSON.parse(readFileSync(join(directory, "report.json"), "utf8"));

  expect(report.samples).toHaveLength(12);
  expect(report.samples.map((sample) => sample.setting)).toEqual([
    "default",
    "1",
    "2",
    "4",
    "1",
    "2",
    "4",
    "default",
    "2",
    "4",
    "default",
    "1",
  ]);
  expect(report.medians.default.wallSeconds).toBe(8);
  expect(report.medians.default.peakRssKiB).toBe(1000);
});

test("rejects diagnostics that differ across checker counts", async () => {
  state.differentDiagnostics = true;
  process.argv = ["node", "checkers.mjs", directory];

  await expect(import("../typescript/checkers.mjs")).rejects.toThrow("Diagnostics differ for 1.");
  expect(state.calls).toBe(2);
});
