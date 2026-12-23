import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import packageMetadata from "../../package.json" with { type: "json" };
import { packNpmCandidates, readNpmCandidates } from "../release/npm-candidates.mts";
import {
  CandidateManifest as Manifest,
  runtimeDependencyRanges as runtimeDependencies,
  validatePackedManifest,
} from "../release/packed-manifest.mts";

/** One discovered workspace and its source directory. */
const Workspace = type({ name: "string", path: "string" });
/** Installed CLI machine output, preserving its file-and-violations array contract. */
const CliOutput = type({
  file: "string",
  violations: type({ rule: "string", severity: "string", line: "number.integer >= 1" }).array(),
}).array();
/** Installed Stylelint machine output, including source-range endpoints. */
const StylelintOutput = type({
  warnings: type({
    rule: "string",
    text: "string",
    severity: "string",
    line: "number.integer >= 1",
    column: "number.integer >= 1",
    endLine: "number.integer >= 1",
    endColumn: "number.integer >= 1",
  }).array(),
}).array();
/** Expected results from the installed runtime fixture. */
const runtimeOutput = { runtime: "passed", lite: "passed", parsers: "passed" };
/** A workspace's validated package metadata. */
type Candidate = { path: string; manifest: typeof Manifest.infer };
/** One package tarball and its release provenance. */
interface Artifact {
  name: string;
  version: string;
  filename: string;
  sha256: string;
}
/** One completed consumer surface or negative control. */
interface Check {
  name: string;
  status: "passed" | "failed";
}
/** JSON report persisted even when a subprocess fails. */
interface SmokeReport {
  schemaVersion: 1;
  status: "running" | "passed" | "failed";
  node: string;
  artifacts: Artifact[];
  checks: Check[];
  error?: string;
}

/** Checkout location; installed probes run outside this directory. */
const root = fileURLToPath(new URL("../../", import.meta.url));

/** Collect candidate runtime dependencies, rejecting missing or private workspace packages. */
export function candidateClosure(input: unknown, names: string[]): string[] {
  const candidates = type({ path: "string", manifest: Manifest }).array().assert(input);
  const available = new Map(candidates.map((candidate) => [candidate.manifest.name, candidate]));
  const selected = new Map<string, Candidate>();
  const visit = (name: string): void => {
    if (selected.has(name)) return;
    const candidate = available.get(name);
    assert.ok(candidate && !candidate.manifest.private, `Missing public candidate: ${name}`);
    selected.set(name, candidate);
    for (const dependency of Object.keys(runtimeDependencies(candidate.manifest))) {
      if (dependency.startsWith("@cssdoc/")) visit(dependency);
    }
  };
  for (const name of names) visit(name);
  return [...selected.keys()].toSorted();
}

/** Require real filesystem resolution to stay inside the isolated installation. */
export function assertInside(directory: string, file: string): void {
  const path = relative(realpathSync(directory), realpathSync(file));
  assert.ok(
    path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path),
    `Resolution escaped consumer installation: ${file}`,
  );
}

/** Execute without a shell or inherited Node loader hooks, preserving explicit exit expectations. */
function command(
  cwd: string,
  executable: string,
  args: string[],
  log: string,
  expectedStatus = 0,
  output: "stdout" | "stderr" = "stdout",
): string {
  const result = spawnSync(executable, args, {
    cwd,
    encoding: "utf8",
    timeout: 300_000,
    maxBuffer: 16 * 1024 * 1024,
    env: { ...env, NODE_PATH: "", NODE_OPTIONS: "" },
  });
  const stdout = result.stdout ?? "";
  const stderr = result.stderr ?? "";
  writeFileSync(log, `$ ${executable} ${args.join(" ")}\n${stdout}${stderr}`);
  if (result.error) {
    throw new Error(`Command couldn't run; see ${log}: ${result.error.message}`, {
      cause: result.error,
    });
  }
  assert.equal(
    result.status,
    expectedStatus,
    `Command failed; see ${log}\n${`${stdout}${stderr}`.slice(-6000)}`,
  );
  return output === "stdout" ? stdout : stderr;
}

