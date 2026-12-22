import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { expect, test } from "vite-plus/test";
import { parse } from "yaml";

import { mergeReleaseRegistry, prepareReconciliation } from "./reconciliation.mts";

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-source-integration-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const write = (path, value) => {
    const file = join(root, path);
    mkdirSync(resolve(file, ".."), { recursive: true });
    writeFileSync(file, value);
  };
  const commit = (title) => {
    git("add", "-A");
    git("-c", "core.hooksPath=/dev/null", "commit", "-qm", title);
    return git("rev-parse", "HEAD");
  };
  const registry = (version) =>
    JSON.stringify({
      latest: "next",
      next: "next",
      versions: { next: { release: version, label: "next" } },
    });
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@example.invalid");
  write("package.json", '{"name":"cssdoc","version":"1.0.0-rc.2"}\n');
  write("packages/core/src/index.ts", "one\ntwo\nthree\nfour\nfive\nsix\nseven\n");
  write(".changeset/old.md", "old note\n");
  write(".changeset/pre/consumed.md", "consumed earlier\n");
  write("docs/.vitepress/versions/versions.jsonc", registry("1.0.0-rc.2"));
  const ancestor = commit("ancestor");
  git("switch", "-qc", "release");
  write("packages/core/src/index.ts", "release\ntwo\nthree\nfour\nfive\nsix\nseven\n");
  write("docs/releases/1.0.0-rc.2/snapshot/schema.json", "released snapshot\n");
  write(".changeset/pre/prior.md", "prior note\n");
  const base = commit("release source");
  write("package.json", '{"name":"cssdoc","version":"1.0.0"}\n');
  rmSync(join(root, ".changeset/old.md"));
  rmSync(join(root, ".changeset/pre/consumed.md"));
  write(".changeset/pre/old.md", "old note\n");
  write("docs/.vitepress/versions/versions.jsonc", registry("1.0.0"));
  const release = commit("version");
  git("switch", "-q", "main");
  write("packages/core/src/index.ts", "one\ntwo\nthree\nfour\nfive\nsix\nmain\n");
  write(".changeset/new.md", "new note\n");
  const main = commit("new main work");
  const proof = {
    versionMerge: release,
    publication: {
      source: release,
      branch: "release/1.0",
      runId: 1,
      runAttempt: 1,
      completed: true,
    },
    integrateSource: true,
  };
  return { root, git, write, commit, ancestor, base, release, main, proof };
}

test("integrates published source and snapshots while preserving newer work and notes", () => {
  const f = fixture();
  try {
    const result = prepareReconciliation(
      f.root,
      f.main,
      f.base,
      f.release,
      [],
      join(f.root, ".artifact"),
      f.proof,
    );

    expect(f.git("show", ":packages/core/src/index.ts")).toBe(
      "release\ntwo\nthree\nfour\nfive\nsix\nmain",
    );
    expect(f.git("show", ":docs/releases/1.0.0-rc.2/snapshot/schema.json")).toBe(
      "released snapshot",
    );
    expect(f.git("show", ":.changeset/pre/prior.md")).toBe("prior note");
    expect(f.git("show", ":.changeset/pre/old.md")).toBe("old note");
    expect(f.git("show", ":.changeset/new.md")).toBe("new note");
    expect(f.git("ls-files", ".changeset/old.md")).toBe("");
    expect(f.git("ls-files", ".changeset/pre/consumed.md")).toBe("");

    const metadata = JSON.parse(readFileSync(join(f.root, ".artifact/sync.json"), "utf8"));

    expect(metadata).toMatchObject({
      sourceBase: f.ancestor,
      integrateSource: true,
      tree: result.tree,
    });
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("rejects unpublished, mismatched, and conflicting source integration", () => {
  const f = fixture();
  try {
    const run = (proof, main = f.main) =>
      prepareReconciliation(f.root, main, f.base, f.release, [], join(f.root, ".artifact"), proof);

    expect(() =>
      run({ ...f.proof, publication: { ...f.proof.publication, completed: false } }),
    ).toThrow("exact completed publication");
    expect(() =>
      run({ ...f.proof, publication: { ...f.proof.publication, source: f.base } }),
    ).toThrow("exact completed publication");

    f.write("packages/core/src/index.ts", "conflict\ntwo\nthree\nfour\nfive\nsix\nmain\n");
    const main = f.commit("overlapping main work");

    expect(() => run(f.proof, main)).toThrow("conflicts require manual resolution");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("removes a consumed preview but preserves one changed on main", () => {
  const preview = { release: "1.0.0-rc.2", label: "next" };
  const base = { latest: "next", next: "next", versions: { next: preview } };
  const release = {
    latest: "1.0",
    versions: { "1.0": { release: "1.0.0", label: "1.0" } },
  };
  const consumed = mergeReleaseRegistry(base, release, base);
  const newer = { ...base, versions: { next: { ...preview, release: "1.1.0-rc.1" } } };

  expect(consumed.next).toBeUndefined();
  expect(consumed.versions.next).toBeUndefined();
  expect(mergeReleaseRegistry(newer, release, base).versions.next).toEqual(newer.versions.next);
});

test.each([
  ["false", 0, true],
  ["true", 0, false],
  ["unexpected", 1, false],
])("recovery auto-merge handles status %s", (status, exit, merges) => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-sync-automerge-"));
  try {
    const workflow = parse(readFileSync(".github/workflows/release-sync.yml", "utf8"));
    const step = workflow.jobs.writer.steps.find(
      (entry) => entry.name === "Enable reconciliation auto-merge",
    );
    const gh = join(root, "gh");
    const log = join(root, "calls");
    writeFileSync(
      gh,
      `#!/bin/sh
printf '%s\\n' "$*" >> "$GH_LOG"
if [ "$2" = view ]; then printf '%s\\n' "$GH_RESULT"; fi
`,
    );
    chmodSync(gh, 0o755);
    const result = spawnSync("bash", ["-e", "-c", step.run], {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${root}:${process.env.PATH}`,
        GH_LOG: log,
        GH_RESULT: status,
        RELEASE_BRANCH: "release/1.0",
        RELEASE_SOURCE: "published-source",
        INTEGRATE_RELEASE_SOURCE: "true",
        GITHUB_RUN_ID: "123",
        GITHUB_RUN_ATTEMPT: "2",
        GITHUB_REPOSITORY: "thedannywahl/cssdoc",
      },
    });

    expect(result.status).toBe(exit);
    expect(readFileSync(log, "utf8")).toContain(
      "pr edit reconcile/release-1.0-123-2 --repo thedannywahl/cssdoc --title chore(release): integrate published source and bookkeeping",
    );
    expect(readFileSync(log, "utf8").includes("pr merge reconcile/release-1.0-123-2")).toBe(merges);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
