import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { arch, availableParallelism, cpus, platform, release, totalmem } from "node:os";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { compareWorkers } from "./comparison.mjs";
import { corpusHash, textmateCorpus } from "./corpus.mjs";
import { summarize } from "./statistics.mjs";

const output = process.argv[2];
const corpusKind = process.argv[3] ?? "expanded";
if (!output || process.argv.length > 4) {
  throw new Error("Provide an output JSON path and optional corpus name.");
}
const worker = fileURLToPath(new URL("./worker.mjs", import.meta.url));
const corpus = textmateCorpus(corpusKind);
const hash = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const git = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" });
if (git.status !== 0) throw new Error(`Could not read commit: ${git.stderr}`);
const status = spawnSync("git", ["status", "--porcelain"], { encoding: "utf8" });
if (status.status !== 0) throw new Error(`Could not read working tree: ${status.stderr}`);
const metadata = {
  commit: git.stdout.trim(),
  dirty: status.stdout.trim().length > 0,
  node: process.version,
  platform: platform(),
  release: release(),
  arch: arch(),
  cpus: cpus().map(({ model }) => model),
  availableParallelism: availableParallelism(),
  totalMemory: totalmem(),
  corpusKind,
  corpusHash: corpusHash(corpus),
  lockHash: hash(new URL("../../pnpm-lock.yaml", import.meta.url)),
  grammarHashes: Object.fromEntries(
    [
      "../../syntaxes/cssdoc/tmlanguage/cssdoc.injection.tmLanguage.json",
      "../../syntaxes/grammarkdown/tmlanguage/grammarkdown.tmLanguage.json",
      "./grammars/sassdoc.tmLanguage.json",
    ].map((file) => [file, hash(new URL(file, import.meta.url))]),
  ),
  wasmHash: hash(
    fileURLToPath(import.meta.resolve("vscode-textmate/release/wasm/vscode-textmate.wasm")),
  ),
  versions: Object.fromEntries(
    ["shiki", "@shikijs/vscode-textmate", "vscode-textmate"].map((name) => [
      name,
      JSON.parse(
        readFileSync(new URL(`../../node_modules/${name}/package.json`, import.meta.url), "utf8"),
      ).version,
    ]),
  ),
};

function runWorker(engine) {
  const start = performance.now();
  const child = spawnSync(process.execPath, [worker, engine], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, CSSDOC_TEXTMATE_CORPUS: corpusKind },
  });
  const wallMs = performance.now() - start;
  if (child.status !== 0) {
    return {
      engine,
      wallMs,
      error: child.error?.message ?? child.stderr,
      status: child.status,
      signal: child.signal,
    };
  }
  try {
    return { engine, wallMs, result: JSON.parse(child.stdout) };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return { engine, wallMs, status: child.status, error: `Invalid worker JSON: ${error.message}` };
  }
}

const trials = [];
for (let index = 0; index < 5; index++) {
  const order = index % 2 === 0 ? ["fork", "wasm"] : ["wasm", "fork"];
  const runs = order.map((engine) => runWorker(engine));
  const fork = runs.find((run) => run.engine === "fork");
  const wasm = runs.find((run) => run.engine === "wasm");
  let comparison;
  if (fork.result && wasm.result) {
    if (fork.result.corpusHash !== metadata.corpusHash) {
      throw new Error("Corpus changed during trial.");
    }
    comparison = compareWorkers(corpus, fork.result, wasm.result);
  }
  trials.push({
    order,
    runs: runs.map(({ result, ...run }) => ({
      ...run,
      ...(result ? { timings: result.timings, maxRss: result.maxRss } : {}),
    })),
    comparison,
  });
}
const complete = trials.every((trial) => trial.comparison?.complete === true);
const cgroup = Object.fromEntries(
  ["cpu.max", "memory.max", "memory.peak", "memory.events"]
    .map((name) => [name, `/sys/fs/cgroup/${name}`])
    .filter(([, path]) => existsSync(path))
    .map(([name, path]) => [name, readFileSync(path, "utf8").trim()]),
);
const report = { metadata, cgroup, complete, trials };
writeFileSync(output, `${JSON.stringify({ ...report, summary: summarize(report) }, null, 2)}\n`, {
  flag: "wx",
});
if (!complete) process.exitCode = 1;