/** Install the exact tool versions used by the checkout, rather than floating registry tags. */
function toolVersion(from: string, name: string): string {
  const require = createRequire(join(from, "package.json"));
  try {
    const manifest: unknown = JSON.parse(
      readFileSync(require.resolve(`${name}/package.json`), "utf8"),
    );
    return Manifest.assert(manifest).version;
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !("code" in error) ||
      error.code !== "ERR_PACKAGE_PATH_NOT_EXPORTED"
    ) {
      throw error;
    }
    return findToolVersion(dirname(require.resolve(name)), name);
  }
}

/** Pin consumer peers to public packages, using the TS 7-compatible TypeDoc fork. */
function consumerPeerDependencies(candidates: Candidate[]): Record<string, string> {
  const peers: Record<string, string> = {};
  for (const candidate of candidates) {
    for (const [name, range] of Object.entries(candidate.manifest.peerDependencies ?? {})) {
      if (name.startsWith("@cssdoc/")) continue;
      peers[name] =
        name === "typedoc" ? `npm:typedoc-ts7@${range}` : toolVersion(candidate.path, name);
    }
  }
  return peers;
}

/** Finds package metadata when its exports hide package.json. */
function findToolVersion(start: string, name: string): string {
  let directory = start;
  while (true) {
    const file = join(directory, "package.json");
    if (existsSync(file)) {
      const manifest: unknown = JSON.parse(readFileSync(file, "utf8"));
      if (Manifest.allows(manifest) && manifest.name === name) return manifest.version;
    }
    const parent = dirname(directory);
    assert.notEqual(parent, directory, `Cannot find installed metadata for ${name}`);
    directory = parent;
  }
}

/** Check direct and transitive cssdoc resolution from each installed package's own location. */
export function verifyInstallation(consumer: string, artifacts: Artifact[]): void {
  const expected = new Map(artifacts.map((artifact) => [artifact.name, artifact.version]));
  const require = createRequire(join(consumer, "package.json"));
  for (const artifact of artifacts) {
    const manifestPath = require.resolve(`${artifact.name}/package.json`);
    assertInside(consumer, manifestPath);
    const manifest = Manifest.assert(JSON.parse(readFileSync(manifestPath, "utf8")));
    validatePackedManifest(manifest, artifact, expected);
    const from = createRequire(manifestPath);
    for (const name of Object.keys(runtimeDependencies(manifest))) {
      if (!name.startsWith("@cssdoc/")) continue;
      const dependencyPath = from.resolve(`${name}/package.json`);
      assertInside(consumer, dependencyPath);
      assert.equal(
        realpathSync(dependencyPath),
        realpathSync(require.resolve(`${name}/package.json`)),
        `${artifact.name}: dependency ${name} isn't the installed candidate`,
      );
      const dependency = Manifest.assert(JSON.parse(readFileSync(dependencyPath, "utf8")));
      assert.equal(dependency.version, expected.get(name));
    }
  }
}

/** Find the installed package's real binary without falling back to PATH or workspace executables. */
function binary(consumer: string, name: string, bin: string): string {
  const require = createRequire(join(consumer, "package.json"));
  const file = require.resolve(`${name}/package.json`);
  const manifest = Manifest.assert(JSON.parse(readFileSync(file, "utf8")));
  const entry = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.[bin];
  assert.ok(entry, `${name}: missing binary ${bin}`);
  const path = resolve(dirname(file), entry);
  assertInside(consumer, path);
  return path;
}

/** Validate the CLI's actual machine output, including an error diagnostic with a useful location. */
export function verifyCliOutput(output: string, dirty: boolean, source: string): void {
  const rows = CliOutput.assert(JSON.parse(output));
  assert.equal(rows.length, 1);
  for (const row of rows) assert.equal(basename(row.file), "button.css");
  const violations = rows.flatMap((row) => row.violations);
  const lines = source.split("\n");
  for (const violation of violations) {
    assert.ok(violation.line <= lines.length, "CLI diagnostic line exceeds source");
  }
  if (dirty) {
    assert.ok(
      violations.some((item) => item.rule === "undocumented-surface" && item.severity === "error"),
      "Missing undocumented-surface error",
    );
  } else assert.deepEqual(violations, []);
}

