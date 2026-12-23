import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { checkChangesets, publishedSourceCandidate } from "./check-changesets.mts";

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

function assertPublishedGateCli(
  root: string,
  trusted: string,
  base: string,
  head: string,
  proof: { version: string; commit: string },
): void {
  mkdirSync(trusted, { recursive: true });
  execFileSync("git", ["clone", "-q", root, join(trusted, "gate-candidate")]);
  const event = join(trusted, "event.json");
  const output = join(trusted, "output");
  writeFileSync(
    event,
    JSON.stringify({
      repository: { full_name: "thedannywahl/cssdoc" },
      pull_request: {
        user: { login: "author" },
        base: { ref: "main", sha: base, repo: { full_name: "thedannywahl/cssdoc" } },
        head: { ref: "topic", sha: head, repo: null },
      },
    }),
  );
  const script = resolve("scripts/release/check-version-pr.mts");
  const environment = { ...process.env, GITHUB_EVENT_PATH: event, GITHUB_OUTPUT: output };
  const assessment = spawnSync(process.execPath, [script, "--assess-published"], {
    cwd: trusted,
    encoding: "utf8",
    env: environment,
  });
  if (assessment.status !== 0) throw new Error(assessment.stderr);

  expect(readFileSync(output, "utf8")).toBe(`version=${proof.version}\ncommit=${proof.commit}\n`);

  const ordinary = spawnSync(process.execPath, [script, "--ordinary"], {
    cwd: trusted,
    encoding: "utf8",
    env: {
      ...environment,
      PUBLISHED_SOURCE_VERSION: proof.version,
      PUBLISHED_SOURCE_COMMIT: proof.commit,
    },
  });
  if (ordinary.status !== 0) throw new Error(ordinary.stderr);
}

test("accepts only source matching the authenticated release for the unchanged base version", () => {
  const root = resolve(".test-tmp", `published-source-gate-${randomUUID()}`);
  const trusted = resolve(".test-tmp", `published-source-trusted-${randomUUID()}`);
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
    return git("rev-parse", "HEAD");
  };
  try {
    git("init", "-q", "-b", "main");
    writeGateFixture(root, '---\n"@cssdoc/core": patch\n---\n\nOld note.\n');
    writeFileSync(
      join(root, "package.json"),
      '{"name":"fixture","private":true,"version":"1.0.0-beta.2"}',
    );
    const base = commit();
    git("switch", "-qc", "release");
    writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "published";');
    const published = commit();
    git("tag", "v1.0.0-beta.2");
    git("switch", "-q", "main");
    writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "published";');
    mkdirSync(join(root, ".changeset/pre"));
    writeFileSync(
      join(root, ".changeset/pre/archived.md"),
      '---\n"@cssdoc/core": patch\n---\n\nArchived note.\n',
    );
    commit();
    const proof = { version: "1.0.0-beta.2", commit: published };

    expect(publishedSourceCandidate(root, base)).toEqual(proof);
    expect(() => checkChangesets(root, base, proof)).not.toThrow();
    expect(() => checkChangesets(root, base, { ...proof, commit: "a".repeat(40) })).toThrow(
      "proof doesn't match the candidate",
    );

    assertPublishedGateCli(root, trusted, base, git("rev-parse", "HEAD"), proof);

    writeFileSync(join(root, ".changeset/new.md"), "---\n---\n");
    commit();

    expect(publishedSourceCandidate(root, base)).toBeUndefined();
    expect(() => checkChangesets(root, base, proof)).toThrow("proof doesn't match the candidate");
    expect(() => checkChangesets(root, base)).toThrow("Add a nonempty Changeset for: @cssdoc/core");

    rmSync(join(root, ".changeset/new.md"));
    commit();
    writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "unpublished";');
    commit();

    expect(publishedSourceCandidate(root, base)).toBeUndefined();
    expect(() => checkChangesets(root, base)).toThrow("Add a nonempty Changeset for: @cssdoc/core");
    expect(() => checkChangesets(root, base, proof)).toThrow("proof doesn't match the candidate");

    writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "published";');
    writeFileSync(
      join(root, "package.json"),
      '{"name":"fixture","private":true,"version":"1.0.0-beta.3"}',
    );
    commit();

    expect(publishedSourceCandidate(root, base)).toBeUndefined();
    expect(() => checkChangesets(root, base)).toThrow("Add a nonempty Changeset for: @cssdoc/core");
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(trusted, { recursive: true, force: true });
  }
});
