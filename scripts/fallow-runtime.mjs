import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const script = import.meta.filename;
const artifactDirectories = [
  "packages/core/dist",
  "emitters/markdown/dist",
  "packages/index/dist",
  "packages/providers/dist",
  "packages/cli/dist",
];

function run(command, args, env) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited ${result.status}: ${result.signal}`);
}

async function workload(dir) {
  const { parseCssDocs } = await import("../packages/core/dist/index.mjs");
  const { parseDocComment } = await import("../packages/core/dist/lite.mjs");
  const { renderEntry } = await import("../emitters/markdown/dist/index.mjs");
  const { createIndex } = await import("../packages/index/dist/index.mjs");
  const providers = await import("../packages/providers/dist/index.mjs");
  const { runCli } = await import("../packages/cli/dist/cli.mjs");
  const comment = "/**\n * @component card\n * @summary Runtime card.\n */";
  const css = `${comment}\n.card { color: var(--card-fg, red); }\n.card--busy { opacity: .5; }`;
  const file = join(dir, "card.css");
  writeFileSync(file, css);
  assert.equal(parseDocComment(comment).component, "card");
  const entries = parseCssDocs(css);
  assert.equal(entries.length, 1);
  assert.ok(renderEntry(entries[0]).includes("Runtime card."));
  const index = createIndex(css, { file });
  assert.ok(providers.completeClasses(undefined, index).length > 0);
  assert.ok(providers.hoverForClass("card", "card", index));
  assert.ok(providers.definitionForClass("card", "card", index));
  providers.lintModel(index);
  const banner = readFileSync(join(root, "docs/examples/x-banner.css"), "utf8");
  const bannerEntries = parseCssDocs(banner);
  assert.equal(bannerEntries.length, 1);
  assert.ok(bannerEntries.map((entry) => renderEntry(entry)).every((page) => page.length > 0));
  await runCli(["lint", file, "--format", "json"]);
  if (process.exitCode) throw new Error(`Built CLI failed with exit ${process.exitCode}`);
  run("vp", [
    "test",
    "--root",
    "servers/vscode",
    "tests/server-smoke.test.ts",
    "-t",
    "the bundled server.cjs starts and answers LSP diagnostics",
  ]);
}

function buildIdentity() {
  const artifacts = artifactDirectories.flatMap((directory) =>
    readdirSync(join(root, directory))
      .filter((file) => file.endsWith(".mjs") || file.endsWith(".mjs.map"))
      .sort()
      .map((file) => join(directory, file)),
  );
  artifacts.push("servers/vscode/dist/server.cjs", "servers/vscode/dist/server.cjs.map");
  return artifacts.map((path) => ({
    path,
    sha256: createHash("sha256")
      .update(readFileSync(join(root, path)))
      .digest("hex"),
  }));
}

function capture() {
  const reports = join(root, ".fallow-reports");
  mkdirSync(reports, { recursive: true });
  const dir = mkdtempSync(join(reports, "runtime-"));
  const coverage = join(dir, "v8");
  execFileSync(process.execPath, ["scripts/build.mjs", "--sourcemap"], {
    cwd: join(root, "servers/vscode"),
    stdio: "inherit",
  });
  const identity = buildIdentity();
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const dirty =
    execFileSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" }).length > 0;
  /* eslint-disable node/no-process-env -- The single local capture inherits the environment and enables Node instrumentation. */
  const captureEnvironment = {
    ...process.env,
    NODE_V8_COVERAGE: coverage,
  };
  /* eslint-enable node/no-process-env */
  run(process.execPath, ["--enable-source-maps", script, "--workload", dir], captureEnvironment);
  assert.deepEqual(
    buildIdentity(),
    identity,
    "Built artifacts changed during capture; rebuild and retry.",
  );
  writeFileSync(
    join(dir, "identity.json"),
    `${JSON.stringify({ commit, dirty, identity }, null, 2)}\n`,
  );
  run("vp", [
    "exec",
    "fallow",
    "health",
    "--coverage",
    coverage,
    "--report-only",
    "--format",
    "json",
    "--quiet",
    "--no-cache",
    "--output-file",
    join(dir, "health.json"),
  ]);
  console.log(`Local runtime evidence: ${dir}`);
}

if (process.argv[2] === "--workload" && process.argv[3]) {
  await workload(process.argv[3]);
} else if (process.argv.length === 2) {
  capture();
} else {
  throw new Error("Run node scripts/fallow-runtime.mjs without arguments.");
}
