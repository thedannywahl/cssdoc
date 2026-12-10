import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { checkChangesets } from "./check-changesets.mts";

function restoreTmpdir(value: string | undefined): void {
  if (value === undefined) delete process.env.TMPDIR;
  else process.env.TMPDIR = value;
}

function writeGateFixture(root: string, note: string): void {
  mkdirSync(join(root, ".changeset"));
  mkdirSync(join(root, "packages/core/src"), { recursive: true });
  mkdirSync(join(root, "docs"));
  mkdirSync(join(root, "syntaxes/fixture/grammar"), { recursive: true });
  writeFileSync(join(root, "package.json"), '{"name":"fixture","private":true}');
  writeFileSync(
    join(root, "pnpm-workspace.yaml"),
    "packages:\n  - packages/*\n  - docs\n  - syntaxes/*/*\n",
  );
  writeFileSync(
    join(root, "syntaxes/fixture/grammar/package.json"),
    '{"name":"fixture-syntax","version":"1.0.0","private":true}',
  );
  writeFileSync(
    join(root, "packages/core/package.json"),
    '{"name":"@cssdoc/core","version":"1.0.0-beta.2"}',
  );
  writeFileSync(
    join(root, "docs/package.json"),
    '{"name":"@cssdoc/docs","version":"1.0.0-beta.2","private":true}',
  );
  writeFileSync(
    join(root, "pnpm-lock.yaml"),
    "importers:\n  packages/core: {}\npackages: {}\nsnapshots: {}\n",
  );
  const config = readFileSync(new URL("../../.changeset/config.json", import.meta.url), "utf8");
  writeFileSync(join(root, ".changeset/config.json"), config);
  writeFileSync(join(root, ".changeset/old.md"), note);
  writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "before";');
}

test("requires new nonempty notes for shipped changes, not old notes or spoofed version branches", () => {
  const root = resolve(".test-tmp", `cssdoc-changeset-gate-${randomUUID()}`);
  mkdirSync(root, { recursive: true });
  const originalTmpdir = process.env.TMPDIR;
  process.env.TMPDIR = root;
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const commit = () => {
    git("add", ".");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "-qm",
      "test",
    );
  };
  const note = '---\n"@cssdoc/core": patch\n---\n\nFix parser behavior.\n';
  try {
    git("init", "-q", "-b", "main");
    writeGateFixture(root, note);
    commit();
    const base = git("rev-parse", "HEAD");
    git("switch", "-qc", "changeset-release/main");
    git("branch", "-D", "main");
    writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "after";');
    commit();

    expect(() => checkChangesets(root, base)).toThrow("Add a nonempty Changeset for: @cssdoc/core");

    writeFileSync(join(root, ".changeset/empty.md"), "---\n---\n");
    commit();

    expect(() => checkChangesets(root, base)).toThrow("Add a nonempty Changeset for: @cssdoc/core");

    writeFileSync(join(root, ".changeset/new.md"), note);
    commit();

    expect(() => checkChangesets(root, base)).not.toThrow();
    expect(() => checkChangesets(root, "HEAD")).not.toThrow();

    const script = fileURLToPath(new URL("./check-changesets.mts", import.meta.url));
    const valid = spawnSync(process.execPath, [script, "--base", base], {
      cwd: root,
      encoding: "utf8",
    });

    expect(valid.status).toBe(0);

    const missingBase = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf8" });

    expect(missingBase.status).toBe(1);
    expect(missingBase.stderr).toContain("Pass --base");
    expect(() => checkChangesets(root, "missing-ref")).toThrow("Command failed");

    writeFileSync(join(root, ".changeset/new.md"), note + "Uncommitted changes.");

    expect(() => checkChangesets(root, base)).toThrow("Command failed");
  } finally {
    restoreTmpdir(originalTmpdir);
    rmSync(root, { recursive: true, force: true });
  }
});

test("allows a documentation-only change without release notes and rejects invalid bases", () => {
  const root = resolve(".test-tmp", `changeset-docs-${randomUUID()}`);
  mkdirSync(root, { recursive: true });
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
  const commit = () => {
    git("add", ".");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "-qm",
      "fixture",
    );
  };
  try {
    git("init", "-q");
    writeFileSync(
      join(root, "pnpm-lock.yaml"),
      "importers:\n  packages/core: {}\npackages: {}\nsnapshots: {}\n",
    );
    writeFileSync(join(root, "README.md"), "before\n");
    commit();
    const base = git("rev-parse", "HEAD");
    writeFileSync(join(root, "README.md"), "after\n");
    commit();

    expect(() => checkChangesets(root, base)).not.toThrow();
    expect(() => checkChangesets(root, "missing-ref")).toThrow("Command failed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