/** Validate the host adapter's rule ID, cssdoc diagnostic ID, severity, and bounded source range. */
export function verifyStylelintOutput(output: string, dirty: boolean, source: string): void {
  const rows = StylelintOutput.assert(JSON.parse(output));
  assert.equal(rows.length, 1);
  const warnings = rows.flatMap((row) => row.warnings);
  const lines = source.split("\n");
  for (const warning of warnings) {
    const start = lines[warning.line - 1];
    const end = lines[warning.endLine - 1];
    assert.ok(
      start !== undefined &&
        end !== undefined &&
        warning.column <= start.length + 1 &&
        warning.endColumn <= end.length + 1 &&
        (warning.endLine > warning.line ||
          (warning.endLine === warning.line && warning.endColumn > warning.column)),
      "Stylelint diagnostic range is outside source or empty",
    );
  }
  if (dirty) {
    assert.ok(
      warnings.some(
        (item) =>
          item.rule === "cssdoc/valid-doc-comments" &&
          item.text.includes("[undocumented-surface]") &&
          item.severity === "error",
      ),
      "Missing undocumented-surface error with a usable Stylelint range",
    );
  } else assert.deepEqual(warnings, []);
}

/** Paths, results, and explicit subprocess operations shared by smoke phases. */
interface Harness {
  out: string;
  temporary: string;
  consumer: string;
  report: SmokeReport;
  peers: Record<string, string>;
  run: (name: string, check: () => void) => void;
  execute: (
    name: string,
    cwd: string,
    executable: string,
    args: string[],
    status?: number,
    output?: "stdout" | "stderr",
  ) => string;
}

/** Build the same package inputs used for publication and inspect every candidate tarball. */
function prepareArtifacts({ out, report, peers, execute, run }: Harness, prepacked: boolean): void {
  const workspaceList: unknown = JSON.parse(
    execute("inventory", root, "vp", ["pm", "list", "-r", "--depth", "0", "--json"]),
  );
  const workspaces = Workspace.array()
    .assert(workspaceList)
    .map((workspace) => ({
      path: workspace.path,
      manifest: Manifest.assert(
        JSON.parse(readFileSync(join(workspace.path, "package.json"), "utf8")),
      ),
    }));
  const roots = workspaces
    .filter(({ manifest }) => !manifest.private)
    .map(({ manifest }) => manifest.name);
  const names = candidateClosure(workspaces, roots);
  const candidates = workspaces.filter(({ manifest }) => names.includes(manifest.name));
  Object.assign(peers, consumerPeerDependencies(candidates));
  if (!prepacked) {
    run("build", () => {
      execute("build", root, "vp", [
        "run",
        ...roots.flatMap((name) => ["--filter", `${name}...`]),
        "build",
      ]);
    });
    run("pack", () => packNpmCandidates(root));
  }
  run("verify-candidates", () => {
    const { manifest, directory } = readNpmCandidates(root);
    for (const artifact of manifest.artifacts) {
      const tarball = join(out, artifact.filename);
      cpSync(join(directory, artifact.filename), tarball);
      assert.equal(
        createHash("sha256").update(readFileSync(tarball)).digest("hex"),
        artifact.sha256,
        "Candidate bytes changed before consumer installation",
      );
      report.artifacts.push(artifact);
    }
  });
}

