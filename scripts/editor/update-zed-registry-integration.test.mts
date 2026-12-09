import { execFileSync, spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

const temporary: string[] = [];
const git = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
const scriptRoot = resolve("scripts");

afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function run(cwd: string, command: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  return execFileSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function init(dir: string) {
  mkdirSync(dir, { recursive: true });
  run(dir, git, ["init", "-b", "main"]);
  run(dir, git, ["config", "user.name", "Test"]);
  run(dir, git, ["config", "user.email", "test@example.invalid"]);
}

function createSource(dir: string) {
  const source = join(dir, "source");
  init(source);
  mkdirSync(join(source, "scripts/editor"), { recursive: true });
  for (const file of [
    "sync-zed-version.mts",
    "update-zed-registry-version.mts",
    "update-zed-registry.sh",
  ]) {
    copyFileSync(join(scriptRoot, "editor", file), join(source, "scripts/editor", file));
  }
  const definitions = "packages/regex/src/definitions";
  mkdirSync(join(source, definitions), { recursive: true });
  copyFileSync(
    resolve(definitions, "tier-1-common.ts"),
    join(source, definitions, "tier-1-common.ts"),
  );
  writeFileSync(
    join(source, "packages/regex/src/index.ts"),
    'export { RELEASE_VERSION } from "./definitions/tier-1-common.ts";\n',
  );
  mkdirSync(join(source, "servers/zed/src"), { recursive: true });
  mkdirSync(join(source, "servers/language-server"), { recursive: true });
  return source;
}

function setVersion(source: string, version: string) {
  writeFileSync(join(source, "servers/language-server/package.json"), JSON.stringify({ version }));
  writeFileSync(join(source, "servers/zed/extension.toml"), `version = "${version}"\n`);
  writeFileSync(
    join(source, "servers/zed/Cargo.toml"),
    `[package]\nname = "cssdoc-zed"\nversion = "${version}"\n`,
  );
  writeFileSync(
    join(source, "servers/zed/Cargo.lock"),
    `[[package]]\nname = "cssdoc-zed"\nversion = "${version}"\n`,
  );
  writeFileSync(join(source, "servers/zed/src/lib.rs"), `const VERSION: &str = "${version}";\n`);
  run(source, git, ["add", "."]);
  run(source, git, ["commit", "-m", version]);
  return run(source, git, ["rev-parse", "HEAD"]);
}

function createUpstream(dir: string, initial: string) {
  const upstream = join(dir, "upstream");
  init(upstream);
  writeFileSync(
    join(upstream, "extensions.toml"),
    '[cssdoc-language-server]\nsubmodule = "extensions/cssdoc-language-server"\npath = "servers/zed"\nversion = "1.0.0"\n',
  );
  run(upstream, git, ["add", "."]);
  run(upstream, git, [
    "update-index",
    "--add",
    "--cacheinfo",
    `160000,${initial},extensions/cssdoc-language-server`,
  ]);
  run(upstream, git, ["commit", "-m", "initial extension"]);
  return upstream;
}

function createCommandStubs(bin: string) {
  mkdirSync(bin);
  writeFileSync(
    join(bin, "git"),
    `#!/usr/bin/env bash
args=()
for arg in "$@"; do
  case "$arg" in
    https://github.com/zed-industries/extensions.git) arg="$TEST_UPSTREAM" ;;
    https://github.com/thedannywahl/extensions.git) arg="$TEST_FORK" ;;
  esac
  args+=("$arg")
done
exec "$REAL_GIT" "\${args[@]}"
`,
    { mode: 0o755 },
  );
  writeFileSync(
    join(bin, "gh"),
    `#!/usr/bin/env bash
echo "$*" >> "$TEST_LOG"
if [[ "$1" == api && -f "$TEST_PR" ]]; then echo "https://example.invalid/pr/1"; fi
if [[ "$1 $2" == "pr create" ]]; then touch "$TEST_PR"; fi
`,
    { mode: 0o755 },
  );
}

type ReleaseEnv = NodeJS.ProcessEnv & { GITHUB_SHA: string; TEST_LOG: string };
type Invoke = () => SpawnSyncReturns<string>;

function assertFirstUpdate(
  dir: string,
  gitExecutable: string,
  fork: string,
  invoke: Invoke,
  env: ReleaseEnv,
) {
  const first = invoke();
  if (first.status !== 0) throw new Error(first.stderr);
  const registry = run(dir, gitExecutable, [
    "--git-dir",
    fork,
    "show",
    "cssdoc-release-update:extensions.toml",
  ]);

  expect(
    run(dir, gitExecutable, [
      "--git-dir",
      fork,
      "rev-parse",
      "cssdoc-release-update:extensions/cssdoc-language-server",
    ]),
  ).toBe(env.GITHUB_SHA);

  const firstBranch = run(dir, gitExecutable, [
    "--git-dir",
    fork,
    "rev-parse",
    "cssdoc-release-update",
  ]);
  const second = invoke();
  if (second.status !== 0) throw new Error(second.stderr);

  expect(run(dir, gitExecutable, ["--git-dir", fork, "rev-parse", "cssdoc-release-update"])).toBe(
    firstBranch,
  );
  expect(readFileSync(env.TEST_LOG, "utf8")).toContain("pr create");
  expect(readFileSync(env.TEST_LOG, "utf8")).toContain("pr edit");

  return registry;
}

function runOlderRelease(
  source: string,
  gitExecutable: string,
  invoke: Invoke,
  release: string,
  env: ReleaseEnv,
) {
  run(source, gitExecutable, ["checkout", release, "--", "servers"]);
  env.GITHUB_REF_NAME = "v1.1.0";
  if (env.CSSDOC_RELEASE_TAG) env.CSSDOC_RELEASE_TAG = "v1.1.0";
  env.GITHUB_SHA = release;
  return invoke();
}

function assertSourceMismatch(invoke: Invoke, env: ReleaseEnv, initial: string, release: string) {
  env.GITHUB_SHA = initial;
  const mismatched = invoke();

  expect(mismatched.status).not.toBe(0);
  expect(mismatched.stderr).toContain("tag must point to the verified release source");

  env.GITHUB_SHA = release;
}

test.each(["tag", "branch"])(
  "opens and updates registry PRs from a %s, and rejects an older release",
  (mode) => {
    const dir = mkdtempSync(join(tmpdir(), "cssdoc-zed-registry-"));
    temporary.push(dir);
    const source = createSource(dir);
    const initial = setVersion(source, "1.0.0");
    const upstream = createUpstream(dir, initial);
    const fork = join(dir, "fork.git");
    run(dir, git, ["clone", "--bare", upstream, fork]);
    if (mode === "branch") run(source, git, ["checkout", "-b", "release/1.1"]);
    const release = setVersion(source, "1.1.0");
    if (mode === "branch") run(source, git, ["tag", "v1.1.0", release]);
    run(source, git, ["remote", "add", "origin", source]);

    const bin = join(dir, "bin");
    createCommandStubs(bin);
    const env: ReleaseEnv = {
      ...process.env,
      PATH: `${bin}:${process.env.PATH ?? ""}`,
      REAL_GIT: git,
      TEST_UPSTREAM: upstream,
      TEST_FORK: fork,
      TEST_LOG: join(dir, "gh.log"),
      TEST_PR: join(dir, "pr"),
      GH_TOKEN: "test",
      GITHUB_REF_NAME: "v1.1.0",
      GITHUB_SHA: release,
    };
    const invoke = () =>
      spawnSync("bash", ["scripts/editor/update-zed-registry.sh"], {
        cwd: source,
        env,
        encoding: "utf8",
      });
    if (mode === "branch") {
      env.GITHUB_REF_NAME = "release/1.1";
      env.CSSDOC_RELEASE_TAG = "v1.1.0";
    }

    expect(assertFirstUpdate(dir, git, fork, invoke, env)).toContain('version = "1.1.0"');

    if (mode === "branch") assertSourceMismatch(invoke, env, initial, release);

    if (mode === "branch") run(source, git, ["checkout", "-b", "release/1.2"]);
    const next = setVersion(source, "1.2.0");
    if (mode === "branch") run(source, git, ["tag", "v1.2.0", next]);
    env.GITHUB_REF_NAME = "v1.2.0";
    if (mode === "branch") env.CSSDOC_RELEASE_TAG = "v1.2.0";
    env.GITHUB_SHA = next;
    const newer = invoke();
    if (newer.status !== 0) throw new Error(newer.stderr);
    const older = runOlderRelease(source, git, invoke, release, env);

    expect(older.status).not.toBe(0);
    expect(older.stderr).toContain("newer or unrelated commit");
  },
  30_000,
);
