import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { type } from "arktype";
import { expect, test } from "vite-plus/test";

import { parseCssDocs } from "../../packages/core/src/index.ts";

function expectCliFailure(preload: string, dir: string, calls: string) {
  const failure = spawnSync(
    process.execPath,
    ["--import", preload, resolve("scripts/quality/fallow-runtime.mts"), "--workload", dir],
    { encoding: "utf8", env: { ...process.env, CSSDOC_TEST_CLI_FAIL: "1" } },
  );

  expect(failure.status).not.toBe(0);
  expect(failure.stderr).toContain("Built CLI failed with exit 2");

  const failureCalls = type("unknown[]").assert(JSON.parse(readFileSync(calls, "utf8")));

  expect(failureCalls.some((call) => Array.isArray(call) && call[0] === "vp")).toBe(false);
}

test("the runtime workload exercises built-package entry points and the bundled-server smoke test", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-runtime-workload-"));
  try {
    const loader = join(dir, "loader.mjs");
    const preload = join(dir, "preload.mjs");
    const calls = join(dir, "calls.json");
    writeFileSync(
      loader,
      `
const modules = {
  "/packages/core/dist/index.mjs": 'export const parseCssDocs = (css) => { globalThis.calls.push("parseCssDocs"); return [{ css }]; };',
  "/packages/core/dist/lite.mjs": 'export const parseDocComment = () => { globalThis.calls.push("parseDocComment"); return { component: "card" }; };',
  "/emitters/markdown/dist/index.mjs": 'export const renderEntry = () => { globalThis.calls.push("renderEntry"); return "Runtime card."; };',
  "/packages/index/dist/index.mjs": 'export const createIndex = () => { globalThis.calls.push("createIndex"); return {}; };',
  "/packages/providers/dist/index.mjs": 'export const completeClasses = () => { globalThis.calls.push("completeClasses"); return [1]; }; export const hoverForClass = () => { globalThis.calls.push("hoverForClass"); return {}; }; export const definitionForClass = () => { globalThis.calls.push("definitionForClass"); return {}; }; export const lintModel = () => { globalThis.calls.push("lintModel"); };',
  "/packages/cli/dist/cli.mjs": 'export const runCli = async (args) => { globalThis.calls.push(["runCli", ...args]); if (process.env.CSSDOC_TEST_CLI_FAIL) process.exitCode = 2; };',
};
export async function resolve(specifier, context, next) {
  const key = Object.keys(modules).find((path) => specifier.endsWith(path.slice(1)));
  if (key) return { url: "data:text/javascript," + encodeURIComponent(modules[key]), shortCircuit: true };
  return next(specifier, context);
}
`,
    );
    writeFileSync(
      preload,
      `
import { register, syncBuiltinESMExports } from "node:module";
import childProcess from "node:child_process";
import { writeFileSync } from "node:fs";
globalThis.calls = [];
childProcess.spawnSync = (command, args) => {
  globalThis.calls.push([command, ...args]);
  return { status: 0 };
};
syncBuiltinESMExports();
process.on("exit", () => writeFileSync(${JSON.stringify(calls)}, JSON.stringify(globalThis.calls)));
register(${JSON.stringify(loader)}, import.meta.url);
`,
    );
    const result = spawnSync(
      process.execPath,
      ["--import", preload, resolve("scripts/quality/fallow-runtime.mts"), "--workload", dir],
      { encoding: "utf8" },
    );
    if (result.status !== 0) throw new Error(`Workload failed: ${result.stderr}`);
    const recorded: unknown = JSON.parse(readFileSync(calls, "utf8"));

    expect(recorded).toEqual([
      "parseDocComment",
      "parseCssDocs",
      "renderEntry",
      "createIndex",
      "completeClasses",
      "hoverForClass",
      "definitionForClass",
      "lintModel",
      "parseCssDocs",
      "renderEntry",
      ["runCli", "lint", join(dir, "card.css"), "--format", "json"],
      [
        "vp",
        "test",
        "--root",
        "servers/vscode",
        "tests/server-smoke.test.ts",
        "-t",
        "the bundled server.mjs starts and answers LSP diagnostics",
      ],
    ]);

    const css = readFileSync(join(dir, "card.css"), "utf8");

    expect(parseCssDocs(css)[0]?.summary).toBe("Runtime card.");

    expectCliFailure(preload, dir, calls);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
