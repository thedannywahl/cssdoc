import { spawnSync } from "node:child_process";
import type { SpawnSyncOptions } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { type } from "arktype";
import { expect, test, vi } from "vite-plus/test";

import { packNpmCandidates, readNpmCandidates } from "../release/npm-candidates.mts";
import {
  assertInside,
  candidateClosure,
  smokeConsumer,
  verifyCliOutput,
  verifyInstallation,
  verifyStylelintOutput,
} from "./smoke-consumer.mts";

type SimulatedResult = {
  pid: number;
  output: Array<string | null>;
  stdout: string | null;
  stderr: string | null;
  status: number | null;
  signal: null;
  error?: Error;
};
const spawnMock = vi.hoisted(() =>
  vi.fn<
    (executable: string, args: readonly string[], options: SpawnSyncOptions) => SimulatedResult
  >(),
);
vi.mock(import("node:child_process"), async (importOriginal) => {
  const original = { ...(await importOriginal()) };
  Object.defineProperty(original, "spawnSync", { value: spawnMock });
  return original;
});
vi.mock(import("../release/npm-candidates.mts"), () => ({
  packNpmCandidates: vi.fn<typeof packNpmCandidates>(),
  readNpmCandidates: vi.fn<typeof readNpmCandidates>(),
}));
const Installation = type({ dependencies: "Record<string, string>" });
const Workspace = type({ overrides: "Record<string, string>" });
const PackedManifest = type({ "[string]": "unknown", "broken?": "boolean" });
const ConsumerReport = type({
  status: "string",
  artifacts: "unknown[]",
  checks: type({ name: "string", status: "string" }).array(),
  "error?": "string",
});

test("selects only the public runtime dependency closure and handles cycles", () => {
  const candidate = (name: string, dependencies: Record<string, string>, rest: object = {}) => ({
    path: `/fixture/${name}`,
    manifest: { name, version: "1.0.0", dependencies, ...rest },
  });
  const root = candidate(
    "@cssdoc/cssdoc",
    { "@cssdoc/core": "workspace:*" },
    {
      devDependencies: { "@cssdoc/unused": "workspace:*" },
    },
  );
  const core = candidate("@cssdoc/core", { postcss: "^8", "@cssdoc/cssdoc": "workspace:*" });
  const selected = candidateClosure([root, core], ["@cssdoc/cssdoc"]);

  expect(selected).toEqual(["@cssdoc/core", "@cssdoc/cssdoc"]);
  expect(() => candidateClosure([root], ["@cssdoc/cssdoc"])).toThrow("Missing public candidate");
  expect(() =>
    candidateClosure(
      [{ ...root, manifest: { ...root.manifest, private: true } }],
      ["@cssdoc/cssdoc"],
    ),
  ).toThrow("Missing public candidate");
});

