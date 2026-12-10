import type { SpawnSyncOptions, SpawnSyncReturns } from "node:child_process";
import type { PathLike } from "node:fs";
import { join } from "node:path";

import { type } from "arktype";
import { afterEach, expect, test, vi } from "vite-plus/test";

const mocks = vi.hoisted(() => ({
  execFileSync: vi.fn<(command: string, args: readonly string[]) => string>(),
  spawnSync:
    vi.fn<
      (
        command: string,
        args: readonly string[],
        options: SpawnSyncOptions,
      ) => SpawnSyncReturns<string>
    >(),
  mkdirSync: vi.fn<() => void>(),
  mkdtempSync: vi.fn<() => string>(),
  readFileSync: vi.fn<(path: PathLike) => Buffer>(),
  readdirSync: vi.fn<() => string[]>(),
  writeFileSync: vi.fn<(path: PathLike, content: string) => void>(),
}));

vi.mock(import("node:child_process"), async (importOriginal) => {
  const original = { ...(await importOriginal()) };
  Object.defineProperties(original, {
    execFileSync: { value: mocks.execFileSync },
    spawnSync: { value: mocks.spawnSync },
  });
  return original;
});

vi.mock(import("node:fs"), async (importOriginal) => {
  const original = { ...(await importOriginal()) };
  Object.defineProperties(original, {
    mkdirSync: { value: mocks.mkdirSync },
    mkdtempSync: { value: mocks.mkdtempSync },
    readFileSync: { value: mocks.readFileSync },
    readdirSync: { value: mocks.readdirSync },
    writeFileSync: { value: mocks.writeFileSync },
  });
  return original;
});

const { argv } = process;

afterEach(() => {
  process.argv = argv;
  vi.restoreAllMocks();
  vi.resetModules();
});

function prepare() {
  mocks.execFileSync.mockReset();
  mocks.execFileSync.mockImplementation((command, args) =>
    command === "git" && args[0] === "rev-parse" ? "commit-id\n" : "",
  );
  mocks.spawnSync
    .mockReset()
    .mockReturnValue({ pid: 0, output: [], stdout: "", stderr: "", status: 0, signal: null });
  mocks.readdirSync.mockReset().mockReturnValue(["extra.txt", "a.mjs", "a.mjs.map"]);
  mocks.readFileSync.mockReset().mockImplementation((path) => Buffer.from(path.toString()));
  mocks.mkdtempSync.mockReset().mockReturnValue("/tmp/cssdoc-runtime-test");
  mocks.mkdirSync.mockReset();
  mocks.writeFileSync.mockReset();
  vi.spyOn(console, "log").mockReturnValue(undefined);
  process.argv = [process.execPath, "scripts/quality/fallow-runtime.mts"];
}

test("captures artifact identity and invokes workload and health with the coverage path", async () => {
  prepare();
  await import("./fallow-runtime.mts");

  expect(mocks.execFileSync).toHaveBeenCalledWith(
    process.execPath,
    ["scripts/build.mts", "--sourcemap"],
    expect.objectContaining({ stdio: "inherit" }),
  );

  const [workload, health] = mocks.spawnSync.mock.calls;

  expect(workload[1]).toEqual([
    "--enable-source-maps",
    expect.stringContaining("fallow-runtime.mts"),
    "--workload",
    "/tmp/cssdoc-runtime-test",
  ]);
  expect(workload[2].env?.NODE_V8_COVERAGE).toBe("/tmp/cssdoc-runtime-test/v8");
  expect(health[1]).toContain(join("/tmp/cssdoc-runtime-test", "health.json"));

  const [path, content] = mocks.writeFileSync.mock.calls[0];

  expect(path).toBe("/tmp/cssdoc-runtime-test/identity.json");

  const identity = type({ identity: type({ path: "string", sha256: "string" }).array() }).assert(
    JSON.parse(content),
  );

  expect(identity).toMatchObject({ commit: "commit-id", dirty: false });
  expect(identity.identity).toHaveLength(12);
  expect(identity.identity[0].path).toBe("packages/core/dist/a.mjs");
  expect(identity.identity.every((artifact) => artifact.sha256.length === 64)).toBe(true);
});

test("fails capture if a subprocess fails or cannot be started", async () => {
  prepare();
  mocks.spawnSync.mockReturnValueOnce({
    pid: 0,
    output: [],
    stdout: "",
    stderr: "",
    status: 3,
    signal: null,
  });

  await expect(import("./fallow-runtime.mts")).rejects.toThrow("exited 3");

  vi.resetModules();
  prepare();
  mocks.spawnSync.mockReturnValueOnce({
    pid: 0,
    output: [],
    stdout: "",
    stderr: "",
    status: null,
    signal: null,
    error: new Error("cannot spawn"),
  });

  await expect(import("./fallow-runtime.mts")).rejects.toThrow("cannot spawn");
});

test("rejects changed build artifacts and unexpected command arguments", async () => {
  prepare();
  mocks.readdirSync.mockReturnValueOnce(["a.mjs"]).mockReturnValue(["changed.mjs"]);

  await expect(import("./fallow-runtime.mts")).rejects.toThrow("Built artifacts changed");
  expect(mocks.writeFileSync).not.toHaveBeenCalled();

  vi.resetModules();
  prepare();
  process.argv.push("--invalid");

  await expect(import("./fallow-runtime.mts")).rejects.toThrow(
    "Run node scripts/quality/fallow-runtime.mts without arguments.",
  );
});
