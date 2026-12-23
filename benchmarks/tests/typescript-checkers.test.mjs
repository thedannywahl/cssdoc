import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

const state = vi.hoisted(() => ({ calls: 0, mode: "success" }));

function compilerResult() {
  if (state.mode === "compiler-unavailable") {
    return { error: new Error("compiler could not start") };
  }
  return state.mode === "compiler-failure"
    ? { status: 1, stdout: "", stderr: "compiler unavailable" }
    : { status: 0, stdout: "Version 7.1.2\n", stderr: "" };
}

function timingResult(args) {
  state.calls++;
  if (state.mode === "time-unavailable") return { error: new Error("time unavailable") };
  const timePath = args[args.indexOf("-o") + 1];
  writeFileSync(
    timePath,
    state.mode === "invalid-metrics" ? "invalid\n" : `${state.calls}\t2\t3\t1000\n`,
  );
  return {
    status: state.mode === "check-failure" ? 1 : 0,
    stdout: state.mode === "different-diagnostics" && state.calls === 2 ? "different" : "",
    stderr: state.mode === "check-failure" ? "type errors" : "",
  };
}

vi.mock(import("node:child_process"), () => ({
  spawnSync: (_, args) => (args.includes("--version") ? compilerResult() : timingResult(args)),
}));

const previousArgv = [...process.argv];
const directory = mkdtempSync(join(tmpdir(), "cssdoc-checkers-"));

afterEach(() => {
  process.argv.splice(0, process.argv.length, ...previousArgv);
  state.calls = 0;
  state.mode = "success";
  vi.resetModules();
  rmSync(directory, { recursive: true, force: true });
});

test("records interleaved samples and median wall time per checker count", async () => {
  process.argv.splice(0, process.argv.length, "node", "checkers.mjs", directory);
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
  state.mode = "different-diagnostics";
  process.argv.splice(0, process.argv.length, "node", "checkers.mjs", directory);

  await expect(import("../typescript/checkers.mjs")).rejects.toThrow("Diagnostics differ for 1.");
  expect(state.calls).toBe(2);
});

test.each([
  ["compiler-unavailable", "compiler could not start"],
  ["compiler-failure", "compiler unavailable"],
  ["time-unavailable", "time unavailable"],
  ["check-failure", "Type-check failed for default: type errors"],
  ["invalid-metrics", "Invalid timing output"],
])("reports %s without writing a successful report", async (mode, message) => {
  state.mode = mode;
  process.argv.splice(0, process.argv.length, "node", "checkers.mjs", directory);

  await expect(import("../typescript/checkers.mjs")).rejects.toThrow(message);
  expect(existsSync(join(directory, "report.json"))).toBe(false);
});

test("requires an output directory", async () => {
  process.argv.splice(0, process.argv.length, "node", "checkers.mjs");

  await expect(import("../typescript/checkers.mjs")).rejects.toThrow(
    "Provide an empty output directory.",
  );
});

test("refuses to overwrite a nonempty output directory", async () => {
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "existing.txt"), "keep");
  process.argv.splice(0, process.argv.length, "node", "checkers.mjs", directory);

  await expect(import("../typescript/checkers.mjs")).rejects.toThrow(
    "Output directory must be empty.",
  );
  expect(readFileSync(join(directory, "existing.txt"), "utf8")).toBe("keep");
});