test("resolution cannot escape the installation through symlinks or sibling prefixes", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-resolution-"));
  try {
    const consumer = join(dir, "consumer");
    const sibling = join(dir, "consumer-other");
    mkdirSync(consumer);
    mkdirSync(sibling);
    const local = join(consumer, "index.mjs");
    const external = join(sibling, "index.mjs");
    writeFileSync(local, "");
    writeFileSync(external, "");
    symlinkSync(external, join(consumer, "linked.mjs"));

    expect(() => assertInside(consumer, local)).not.toThrow();
    expect(() => assertInside(consumer, dirname(consumer))).toThrow("escaped");
    expect(() => assertInside(consumer, external)).toThrow("escaped");
    expect(() => assertInside(consumer, join(consumer, "linked.mjs"))).toThrow("escaped");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("transitive imports cannot use a different installation with the same published version", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-candidate-resolution-"));
  const candidate = (path: string, name: string, dependencies: Record<string, string> = {}) => {
    mkdirSync(path, { recursive: true });
    writeFileSync(
      join(path, "package.json"),
      JSON.stringify({ name, version: "1.0.0", dependencies }),
    );
  };
  try {
    const artifacts = ["@cssdoc/core", "@cssdoc/cssdoc"].map((name) => ({
      name,
      version: "1.0.0",
      filename: "unused.tgz",
      sha256: "unused",
    }));
    const clean = join(dir, "clean");
    const shadowed = join(dir, "shadowed");
    for (const consumer of [clean, shadowed]) {
      const entry = join(consumer, "node_modules/@cssdoc/cssdoc");
      candidate(entry, "@cssdoc/cssdoc", { "@cssdoc/core": "1.0.0" });
      candidate(join(consumer, "node_modules/@cssdoc/core"), "@cssdoc/core");
    }
    candidate(
      join(shadowed, "node_modules/@cssdoc/cssdoc/node_modules/@cssdoc/core"),
      "@cssdoc/core",
    );

    expect(() => verifyInstallation(clean, artifacts)).not.toThrow();
    expect(() => verifyInstallation(shadowed, artifacts)).toThrow("isn't the installed candidate");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI output must contain an error diagnostic rather than an unrelated failure", () => {
  const source = "\n".repeat(7) + ".button--quiet {}";
  const violation = { rule: "undocumented-surface", severity: "error", line: 8 };
  const output = (violations: Array<typeof violation>) =>
    JSON.stringify([{ file: "button.css", violations }]);
  const verify = (items: Array<typeof violation>, dirty = true) =>
    verifyCliOutput(output(items), dirty, source);

  expect(() => verify([], false)).not.toThrow();
  expect(() => verify([violation])).not.toThrow();
  expect(() => verify([])).toThrow("Missing undocumented-surface error");
  expect(() => verify([{ ...violation, line: 0 }])).toThrow("must be");
  expect(() => verify([{ ...violation, rule: "other" }])).toThrow(
    "Missing undocumented-surface error",
  );
  expect(() => verify([{ ...violation, line: 9 }])).toThrow("line exceeds source");
});

test("Stylelint output must preserve the cssdoc diagnostic and its host location", () => {
  const source = "\n".repeat(7) + ".button--quiet {}";
  const warning = {
    rule: "cssdoc/valid-doc-comments",
    text: "[undocumented-surface] missing description",
    severity: "error",
    line: 8,
    column: 1,
    endLine: 8,
    endColumn: 15,
  };
  const output = (warnings: Array<typeof warning>) => JSON.stringify([{ warnings }]);
  const verify = (items: Array<typeof warning>, dirty = true) =>
    verifyStylelintOutput(output(items), dirty, source);

  expect(() => verify([], false)).not.toThrow();
  expect(() => verify([warning])).not.toThrow();
  expect(() => verify([])).toThrow("Missing undocumented-surface error");
  expect(() => verify([{ ...warning, endLine: 2 }])).toThrow("range is outside source or empty");
  expect(() => verify([{ ...warning, rule: "other" }])).toThrow(
    "Missing undocumented-surface error",
  );
  expect(() => verify([{ ...warning, column: 15, endColumn: 14 }])).toThrow(
    "range is outside source or empty",
  );
  expect(() => verify([{ ...warning, endColumn: 200 }])).toThrow(
    "range is outside source or empty",
  );
});

function subprocessResult(stdout = "", stderr = "", status = 0) {
  return { pid: 0, output: [null, stdout, stderr], stdout, stderr, status, signal: null };
}

function simulatedInstall(consumer: string) {
  const { dependencies } = Installation.assert(
    JSON.parse(readFileSync(join(consumer, "package.json"), "utf8")),
  );
  const { overrides } = Workspace.assert(
    JSON.parse(readFileSync(join(consumer, "pnpm-workspace.yaml"), "utf8")),
  );
  for (const [name, version] of Object.entries(dependencies)) {
    const path = join(consumer, "node_modules", name);
    const manifest = name.startsWith("@cssdoc/")
      ? PackedManifest.assert(JSON.parse(readFileSync(overrides[name].slice(5), "utf8")))
      : { name, version, bin: { tsc: "bin/tsc", stylelint: "bin/stylelint.mjs" } };
    mkdirSync(join(path, "dist"), { recursive: true });
    mkdirSync(join(path, "bin"), { recursive: true });
    writeFileSync(join(path, "package.json"), JSON.stringify(manifest));
    writeFileSync(join(path, "bin/tsc"), "");
    writeFileSync(join(path, "bin/stylelint.mjs"), "");
    if (manifest.broken) rmSync(join(path, "dist/index.mjs"));
    else writeFileSync(join(path, "dist/index.mjs"), "");
  }
}

function simulatedLint(args: readonly string[], consumer: string) {
  const source = readFileSync(join(consumer, "button.css"), "utf8");
  const dirty = !source.includes("@modifier");
  const line = source.split("\n").findIndex((text) => text.startsWith(".button--quiet")) + 1;
  const cli = args.includes("--format");
  const row = cli
    ? {
        file: "button.css",
        violations: dirty ? [{ rule: "undocumented-surface", severity: "error", line }] : [],
      }
    : {
        warnings: dirty
          ? [
              {
                rule: "cssdoc/valid-doc-comments",
                severity: "error",
                text: "[undocumented-surface] missing description",
                line,
                column: 1,
                endLine: line,
                endColumn: 15,
              },
            ]
          : [],
      };
  const output = JSON.stringify([row]);
  return subprocessResult(cli ? output : "", cli ? "" : output, dirty ? (cli ? 1 : 2) : 0);
}

type SimulatedState = {
  out: string;
  consumer: string;
  broken: boolean;
  dependencies: Record<string, string>;
  exports: string[];
};
type SimulatedPackage = { name: string; path: string; manifest: { name: string; version: string } };

function simulatedVp(
  args: readonly string[],
  cwd: string,
  packages: SimulatedPackage[],
  state: SimulatedState,
) {
  if (args[0] === "pm" && args[1] === "list") {
    return subprocessResult(JSON.stringify(packages));
  }
  if (args[0] === "run") return subprocessResult();
  if (args[0] === "pm" && args[1] === "pack") {
    state.out = dirname(args[3]);
    writeFileSync(args[3], readFileSync(join(cwd, "package.json")));
  } else if (args[0] === "install") {
    state.consumer = cwd;
    state.dependencies = Installation.assert(
      JSON.parse(readFileSync(join(cwd, "package.json"), "utf8")),
    ).dependencies;
    const { overrides } = Workspace.assert(
      JSON.parse(readFileSync(join(cwd, "pnpm-workspace.yaml"), "utf8")),
    );
    state.out = dirname(Object.values(overrides)[0].slice(5));
    simulatedInstall(cwd);
  } else throw new Error(`Unexpected simulated vp command: ${args.join(" ")}`);
  return subprocessResult();
}

function simulatedTar(args: readonly string[], state: SimulatedState) {
  if (args[0] === "-xOf") return subprocessResult(readFileSync(args[1], "utf8"));
  if (args[0] === "-xzf") {
    const path = join(args[3], "package");
    mkdirSync(join(path, "dist"), { recursive: true });
    writeFileSync(join(path, "package.json"), readFileSync(args[1]));
    writeFileSync(join(path, "dist/index.mjs"), "");
  } else if (args[0] === "--format=ustar") {
    const path = join(args[5], "package");
    state.broken = !existsSync(join(path, "dist/index.mjs"));
    const manifest = PackedManifest.assert(
      JSON.parse(readFileSync(join(path, "package.json"), "utf8")),
    );
    writeFileSync(args[3], JSON.stringify({ ...manifest, broken: state.broken }));
  } else throw new Error(`Unexpected simulated tar command: ${args.join(" ")}`);
  return subprocessResult();
}

function simulatedDeclarations(failure: boolean | Error) {
  if (failure instanceof Error) {
    return {
      ...subprocessResult(),
      stdout: null,
      stderr: null,
      status: null,
      error: failure,
    };
  }
  return failure ? subprocessResult("", "deliberate declaration failure", 1) : subprocessResult();
}

function simulatedMigration(args: readonly string[], cwd: string) {
  if (!args.includes("--resume")) {
    writeFileSync(join(cwd, "cssdoc.json"), '{"configVersion":1,"rules":{}}');
  }
  return subprocessResult(
    JSON.stringify({
      status: "completed",
      config: { status: "completed" },
      source: { status: "completed" },
    }),
  );
}

function simulatedNode(
  args: readonly string[],
  cwd: string,
  state: SimulatedState,
  failDeclarations: boolean | Error,
) {
  if (args[0] === "exports.mjs") {
    state.exports = args.slice(1);
    return subprocessResult();
  }
  if (args[0] === "language-server.mjs") return subprocessResult();
  if (args[0] === "inspect.mjs") {
    return state.broken
      ? subprocessResult("", "ERR_MODULE_NOT_FOUND dist/index.mjs", 1)
      : subprocessResult(JSON.stringify({ runtime: "passed", lite: "passed", parsers: "passed" }));
  }
  if (args[0].endsWith("/bin/tsc")) {
    return simulatedDeclarations(failDeclarations);
  }
  if (args[1] === "migrate") return simulatedMigration(args, cwd);
  if (args.includes("--format") || args.includes("--formatter")) return simulatedLint(args, cwd);
  throw new Error(`Unexpected simulated Node command: ${args.join(" ")}`);
}

function simulatedPackages(workspace: string) {
  return ["core", "cssdoc", "cli", "stylelint-plugin", "html", "language-server", "typedoc"].map(
    (name) => {
      const manifest = {
        name: `@cssdoc/${name}`,
        version: "1.0.0",
        dependencies: name === "core" ? { postcss: "8.0.0" } : { "@cssdoc/core": "1.0.0" },
        ...(name === "core" ? { peerDependencies: { "hidden-tool": "*" } } : {}),
        ...(name === "typedoc" ? { peerDependencies: { typedoc: "^0.28.20" } } : {}),
        ...(name === "cli" ? { bin: { cssdoc: "dist/index.mjs" } } : {}),
        ...(name === "language-server"
          ? { bin: { "cssdoc-language-server": "dist/index.mjs" } }
          : {}),
      };
      const path = join(workspace, name);
      mkdirSync(path);
      writeFileSync(join(path, "package.json"), JSON.stringify(manifest));
      return { name: manifest.name, path, manifest };
    },
  );
}

function simulatedCommands(failDeclarations: boolean | Error = false) {
  const workspace = mkdtempSync(join(tmpdir(), "cssdoc-smoke-commands-"));
  const packages = simulatedPackages(workspace);
  const hidden = join(workspace, "node_modules/hidden-tool");
  mkdirSync(join(hidden, "dist"), { recursive: true });
  writeFileSync(
    join(hidden, "package.json"),
    JSON.stringify({ name: "hidden-tool", version: "2.3.4", exports: "./dist/index.js" }),
  );
  writeFileSync(join(hidden, "dist/package.json"), JSON.stringify({ name: "other", version: "0" }));
  writeFileSync(join(hidden, "dist/index.js"), "");
  const state: SimulatedState = {
    out: "",
    consumer: "",
    broken: false,
    dependencies: {},
    exports: [],
  };
  const artifactDirectory = join(workspace, "artifacts");
  mkdirSync(artifactDirectory);
  const artifacts = packages.map(({ manifest }) => {
    const filename = `${manifest.name.slice(1).replaceAll("/", "-")}-${manifest.version}.tgz`;
    const bytes = JSON.stringify(manifest);
    writeFileSync(join(artifactDirectory, filename), bytes);
    return {
      name: manifest.name,
      version: manifest.version,
      filename,
      size: Buffer.byteLength(bytes),
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  });
  vi.mocked(readNpmCandidates).mockReturnValue({
    manifest: {
      schemaVersion: 1,
      sourceSha: "fixture",
      dirty: false,
      node: process.version,
      platform: process.platform,
      architecture: process.arch,
      directory: artifactDirectory,
      artifacts,
    },
    directory: artifactDirectory,
  });
  const logs = vi.spyOn(console, "log").mockReturnValue(undefined);
  spawnMock.mockImplementation((executable, args, options) => {
    const { cwd } = options;
    if (typeof cwd !== "string") throw new TypeError("Missing command cwd");
    if (executable === "vp") return simulatedVp(args, cwd, packages, state);
    if (executable === "tar") return simulatedTar(args, state);
    if (executable === process.execPath) return simulatedNode(args, cwd, state, failDeclarations);
    throw new Error(`Unexpected simulated executable: ${executable}`);
  });
  return {
    state,
    cleanup: () => {
      logs.mockRestore();
      spawnMock.mockReset();
      vi.mocked(packNpmCandidates).mockClear();
      vi.mocked(readNpmCandidates).mockReset();
      rmSync(workspace, { recursive: true, force: true });
      if (state.out) rmSync(state.out, { recursive: true, force: true });
    },
  };
}

test("consumer orchestration persists evidence, runs both controls, and removes its installation", () => {
  const { state, cleanup } = simulatedCommands();
  try {
    smokeConsumer();
    const report = ConsumerReport.assert(
      JSON.parse(readFileSync(join(state.out, "report.json"), "utf8")),
    );

    expect(report.status).toBe("passed");
    expect(report.artifacts).toHaveLength(7);
    expect(state.dependencies["hidden-tool"]).toBe("2.3.4");
    expect(state.dependencies.typedoc).toBe("npm:typedoc-ts7@^0.28.20");
    expect(state.exports).toContain("@cssdoc/html");
    expect(report.checks.map(({ name }) => name)).toEqual([
      "build",
      "pack",
      "verify-candidates",
      "install",
      "isolated-resolution",
      "public-exports",
      "runtime-and-lite",
      "declarations",
      "language-server",
      "cli-migration",
      "cli-clean",
      "stylelint-clean",
      "cli-dirty",
      "stylelint-dirty",
      "missing-file-control",
    ]);
    expect(report.checks.every(({ status }) => status === "passed")).toBe(true);
    expect(state.broken).toBe(true);
    expect(existsSync(dirname(state.consumer))).toBe(false);
  } finally {
    cleanup();
  }
});

test("prepacked consumer validation reuses exact candidates without building or packing", () => {
  const { state, cleanup } = simulatedCommands();
  try {
    smokeConsumer(true);

    expect(packNpmCandidates).not.toHaveBeenCalled();
    expect(spawnSync).not.toHaveBeenCalledWith(
      "vp",
      expect.arrayContaining(["build"]),
      expect.anything(),
    );

    const report = ConsumerReport.assert(
      JSON.parse(readFileSync(join(state.out, "report.json"), "utf8")),
    );

    expect(report.status).toBe("passed");
    expect(report.checks[0]).toEqual({ name: "verify-candidates", status: "passed" });
  } finally {
    cleanup();
  }
});

test.each([
  { failure: true, message: "deliberate declaration failure" },
  { failure: new Error("could not spawn TypeScript"), message: "could not spawn TypeScript" },
])("consumer failures preserve reports and clean up: $message", ({ failure, message }) => {
  const { state, cleanup } = simulatedCommands(failure);
  try {
    expect(smokeConsumer).toThrow(message);

    const report = ConsumerReport.assert(
      JSON.parse(readFileSync(join(state.out, "report.json"), "utf8")),
    );

    expect(report.status).toBe("failed");
    expect(report.checks.at(-1)).toEqual({ name: "declarations", status: "failed" });
    expect(report.error).toContain("declarations.log");
    expect(existsSync(dirname(state.consumer))).toBe(false);
  } finally {
    cleanup();
  }
});