/** Pin direct and transitive cssdoc dependencies to tarballs; third-party tools use exact versions. */
function installConsumer(
  { consumer, report, peers, out, execute }: Harness,
  logName = "install",
  replacement?: string,
): void {
  const overrides = Object.fromEntries(
    report.artifacts.map((artifact) => [artifact.name, `file:${join(out, artifact.filename)}`]),
  );
  if (replacement) overrides["@cssdoc/cssdoc"] = `file:${replacement}`;
  const dependencies: Record<string, string> = {
    ...overrides,
    ...peers,
    typescript: toolVersion(join(root, "plugins/typedoc"), "typescript"),
    "@types/node": toolVersion(root, "@types/node"),
    stylelint: toolVersion(join(root, "plugins/stylelint"), "stylelint"),
  };
  const manifest = {
    name: "cssdoc-consumer-smoke",
    private: true,
    type: "module",
    packageManager: `pnpm@${packageMetadata.devEngines.packageManager.version}`,
    dependencies,
  };
  writeFileSync(join(consumer, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  // pnpm 12 reads overrides from its workspace config, not package.json.
  writeFileSync(
    join(consumer, "pnpm-workspace.yaml"),
    JSON.stringify({
      packages: [],
      overrides,
      linkWorkspacePackages: false,
      preferWorkspacePackages: false,
    }),
  );
  execute(logName, consumer, "vp", ["install", "--ignore-scripts", "--no-frozen-lockfile"]);
}

/** Exercise installed executables separately so failures identify the host and fixture variant. */
function probeLinters({ consumer, run, execute }: Harness, dirty: boolean): void {
  const variant = dirty ? "dirty" : "clean";
  if (dirty) {
    const file = join(consumer, "button.css");
    const source = readFileSync(file, "utf8");
    const lines = source.split("\n").filter((line) => !line.includes("@modifier"));
    assert.equal(lines.length, source.split("\n").length - 1);
    writeFileSync(file, lines.join("\n"));
  }
  const source = readFileSync(join(consumer, "button.css"), "utf8");
  run(`cli-${variant}`, () =>
    verifyCliOutput(
      execute(
        `cli-${variant}`,
        consumer,
        process.execPath,
        [binary(consumer, "@cssdoc/cli", "cssdoc"), "lint", "button.css", "--format", "json"],
        dirty ? 1 : 0,
      ),
      dirty,
      source,
    ),
  );
  run(`stylelint-${variant}`, () =>
    verifyStylelintOutput(
      execute(
        `stylelint-${variant}`,
        consumer,
        process.execPath,
        [binary(consumer, "stylelint", "stylelint"), "button.css", "--formatter", "json"],
        dirty ? 2 : 0,
        "stderr",
      ),
      dirty,
      source,
    ),
  );
}

/** Exercise combined migration and recovery through the installed CLI package. */
function probeMigration({ consumer, run, execute }: Harness): void {
  run("cli-migration", () => {
    const project = join(consumer, "migration");
    mkdirSync(project);
    writeFileSync(join(project, "cssdoc.json"), '{"rules":{}}');
    writeFileSync(join(project, "entry.css"), ".button {}");
    const cli = binary(consumer, "@cssdoc/cli", "cssdoc");
    const result = execute("cli-migration", project, process.execPath, [
      cli,
      "migrate",
      "--source-version",
      "0.20.x",
      "--config",
      "cssdoc.json",
      "--source",
      "*.css",
    ]);
    const migrationReport: unknown = JSON.parse(result);
    assert.partialDeepStrictEqual(migrationReport, {
      status: "completed",
      config: { status: "completed" },
      source: { status: "completed" },
    });
    const config: unknown = JSON.parse(readFileSync(join(project, "cssdoc.json"), "utf8"));
    assert.partialDeepStrictEqual(config, { configVersion: 1 });
    const resumed = execute("cli-migration-resume", project, process.execPath, [
      cli,
      "migrate",
      "--source-version",
      "0.20.x",
      "--resume",
    ]);
    const resumedReport: unknown = JSON.parse(resumed);
    assert.partialDeepStrictEqual(resumedReport, { status: "completed" });
  });
}

/** Prove that a required file omitted from a candidate archive breaks the installed consumer. */
function missingFileControl(context: Harness): void {
  const { report, temporary, out, consumer, execute } = context;
  const artifact = report.artifacts.find((item) => item.name === "@cssdoc/cssdoc");
  assert.ok(artifact);
  const unpacked = join(temporary, "broken");
  mkdirSync(unpacked);
  execute("corrupt-extract", root, "tar", ["-xzf", join(out, artifact.filename), "-C", unpacked]);
  rmSync(join(unpacked, "package/dist/index.mjs"));
  const broken = join(out, "broken-cssdoc.tgz");
  execute("corrupt-pack", root, "tar", [
    "--format=ustar",
    "--no-xattrs",
    "-czf",
    broken,
    "-C",
    unpacked,
    "package",
  ]);
  installConsumer(context, "corrupt-install", broken);
  const log = join(out, "missing-file.log");
  command(consumer, process.execPath, ["inspect.mjs"], log, 1);
  const failure = readFileSync(log, "utf8");
  assert.ok(failure.includes("ERR_MODULE_NOT_FOUND") && failure.includes("dist/index.mjs"));
}

/** Run the first consumer fixture against fresh candidate tarballs and persist its result. */
export function smokeConsumer(prepacked = false): void {
  const reports = join(root, ".consumer-smoke-reports");
  mkdirSync(reports, { recursive: true });
  const out = mkdtempSync(join(reports, "run-"));
  const temporary = mkdtempSync(join(tmpdir(), "cssdoc-consumer-"));
  const consumer = join(temporary, "consumer");
  const report: SmokeReport = {
    schemaVersion: 1,
    status: "running",
    node: process.version,
    artifacts: [],
    checks: [],
  };
  const save = (): void =>
    writeFileSync(join(out, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  const run = (name: string, check: () => void): void => {
    console.log(`consumer smoke: ${name}`);
    try {
      check();
      report.checks.push({ name, status: "passed" });
    } catch (error) {
      report.checks.push({ name, status: "failed" });
      throw error;
    } finally {
      save();
    }
  };
  const context: Harness = {
    out,
    temporary,
    consumer,
    report,
    peers: {},
    run,
    execute: (name, cwd, executable, args, status = 0, output = "stdout") =>
      command(cwd, executable, args, join(out, `${name}.log`), status, output),
  };
  try {
    prepareArtifacts(context, prepacked);
    cpSync(join(root, "fixtures/consumers/basic"), consumer, { recursive: true });
    run("install", () => installConsumer(context));
    run("isolated-resolution", () => verifyInstallation(consumer, report.artifacts));
    run("public-exports", () => {
      context.execute("public-exports", consumer, process.execPath, [
        "exports.mjs",
        ...report.artifacts.map(({ name }) => name),
      ]);
    });
    run("runtime-and-lite", () => {
      const result = context.execute("runtime", consumer, process.execPath, ["inspect.mjs"]);
      assert.deepEqual(JSON.parse(result), runtimeOutput);
    });
    run("declarations", () => {
      context.execute("declarations", consumer, process.execPath, [
        binary(consumer, "typescript", "tsc"),
        "--project",
        "tsconfig.json",
      ]);
    });
    run("language-server", () => {
      context.execute("language-server", consumer, process.execPath, [
        "language-server.mjs",
        binary(consumer, "@cssdoc/language-server", "cssdoc-language-server"),
      ]);
    });
    probeMigration(context);
    for (const dirty of [false, true]) probeLinters(context, dirty);
    run("missing-file-control", () => missingFileControl(context));
    report.status = "passed";
  } catch (error) {
    report.status = "failed";
    report.error = error instanceof Error ? error.message : String(error);
    throw error;
  } finally {
    save();
    rmSync(temporary, { recursive: true, force: true });
    console.log(`Consumer smoke report: ${join(out, "report.json")}`);
  }
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (args.length > 1 || (args[0] !== undefined && args[0] !== "--prepacked")) {
      throw new Error("Usage: smoke-consumer.mts [--prepacked]");
    }
    smokeConsumer(args[0] === "--prepacked");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}
