import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

vi.mock(import("node:child_process"), async (original) => ({
  ...(await original()),
  execFileSync: vi.fn(),
  spawnSync: vi.fn(),
}));

vi.mock(import("node:fs"), async (original) => ({
  ...(await original()),
  mkdirSync: vi.fn(),
  mkdtempSync: vi.fn(),
  readFileSync: vi.fn(),
  readdirSync: vi.fn(),
  writeFileSync: vi.fn(),
}));

const { argv } = process;

afterEach(() => {
  process.argv = argv;
  vi.restoreAllMocks();
  vi.resetModules();
});

function prepare() {
  vi.mocked(execFileSync).mockReset();
  vi.mocked(execFileSync).mockImplementation((command, args) =>
    command === "git" && args[0] === "rev-parse" ? "commit-id\n" : "",
  );
  vi.mocked(spawnSync).mockReset().mockReturnValue({ status: 0 });
  vi.mocked(readdirSync).mockReset().mockReturnValue(["extra.txt", "a.mjs", "a.mjs.map"]);
  vi.mocked(readFileSync)
    .mockReset()
    .mockImplementation((path) => Buffer.from(path.toString()));
  vi.mocked(mkdtempSync).mockReset().mockReturnValue("/tmp/cssdoc-runtime-test");
  vi.mocked(mkdirSync).mockReset();
  vi.mocked(writeFileSync).mockReset();
  vi.spyOn(console, "log").mockReturnValue(undefined);
  process.argv = [process.execPath, "scripts/fallow-runtime.mts"];
}

test("captures artifact identity and invokes workload and health with the coverage path", async () => {
  prepare();
  await import("./fallow-runtime.mts");

  expect(execFileSync).toHaveBeenCalledWith(
    process.execPath,
    ["scripts/build.mts", "--sourcemap"],
    expect.objectContaining({ stdio: "inherit" }),
  );

  const [workload, health] = vi.mocked(spawnSync).mock.calls;

  expect(workload[1]).toEqual([
    "--enable-source-maps",
    expect.stringContaining("fallow-runtime.mts"),
    "--workload",
    "/tmp/cssdoc-runtime-test",
  ]);
  expect(workload[2].env.NODE_V8_COVERAGE).toBe("/tmp/cssdoc-runtime-test/v8");
  expect(health[1]).toContain(join("/tmp/cssdoc-runtime-test", "health.json"));

  const [path, content] = vi.mocked(writeFileSync).mock.calls[0];

  expect(path).toBe("/tmp/cssdoc-runtime-test/identity.json");

  const identity = JSON.parse(content);

  expect(identity).toMatchObject({ commit: "commit-id", dirty: false });
  expect(identity.identity).toHaveLength(12);
  expect(identity.identity[0].path).toBe("packages/core/dist/a.mjs");
  expect(identity.identity.every((artifact) => artifact.sha256.length === 64)).toBe(true);
});

test("fails capture if a subprocess fails or cannot be started", async () => {
  prepare();
  vi.mocked(spawnSync).mockReturnValueOnce({ status: 3, signal: null });

  await expect(import("./fallow-runtime.mts")).rejects.toThrow("exited 3");

  vi.resetModules();
  prepare();
  vi.mocked(spawnSync).mockReturnValueOnce({ error: new Error("cannot spawn") });

  await expect(import("./fallow-runtime.mts")).rejects.toThrow("cannot spawn");
});

test("rejects changed build artifacts and unexpected command arguments", async () => {
  prepare();
  vi.mocked(readdirSync).mockReturnValueOnce(["a.mjs"]).mockReturnValue(["changed.mjs"]);

  await expect(import("./fallow-runtime.mts")).rejects.toThrow("Built artifacts changed");
  expect(writeFileSync).not.toHaveBeenCalled();

  vi.resetModules();
  prepare();
  process.argv.push("--invalid");

  await expect(import("./fallow-runtime.mts")).rejects.toThrow(
    "Run node scripts/fallow-runtime.mts without arguments.",
  );
});
