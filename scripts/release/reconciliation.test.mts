import { execFileSync, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, test } from "vite-plus/test";
import { parse } from "yaml";

import { parseDocsVersions } from "../../docs/.vitepress/versions/version-registry.ts";
import { assertSyncRun, checkSyncPr, syncPrIdentity } from "./check-sync-pr.mts";
import {
  hotfixSourcePaths,
  mergeReleaseRegistry,
  prepareReconciliation,
} from "./reconciliation.mts";
import { assertPublication, authorizeSync, selectedHotfixes } from "./sync-authorization.mts";
import { writeReconciliationPr } from "./write-reconciliation-pr.mts";

const repo = { full_name: "thedannywahl/cssdoc" as const };
const sha = "a".repeat(40);
const head = "b".repeat(40);

type WorkflowStep = Record<string, unknown>;
type SyncWorkflow = {
  on: Record<string, unknown>;
  permissions: Record<string, unknown>;
  jobs: {
    prepare: { steps: WorkflowStep[] };
    writer: { needs: unknown; steps: WorkflowStep[] };
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error("Invalid release-sync workflow structure.");
  return value;
}

function workflowSteps(value: unknown): WorkflowStep[] {
  if (!Array.isArray(value) || !value.every((step) => isRecord(step))) {
    throw new Error("Invalid release-sync workflow steps.");
  }
  return value;
}

function syncWorkflow(value: unknown): SyncWorkflow {
  const workflow = record(value);
  const jobs = record(workflow.jobs);
  const prepare = record(jobs.prepare);
  const writer = record(jobs.writer);
  return {
    on: record(workflow.on),
    permissions: record(workflow.permissions),
    jobs: {
      prepare: { steps: workflowSteps(prepare.steps) },
      writer: { needs: writer.needs, steps: workflowSteps(writer.steps) },
    },
  };
}

function versionRegistry(
  nextRelease: string,
  additions: Record<string, { release: string; label: string }> = {},
): string {
  return JSON.stringify({
    latest: "0.20",
    next: "next",
    versions: {
      "0.20": { release: "0.20.1", label: "0.20" },
      ...additions,
      next: { release: nextRelease, label: "next" },
    },
  });
}

function writeVersionMetadata(
  write: (path: string, contents: string | Uint8Array) => void,
  version: string,
  npmTag: "beta" | "rc",
  changelogs: { root: string; docs: string },
  rootMetadata: Record<string, unknown> = {},
): void {
  write(
    "package.json",
    `${JSON.stringify({ name: "cssdoc", version, ...rootMetadata }, null, 2)}\n`,
  );
  write("docs/package.json", `${JSON.stringify({ name: "@cssdoc/docs", version }, null, 2)}\n`);
  write("CHANGELOG.md", changelogs.root);
  write("docs/CHANGELOG.md", changelogs.docs);
  write(
    "release-channel.json",
    `${JSON.stringify({ version, npmTag, nextVersion: version }, null, 2)}\n`,
  );
  write("servers/zed/Cargo.toml", `[package]\nname = "cssdoc-zed"\nversion = "${version}"\n`);
  write("servers/zed/extension.toml", `id = "cssdoc"\nversion = "${version}"\n`);
  write(
    "servers/zed/Cargo.lock",
    `version = 4\n\n[[package]]\nname = "cssdoc-zed"\nversion = "${version}"\n`,
  );
  write("servers/zed/src/lib.rs", `const VERSION: &str = "${version}";\n`);
}

function writeVscodeMetadata(
  write: (path: string, contents: string | Uint8Array) => void,
  extensionVersion: string,
  serverVersion: string,
  metadata: Record<string, unknown> = {},
): void {
  write(
    "servers/vscode/package.json",
    `${JSON.stringify(
      {
        name: "cssdoc-vscode",
        version: extensionVersion,
        cssdoc: { ...metadata, serverVersion },
      },
      null,
      2,
    )}\n`,
  );
}

function fixture() {
  const root = resolve(".test-tmp", `reconcile-${randomUUID()}`);
  mkdirSync(root, { recursive: true });
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const write = (path: string, contents: string | Uint8Array) => {
    const file = join(root, path);
    mkdirSync(resolve(file, ".."), { recursive: true });
    writeFileSync(file, contents);
  };
  const commit = (title: string) => {
    git("add", "-A");
    git("-c", "core.hooksPath=/dev/null", "commit", "-qm", title);
    return git("rev-parse", "HEAD");
  };
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@example.invalid");
  write("packages/core/src/index.ts", "export const value = 1;\n");
  writeVersionMetadata(write, "1.0.0-beta.2", "beta", {
    root: "# Changelog\n\n## v1.0.0-beta.2\n\nBase release.\n",
    docs: "# @cssdoc/docs\n\n## 1.0.0-beta.2\n\nBase release.\n",
  });
  writeVscodeMetadata(write, "1.0.1005", "1.0.0-beta.2");
  write(".changeset/old.md", "old\n");
  write(".changeset/changed.md", "old summary\n");
  write(".changeset/pre/changed.md", "old archived summary\n");
  write("docs/next/guide.md", "base preview\n");
  write("docs/.vitepress/versions/versions.jsonc", versionRegistry("1.0.0-beta.2"));
  const initial = commit("base");
  git("switch", "-qc", "release");
  write("packages/core/src/index.ts", "export const value = 2;\n");
  const hotfix = commit("hotfix");
  writeVersionMetadata(write, "1.0.0-rc.1", "rc", {
    root: "# Changelog\n\n## v1.0.0-rc.1\n\nRelease branch changes.\n\n## v1.0.0-beta.2\n\nBase release.\n",
    docs: "# @cssdoc/docs\n\n## 1.0.0-rc.1\n\nRelease branch changes.\n",
  });
  writeVscodeMetadata(write, "1.0.1006", "1.0.0-rc.1");
  rmSync(join(root, ".changeset/old.md"));
  rmSync(join(root, ".changeset/changed.md"));
  write(".changeset/pre/old.md", "old\n");
  write(".changeset/pre/changed.md", "released archived summary\n");
  write("docs/next/guide.md", "release preview\n");
  write("docs/releases/1.0.0-rc.1/index.md", "released docs\n");
  write(
    "docs/.vitepress/versions/versions.jsonc",
    versionRegistry("1.0.0-rc.1", { "0.21": { release: "0.21.0", label: "0.21" } }),
  );
  const release = commit("version");
  git("switch", "-q", "main");
  writeVersionMetadata(
    write,
    "1.0.0-rc.2",
    "rc",
    {
      root: "# Changelog\n\n## v1.0.0-rc.2\n\nMain release.\n\n## v1.0.0-beta.2\n\nBase release.\n",
      docs: "# @cssdoc/docs\n\n## 1.0.0-rc.2\n\nMain release.\n",
    },
    { mainOnly: true },
  );
  writeVscodeMetadata(write, "1.0.1007", "1.0.0-rc.2", { mainOnly: true });
  write(".changeset/new.md", "new note\n");
  write(".changeset/changed.md", "new summary\n");
  write(".changeset/pre/changed.md", "newer archived summary\n");
  write("docs/next/guide.md", "newer preview\n");
  write("docs/next/new.md", "new authoring\n");
  write(
    "docs/.vitepress/versions/versions.jsonc",
    versionRegistry("1.0.0-rc.2", {
      "0.22": { release: "0.22.0", label: "new main entry" },
    }),
  );
  const main = commit("new main");
  const result = { root, git, write, commit, initial, hotfix, release, main };
  return { ...result, versionMerge: release, recovery: false };
}

test("reconciles release bookkeeping and selected hotfix while preserving new notes and previews", () => {
  const f = fixture();
  try {
    const result = prepareReconciliation(
      f.root,
      f.main,
      f.hotfix,
      f.release,
      [
        {
          parent: f.initial,
          commit: f.hotfix,
          paths: ["packages/core/src/index.ts"],
        },
      ],
      join(f.root, ".artifact"),
    );
    const staged = (path: string) => f.git("show", `:${path}`);
    const registryContents = staged("docs/.vitepress/versions/versions.jsonc") + "\n";
    const registry = parseDocsVersions(registryContents);

    expect(
      execFileSync("vp", ["fmt", "--stdin-filepath", "docs/.vitepress/versions/versions.jsonc"], {
        input: registryContents,
        encoding: "utf8",
      }),
    ).toBe(registryContents);

    expect(staged("packages/core/src/index.ts")).toContain("value = 2");
    expect(staged("package.json")).toContain("1.0.0-rc.1");

    expect(JSON.parse(staged("package.json"))).toMatchObject({ mainOnly: true });
    expect(staged("docs/package.json")).toContain("1.0.0-rc.1");
    expect(JSON.parse(staged("servers/vscode/package.json"))).toMatchObject({
      version: "1.0.1006",
      cssdoc: { serverVersion: "1.0.0-rc.1", mainOnly: true },
    });
    expect(staged("docs/CHANGELOG.md")).toContain("1.0.0-rc.1");
    expect(staged("docs/CHANGELOG.md")).toContain("1.0.0-rc.2");

    const rootChangelog = staged("CHANGELOG.md");

    expect(rootChangelog).toContain("1.0.0-rc.1");
    expect(rootChangelog).toContain("1.0.0-rc.2");
    expect(rootChangelog.indexOf("1.0.0-rc.2")).toBeLessThan(rootChangelog.indexOf("1.0.0-rc.1"));
    expect(JSON.parse(staged("release-channel.json"))).toEqual({
      version: "1.0.0-rc.1",
      npmTag: "rc",
      nextVersion: "1.0.0-rc.1",
    });
    expect(staged("servers/zed/Cargo.toml")).toContain('version = "1.0.0-rc.1"');
    expect(staged("servers/zed/extension.toml")).toContain('version = "1.0.0-rc.1"');
    expect(staged("servers/zed/Cargo.lock")).toContain('version = "1.0.0-rc.1"');
    expect(staged("servers/zed/src/lib.rs")).toContain('VERSION: &str = "1.0.0-rc.1"');
    expect(staged(".changeset/changed.md")).toBe("new summary");
    expect(staged(".changeset/new.md")).toBe("new note");
    expect(staged(".changeset/pre/old.md")).toBe("old");
    expect(staged(".changeset/pre/changed.md")).toBe("newer archived summary");
    expect(f.git("ls-files", ".changeset/old.md")).toBe("");
    expect(staged("docs/next/guide.md")).toBe("newer preview");
    expect(staged("docs/next/new.md")).toBe("new authoring");
    expect(staged("docs/releases/1.0.0-rc.1/index.md")).toBe("released docs");
    expect(registry.versions.next.release).toBe("1.0.0-rc.2");
    expect(registry.versions["0.22"].label).toBe("new main entry");
    expect(registry.versions["0.21"].release).toBe("0.21.0");
    expect(result.tree).toBe(f.git("write-tree"));
    expect(readFileSync(join(f.root, ".artifact/sync.patch"), "utf8")).toContain("package.json");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test.each(["fresh", "authored"] as const)(
  "reconciles the first preview without overwriting %s main sources",
  (state) => {
    const f = fixture();
    try {
      f.git("switch", "-qc", "preview-base", f.initial);
      rmSync(join(f.root, "docs/next/guide.md"));
      f.write(
        "docs/.vitepress/versions/versions.jsonc",
        JSON.stringify({
          latest: "0.20",
          versions: { "0.20": { release: "0.20.1", label: "0.20" } },
        }),
      );
      const base = f.commit("without preview");
      f.git("switch", "-qc", "preview-release");
      f.write("docs/next/guide.md", "released preview\n");
      f.write("docs/.vitepress/versions/versions.jsonc", versionRegistry("1.1.0-beta.1"));
      const release = f.commit("first preview");
      f.git("switch", "-q", "preview-base");
      if (state === "authored") {
        f.write("docs/next/guide.md", "unpublished preview\n");
        f.commit("author preview");
      }
      const main = f.git("rev-parse", "HEAD");
      prepareReconciliation(f.root, main, base, release, [], join(f.root, ".artifact"));

      expect(f.git("show", ":docs/next/guide.md")).toBe(
        state === "fresh" ? "released preview" : "unpublished preview",
      );

      const registry = parseDocsVersions(f.git("show", ":docs/.vitepress/versions/versions.jsonc"));

      expect(registry.versions.next.release).toBe("1.1.0-beta.1");
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  },
);

test.each(["unchanged", "edited", "newer"] as const)(
  "stable source reconciliation retires only consumed previews: %s",
  (preview) => {
    const f = fixture();
    try {
      f.git("switch", "-q", "release");
      f.write("package.json", '{\n  "name": "cssdoc",\n  "version": "1.0.0"\n}\n');
      f.write("docs/stable/guide.md", "reusable stable sources\n");
      rmSync(join(f.root, "docs/next/guide.md"));
      f.write(
        "docs/.vitepress/versions/versions.jsonc",
        JSON.stringify({
          latest: "1.0",
          versions: {
            "0.20": { release: "0.20.1", label: "0.20" },
            "1.0": { release: "1.0.0", label: "1.0" },
          },
        }),
      );
      const release = f.commit("promote stable sources");
      f.git("switch", "-q", "main");
      f.write(
        "docs/next/guide.md",
        preview === "edited" ? "unpublished changes\n" : "base preview\n",
      );
      rmSync(join(f.root, "docs/next/new.md"));
      f.write(
        "docs/.vitepress/versions/versions.jsonc",
        versionRegistry(preview === "newer" ? "1.1.0-beta.1" : "1.0.0-beta.2"),
      );
      const main = f.commit("prepare main source state");
      prepareReconciliation(f.root, main, f.hotfix, release, [], join(f.root, ".artifact"));

      expect(f.git("show", ":docs/stable/guide.md")).toBe("reusable stable sources");
      expect(f.git("ls-files", "docs/next")).toBe(
        preview === "unchanged" ? "" : "docs/next/guide.md",
      );

      const source = preview === "unchanged" ? undefined : f.git("show", ":docs/next/guide.md");

      expect(source).toBe(
        preview === "unchanged"
          ? undefined
          : preview === "edited"
            ? "unpublished changes"
            : "base preview",
      );

      const registry = parseDocsVersions(f.git("show", ":docs/.vitepress/versions/versions.jsonc"));

      expect(registry.latest).toBe("1.0");
      expect(registry.next).toBe(preview === "newer" ? "next" : undefined);
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  },
);

test("fails closed on overlapping versioned docs output instead of discarding main changes", () => {
  const f = fixture();
  try {
    f.write("docs/releases/1.0.0-rc.1/index.md", "independent main release notes\n");
    const main = f.commit("edit versioned docs on main");

    expect(() =>
      prepareReconciliation(f.root, main, f.hotfix, f.release, [], join(f.root, ".artifact")),
    ).toThrow("conflicts require manual resolution");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("accepts a selected hotfix already present on main", () => {
  const f = fixture();
  try {
    f.write("packages/core/src/index.ts", "export const value = 2;\n");
    const main = f.commit("already applied hotfix");

    expect(() =>
      prepareReconciliation(
        f.root,
        main,
        f.hotfix,
        f.release,
        [{ parent: f.initial, commit: f.hotfix, paths: ["packages/core/src/index.ts"] }],
        join(f.root, ".artifact"),
      ),
    ).not.toThrow();
    expect(f.git("show", ":packages/core/src/index.ts")).toContain("value = 2");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("rejects unrelated source changes disguised as version bookkeeping", () => {
  const f = fixture();
  try {
    f.git("switch", "-q", "release");
    f.write("packages/core/src/index.ts", "export const value = 99;\n");
    const release = f.commit("unexpected version output");
    f.git("switch", "-q", "main");

    expect(() =>
      prepareReconciliation(f.root, f.main, f.hotfix, release, [], join(f.root, ".artifact")),
    ).toThrow("Unexpected version output");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("rejects non-version changes to Zed metadata", () => {
  const f = fixture();
  try {
    f.git("switch", "-q", "release");
    f.write(
      "servers/zed/Cargo.toml",
      `${readFileSync(join(f.root, "servers/zed/Cargo.toml"), "utf8")}description = "authored"\n`,
    );
    const release = f.commit("change Zed metadata");
    f.git("switch", "-q", "main");

    expect(() =>
      prepareReconciliation(f.root, f.main, f.hotfix, release, [], join(f.root, ".artifact")),
    ).toThrow("Unexpected non-version Zed metadata");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("rejects non-version changes to release-channel metadata", () => {
  const f = fixture();
  try {
    f.git("switch", "-q", "release");
    f.write(
      "release-channel.json",
      `${JSON.stringify({ ...JSON.parse(readFileSync(join(f.root, "release-channel.json"), "utf8")), description: "authored" }, null, 2)}\n`,
    );
    const release = f.commit("change release channel metadata");
    f.git("switch", "-q", "main");

    expect(() =>
      prepareReconciliation(f.root, f.main, f.hotfix, release, [], join(f.root, ".artifact")),
    ).toThrow("Unexpected non-version release channel change");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("requires the exact clean main checkout", () => {
  const f = fixture();
  try {
    expect(() =>
      prepareReconciliation(f.root, f.hotfix, f.hotfix, f.release, [], join(f.root, ".artifact")),
    ).toThrow("clean exact-main checkout");

    f.write("dirty.txt", "uncommitted\n");

    expect(() =>
      prepareReconciliation(f.root, f.main, f.hotfix, f.release, [], join(f.root, ".artifact")),
    ).toThrow("clean exact-main checkout");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("only carries explicitly selected source, tests, and approved tooling paths", () => {
  expect(
    hotfixSourcePaths(["packages/core/src/index.ts", ".changeset/hotfix.md", "docs/next/guide.md"]),
  ).toEqual(["packages/core/src/index.ts"]);
  expect(() =>
    hotfixSourcePaths(["packages/core/src/index.ts", ".github/workflows/ci.yml"]),
  ).toThrow("unsupported paths");
  expect(() => hotfixSourcePaths(["docs/next/guide.md"])).toThrow("no source changes");
  expect(
    hotfixSourcePaths([
      "scripts/release/repair.mts",
      "RELEASING.md",
      ".github/actions/pull-request-target.json",
    ]),
  ).toEqual([
    "scripts/release/repair.mts",
    "RELEASING.md",
    ".github/actions/pull-request-target.json",
  ]);
  expect(() => hotfixSourcePaths(["scripts/release/repair.mts", "package.json"])).toThrow(
    "unsupported paths",
  );
});

test("accepts only explicitly selected merged hotfix PRs in published ancestry", () => {
  const f = fixture();
  const originalPath = process.env.PATH;
  const bin = join(f.root, ".fake-hotfix");
  const response = join(f.root, ".hotfix-response");
  try {
    mkdirSync(bin);
    const executable = join(bin, "gh");
    writeFileSync(
      executable,
      `#!/usr/bin/env node
import { readFileSync } from "node:fs";
process.stdout.write(readFileSync(${JSON.stringify(response)}));
`,
    );
    chmodSync(executable, 0o755);
    process.env.PATH = `${bin}:${originalPath ?? ""}`;
    const pr = {
      number: 42,
      merged_at: "2026-01-01",
      merge_commit_sha: f.hotfix,
      user: { login: "contributor" },
      base: { ref: "release/1.0", sha: f.initial, repo },
      head: { ref: "hotfix", sha: f.hotfix, repo },
    };
    writeFileSync(response, JSON.stringify(pr));

    expect(selectedHotfixes(f.root, f.hotfix, "42", "release/1.0")).toEqual([
      { parent: f.initial, commit: f.hotfix, paths: ["packages/core/src/index.ts"] },
    ]);
    expect(() => selectedHotfixes(f.root, f.initial, "42", "release/1.0")).toThrow(
      "published release ancestry",
    );
    expect(() => selectedHotfixes(f.root, f.hotfix, "42,42", "release/1.0")).toThrow("Duplicate");
    expect(() => selectedHotfixes(f.root, f.hotfix, "42;43", "release/1.0")).toThrow(
      "comma-separated",
    );

    writeFileSync(response, JSON.stringify({ ...pr, base: { ...pr.base, ref: "main" } }));

    expect(() => selectedHotfixes(f.root, f.hotfix, "42", "release/1.0")).toThrow(
      "release-line merge",
    );

    writeFileSync(response, JSON.stringify({ ...pr, merged_at: null }));

    expect(() => selectedHotfixes(f.root, f.hotfix, "42", "release/1.0")).toThrow(
      "release-line merge",
    );

    writeFileSync(response, JSON.stringify({ ...pr, merge_commit_sha: "bad" }));

    expect(() => selectedHotfixes(f.root, f.hotfix, "42", "release/1.0")).toThrow(
      "release-line merge",
    );

    writeFileSync(response, JSON.stringify({ ...pr, number: 41 }));

    expect(() => selectedHotfixes(f.root, f.hotfix, "42", "release/1.0")).toThrow(
      "Wrong hotfix PR",
    );

    writeFileSync(
      response,
      JSON.stringify({ ...pr, head: { ...pr.head, repo: { full_name: "fork/repo" } } }),
    );

    expect(() => selectedHotfixes(f.root, f.hotfix, "42", "release/1.0")).toThrow(
      "release-line merge",
    );
  } finally {
    process.env.PATH = originalPath;
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("merges registry additions and never regresses a newer main preview", () => {
  const main = {
    latest: "0.20",
    next: "next",
    versions: {
      "0.20": { release: "0.20.1", label: "stable" },
      next: { release: "1.0.0-rc.2", label: "main" },
    },
  };
  const release = {
    latest: "1.0",
    next: "next",
    versions: {
      "1.0": { release: "1.0.0", label: "stable" },
      next: { release: "1.0.0-rc.1", label: "release" },
    },
  };
  const merged = mergeReleaseRegistry(main, release);

  expect(merged.latest).toBe("1.0");
  expect(merged.versions.next).toEqual(main.versions.next);
  expect(merged.versions["0.20"]).toEqual(main.versions["0.20"]);

  const updated = mergeReleaseRegistry(main, {
    ...release,
    versions: { ...release.versions, next: { release: "1.0.0-rc.3", label: "release" } },
  });

  expect(updated.versions.next).toEqual({ release: "1.0.0-rc.3", label: "main" });
  expect(() => mergeReleaseRegistry(main, { ...release, latest: "missing" })).toThrow(
    "missing version pointer",
  );
  expect(() => mergeReleaseRegistry(main, { ...release, next: "missing" })).toThrow(
    "missing version pointer",
  );

  const noPreview = { latest: "0.20", versions: { "0.20": main.versions["0.20"] } };

  expect(mergeReleaseRegistry(noPreview, noPreview).next).toBeUndefined();
});

test.each(["release/1.0", "release/2.3"])(
  "authenticates publication, reconciliation PR, and producer jobs on %s",
  (branch) => {
    const context = {
      GITHUB_REPOSITORY: repo.full_name,
      GITHUB_SHA: sha,
      GITHUB_REF: `refs/heads/${branch}`,
      GITHUB_EVENT_NAME: "workflow_dispatch" as const,
      GITHUB_RUN_ID: 123,
      GITHUB_RUN_ATTEMPT: 2,
      RELEASE_SOURCE: sha,
      RELEASE_ACTOR: "bot",
      GITHUB_WORKFLOW_REF: `${repo.full_name}/.github/workflows/release.yml@refs/heads/${branch}`,
    };
    const run = {
      id: 123,
      run_attempt: 2,
      path: ".github/workflows/release.yml",
      head_sha: sha,
      head_branch: branch,
      event: "workflow_dispatch",
      repository: repo,
      head_repository: repo,
      status: "in_progress",
      conclusion: null,
    };
    const jobs = [
      {
        jobs: [
          { name: "publish", status: "completed", conclusion: "success" },
          { name: "reconcile / sync-prepare", status: "completed", conclusion: "success" },
        ],
      },
    ];
    const event = {
      repository: repo,
      pull_request: {
        user: { login: "bot" },
        base: { ref: "main", sha, repo },
        head: { ref: `reconcile/${branch.replace("/", "-")}-123-2`, sha: head, repo },
      },
    };
    const identity = syncPrIdentity(event, "bot");

    expect(() => assertPublication(run, jobs, context)).not.toThrow();
    expect(assertSyncRun(run, jobs, identity)).toBe(sha);
    expect(() => assertPublication({ ...run, head_branch: "main" }, jobs, context)).toThrow(
      "exact active",
    );
    expect(() => assertPublication({ ...run, id: 124 }, jobs, context)).toThrow("exact active");
    expect(() => assertPublication({ ...run, event: "pull_request" }, jobs, context)).toThrow(
      "exact active",
    );
    expect(() => assertPublication(run, jobs, { ...context, GITHUB_SHA: head })).toThrow(
      "exact active",
    );
    expect(() => assertPublication(run, [{ jobs: [] }], context)).toThrow("successful npm");
    expect(() =>
      assertPublication(
        run,
        [{ jobs: [{ name: "publish", status: "completed", conclusion: "failure" }] }],
        context,
      ),
    ).toThrow("successful npm");
    expect(() => assertPublication({ ...run, status: "completed" }, jobs, context)).toThrow(
      "exact active",
    );
    expect(() => assertSyncRun(run, [{ jobs: [] }], identity)).toThrow("successful publish");
    expect(() => assertSyncRun({ ...run, head_branch: "main" }, jobs, identity)).toThrow(
      "authenticated release workflow",
    );
    expect(() => syncPrIdentity(event, "attacker")).toThrow("identity");

    const forged = structuredClone(event);
    forged.pull_request.head.ref = "ordinary";

    expect(() => syncPrIdentity(forged, "bot")).toThrow("identity");

    forged.pull_request.head.ref = event.pull_request.head.ref;
    forged.pull_request.base.ref = "release/1.0";

    expect(() => syncPrIdentity(forged, "bot")).toThrow("identity");
  },
);

type ReconciliationFixture = ReturnType<typeof fixture>;

function publicationRuns(f: ReconciliationFixture) {
  const publication = {
    id: 600,
    run_attempt: 1,
    path: ".github/workflows/release.yml",
    head_sha: f.release,
    head_branch: "release/1.0",
    event: "workflow_dispatch",
    repository: repo,
    head_repository: repo,
    status: f.recovery ? "completed" : "in_progress",
    conclusion: f.recovery ? "failure" : null,
  };
  return {
    publication,
    preparation: {
      ...publication,
      id: 123,
      run_attempt: 2,
      path: ".github/workflows/release-prepare.yml",
      head_sha: f.hotfix,
      head_branch: "release/1.0",
      event: "workflow_dispatch",
      repository: repo,
      head_repository: repo,
      status: "completed",
      conclusion: "success",
    },
    recovery: {
      ...publication,
      id: 601,
      path: ".github/workflows/release-sync.yml",
      head_sha: f.main,
      head_branch: "main",
      status: "in_progress",
      conclusion: null,
    },
  };
}

function fakePublicationApi(f: ReconciliationFixture, archive: string, headSha: string) {
  const bin = join(f.root, ".publication-bin");
  mkdirSync(bin);
  const jobs = [{ jobs: [{ name: "publish", status: "completed", conclusion: "success" }] }];
  const prepareJobs = [{ jobs: [{ name: "prepare", status: "completed", conclusion: "success" }] }];
  const pr = {
    number: 42,
    merged_at: "2026-01-01",
    merge_commit_sha: f.versionMerge ?? f.release,
    user: { login: "bot" },
    base: { ref: "release/1.0", sha: f.release, repo },
    head: { ref: "changeset-release/release-1.0-123-2", sha: headSha, repo },
  };
  const digest = `sha256:${createHash("sha256").update(readFileSync(archive)).digest("hex")}`;
  const artifacts = [
    {
      artifacts: [
        {
          id: 8,
          name: "version-candidate-2",
          expired: false,
          digest,
          workflow_run: { id: 123, head_sha: f.hotfix, head_branch: "release/1.0" },
        },
      ],
    },
  ];
  const responses = {
    ...publicationRuns(f),
    jobs,
    prepareJobs,
    prs: [[pr]],
    artifacts,
    main: { object: { sha: f.main } },
    release: { object: { sha: f.release } },
    latePull: {
      ...pr,
      number: 43,
      merge_commit_sha: f.release,
      head: { ...pr.head, ref: "fix/tooling" },
    },
  };
  const script = `#!/usr/bin/env node
import { readFileSync } from "node:fs";
const endpoint = process.argv[3];
const data = ${JSON.stringify(responses)};
if (endpoint.endsWith("/artifacts/8/zip")) process.stdout.write(readFileSync(${JSON.stringify(archive)}));
else if (endpoint.includes("/runs/601/")) console.log(JSON.stringify(data.recovery));
else if (endpoint.includes("/runs/600/") && endpoint.includes("/jobs?")) console.log(JSON.stringify(data.jobs));
else if (endpoint.includes("/runs/600/")) console.log(JSON.stringify(data.publication));
else if (endpoint.includes("/runs/123/") && endpoint.includes("/jobs?")) console.log(JSON.stringify(data.prepareJobs));
else if (endpoint.includes("/runs/123/") && endpoint.includes("/artifacts?")) console.log(JSON.stringify(data.artifacts));
else if (endpoint.includes("/runs/123/")) console.log(JSON.stringify(data.preparation));
else if (endpoint.includes("/pulls?")) console.log(JSON.stringify(data.prs));
else if (endpoint.endsWith("/pulls/43")) console.log(JSON.stringify(data.latePull));
else if (endpoint.endsWith("/heads/main")) console.log(JSON.stringify(data.main));
else if (endpoint.endsWith("/heads/release/1.0")) console.log(JSON.stringify(data.release));
else process.exit(1);
`;
  writeFileSync(join(bin, "gh"), script);
  chmodSync(join(bin, "gh"), 0o755);
  return bin;
}

function assertTamperedProofRejected(
  script: string,
  checkout: string,
  vars: NodeJS.ProcessEnv,
  replacement: string,
) {
  const proofPath = join(checkout, ".release-artifacts", "sync-proof", "event.json");
  const proof = readFileSync(proofPath, "utf8");
  const tampered = record(JSON.parse(proof));
  const pullRequest = record(tampered.pull_request);
  record(pullRequest.base).sha = replacement;
  writeFileSync(proofPath, JSON.stringify(tampered));
  const rejected = spawnSync(process.execPath, [script, "prepare"], {
    cwd: checkout,
    env: vars,
    encoding: "utf8",
  });

  expect(rejected.status).not.toBe(0);
  expect(rejected.stderr).toContain("Version proof source changed.");

  writeFileSync(proofPath, proof);
}

function versionArtifact(f: ReconciliationFixture, outside: string) {
  const tree = f.git("rev-parse", `${f.versionMerge}^{tree}`);
  const headSha = f.git("commit-tree", tree, "-p", f.hotfix, "-m", "generated version head");
  f.git("update-ref", "refs/heads/generated-head", headSha);
  const patch = execFileSync("git", ["diff", "--binary", "--full-index", f.hotfix, headSha], {
    cwd: f.root,
  });
  const artifact = join(outside, "version-artifact");
  mkdirSync(artifact);
  writeFileSync(join(artifact, "version.patch"), patch);
  writeFileSync(
    join(artifact, "version.json"),
    JSON.stringify({
      source: f.hotfix,
      mode: "rc",
      tree,
      patchSha256: createHash("sha256").update(patch).digest("hex"),
    }),
  );
  const zip = join(outside, "version.zip");
  execFileSync("zip", [
    "-q",
    "-j",
    zip,
    join(artifact, "version.json"),
    join(artifact, "version.patch"),
  ]);
  return { zip, headSha };
}

function lateReleaseFix(f: ReconciliationFixture, mode: string): void {
  if (mode === "version-merge") return;
  f.git("switch", "-q", "release");
  f.write("scripts/repair.mts", "export const repaired = true;\n");
  if (mode === "unproven-version") {
    f.write("package.json", JSON.stringify({ name: "fixture", version: "1.0.0-rc.2" }) + "\n");
  }
  f.release = f.commit("post-version tooling repair");
  f.git("switch", "-q", "main");
}

function assertRecoveryCallerFailures(checkout: string, vars: NodeJS.ProcessEnv): void {
  const originalPath = process.env.PATH;
  try {
    process.env.PATH = vars.PATH;
    for (const change of [{ GITHUB_SHA: sha }, { GITHUB_RUN_ATTEMPT: "2" }]) {
      expect(() => authorizeSync(checkout, { ...vars, ...change })).toThrow("exact active main");
    }

    expect(() => authorizeSync(checkout, { ...vars, PUBLICATION_RUN_ATTEMPT: "2" })).toThrow(
      "exact completed",
    );
  } finally {
    process.env.PATH = originalPath;
  }
}

function assertUnprovenVersionRejected(
  script: string,
  checkout: string,
  vars: NodeJS.ProcessEnv,
): void {
  expect(() =>
    execFileSync(process.execPath, [script, "authorize"], {
      cwd: checkout,
      env: vars,
      stdio: "pipe",
    }),
  ).toThrow("one associated merged version PR");
}

test.each(["version-merge", "post-version-hotfix", "recovery", "unproven-version"])(
  "authorization and preparation CLI reject tampered proof and prepare verified output: %s",
  (mode) => {
    const f = fixture();
    const originalPath = process.env.PATH;
    const outside = resolve(".test-tmp", `sync-caller-${randomUUID()}`);
    const checkout = join(outside, "release");
    try {
      mkdirSync(outside, { recursive: true });
      f.versionMerge = f.release;
      f.recovery = mode === "recovery";
      lateReleaseFix(f, mode);
      const { zip, headSha } = versionArtifact(f, outside);
      f.git("clone", "-q", f.root, checkout);
      const gitAt = (root: string, ...args: string[]) =>
        execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
      gitAt(checkout, "switch", "-q", "release");
      for (const [directory, ref] of [
        ["proof-base", f.hotfix],
        ["proof-head", headSha],
        ["main-work", f.main],
      ]) {
        gitAt(checkout, "clone", "-q", f.root, join(checkout, directory));
        gitAt(join(checkout, directory), "switch", "-q", "--detach", ref);
      }
      const vars = {
        ...process.env,
        PATH: `${fakePublicationApi(f, zip, headSha)}:${originalPath ?? ""}`,
        GITHUB_REPOSITORY: repo.full_name,
        GITHUB_SHA: f.release,
        GITHUB_REF: "refs/heads/release/1.0",
        GITHUB_EVENT_NAME: "workflow_dispatch",
        GITHUB_RUN_ID: "600",
        GITHUB_RUN_ATTEMPT: "1",
        RELEASE_SOURCE: f.release,
        RELEASE_ACTOR: "bot",
        GITHUB_WORKFLOW_REF: `${repo.full_name}/.github/workflows/release.yml@refs/heads/release/1.0`,
        GITHUB_OUTPUT: join(outside, "output"),
        HOTFIX_PRS: mode === "version-merge" ? "" : "43",
        PUBLICATION_RUN_ID: "",
        PUBLICATION_RUN_ATTEMPT: "",
        ...(f.recovery && {
          GITHUB_SHA: f.main,
          GITHUB_REF: "refs/heads/main",
          GITHUB_RUN_ID: "601",
          GITHUB_WORKFLOW_REF: `${repo.full_name}/.github/workflows/release-sync.yml@refs/heads/main`,
          RELEASE_BRANCH: "release/1.0",
          PUBLICATION_RUN_ID: "600",
          PUBLICATION_RUN_ATTEMPT: "1",
        }),
      };
      const script = resolve("scripts/release/sync-authorization.mts");
      if (mode === "unproven-version") {
        assertUnprovenVersionRejected(script, checkout, vars);

        return;
      }
      if (f.recovery) assertRecoveryCallerFailures(checkout, vars);
      execFileSync(process.execPath, [script, "authorize"], { cwd: checkout, env: vars });
      assertTamperedProofRejected(script, checkout, vars, f.initial);
      execFileSync(process.execPath, [script, "prepare"], { cwd: checkout, env: vars });
      const output = readFileSync(join(outside, "output"), "utf8");

      expect(output).toContain(`base=${f.hotfix}\nhead=${headSha}\n`);
      expect(output).toContain(`main=${f.main}\n`);
      expect(
        readFileSync(join(checkout, ".release-artifacts/sync-candidate/sync.patch"), "utf8"),
      ).toContain("package.json");
      expect(() =>
        authorizeSync(checkout, { ...vars, GITHUB_REF: "refs/heads/not-release" }),
      ).toThrow("GITHUB_REF");
    } finally {
      process.env.PATH = originalPath;
      rmSync(f.root, { recursive: true, force: true });
      rmSync(outside, { recursive: true, force: true });
    }
  },
);

test("separates read-only reconciliation preparation from PAT writer", () => {
  const workflow = syncWorkflow(
    parse(
      readFileSync(new URL("../../.github/workflows/release-sync.yml", import.meta.url), "utf8"),
    ),
  );

  expect(Object.keys(workflow.on)).toEqual(["workflow_dispatch", "workflow_call"]);
  expect(workflow.permissions).toEqual({ contents: "read", actions: "read" });
  expect(workflow.jobs.writer.needs).toBe("prepare");
  expect(JSON.stringify(workflow.jobs.prepare)).not.toContain("RELEASE_TOKEN");
  expect(JSON.stringify(workflow.jobs.writer)).toContain("secrets.RELEASE_TOKEN");

  const prepareSteps = workflow.jobs.prepare.steps;

  expect(
    prepareSteps.some(
      (step) =>
        step.run === "node ../scripts/release/sync-authorization.mts authorize" &&
        step["working-directory"] === "release-work",
    ),
  ).toBe(true);
  expect(
    prepareSteps.some(
      (step) =>
        step.run === "node ../scripts/release/sync-authorization.mts prepare" &&
        step["working-directory"] === "release-work",
    ),
  ).toBe(true);

  const writerSteps = workflow.jobs.writer.steps;
  const setup = writerSteps.findIndex(
    (step) => typeof step.uses === "string" && step.uses.includes("setup-vp"),
  );
  const download = writerSteps.findIndex(
    (step) => typeof step.uses === "string" && step.uses.includes("download-artifact"),
  );
  const write = writerSteps.findIndex(
    (step) => typeof step.run === "string" && step.run.includes("vp run release:write-sync-pr"),
  );

  expect(setup).toBeGreaterThan(0);
  expect(record(writerSteps[0].with).ref).toBe("${{ needs.prepare.outputs.main }}");
  expect(setup).toBeLessThan(download);
  expect(download).toBeLessThan(write);
  expect(record(writerSteps[setup].with)["run-install"]).toContain("--ignore-scripts");
  expect(writerSteps[setup].env).toBeUndefined();
  expect(JSON.stringify(workflow.jobs.writer)).not.toContain("vp run release:sync-prepare");
});

test("dispatches reconciliation with the exact publication identity and hotfix selection", () => {
  const workflow = record(
    parse(readFileSync(new URL("../../.github/workflows/release.yml", import.meta.url), "utf8")),
  );
  const job = record(record(workflow.jobs).reconcile);
  const steps = workflowSteps(job.steps);
  const script = steps[0].run;
  if (typeof script !== "string") throw new TypeError("Missing reconciliation dispatch script.");
  const originalPath = process.env.PATH;
  if (!originalPath) throw new Error("PATH is required for the dispatch test.");
  const root = resolve(".test-tmp", `sync-dispatch-${randomUUID()}`);
  const bin = join(root, "bin");
  const calls = join(root, "calls.json");
  mkdirSync(bin, { recursive: true });
  writeFileSync(
    join(bin, "gh"),
    `#!/usr/bin/env node\nimport { writeFileSync } from "node:fs";\nwriteFileSync(process.env.CALLS, JSON.stringify(process.argv.slice(2)));\n`,
    { mode: 0o755 },
  );
  try {
    expect(job.needs).toBe("publish");
    expect(job.permissions).toEqual({ contents: "read", actions: "write" });
    expect(JSON.stringify(job)).not.toContain("secrets.RELEASE_TOKEN");

    const result = spawnSync("bash", ["-e", "-c", script], {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${bin}:${originalPath}`,
        CALLS: calls,
        GITHUB_REPOSITORY: repo.full_name,
        GITHUB_REF_NAME: "release/1.0",
        GITHUB_RUN_ID: "123",
        GITHUB_RUN_ATTEMPT: "2",
        RELEASE_SOURCE: sha,
        HOTFIX_PRS: "12,13;echo not-a-command",
      },
    });

    expect(result.status).toBe(0);
    expect(JSON.parse(readFileSync(calls, "utf8"))).toEqual([
      "workflow",
      "run",
      "release-sync.yml",
      "--repo",
      repo.full_name,
      "--ref",
      "main",
      "-f",
      `source-sha=${sha}`,
      "-f",
      "branch=release/1.0",
      "-f",
      "publication-run-id=123",
      "-f",
      "publication-run-attempt=2",
      "-f",
      "hotfix-prs=12,13;echo not-a-command",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test.each([
  { statuses: "in_progress,waiting,completed", id: "123", attempt: "2", success: true, calls: 3 },
  { statuses: "completed", id: "123", attempt: "2", success: true, calls: 1 },
  { statuses: "unknown", id: "123", attempt: "2", success: false, calls: 1 },
  { statuses: "error", id: "123", attempt: "2", success: false, calls: 1 },
  { statuses: "in_progress", id: "123", attempt: "2", success: false, calls: 1, timeout: true },
  { statuses: "completed", id: "../123", attempt: "2", success: false, calls: 0 },
  { statuses: "completed", id: "123", attempt: "0", success: false, calls: 0 },
])(
  "waits safely for a completed publication: %j",
  ({ statuses, id, attempt, success, calls: expectedCalls, timeout }) => {
    const workflow = syncWorkflow(
      parse(
        readFileSync(new URL("../../.github/workflows/release-sync.yml", import.meta.url), "utf8"),
      ),
    );
    const step = workflow.jobs.prepare.steps.find(
      (item) => item.name === "Wait for the publication attempt to finish",
    );
    if (!step || typeof step.run !== "string") throw new Error("Missing publication wait script.");
    const root = resolve(".test-tmp", `sync-wait-${randomUUID()}`);
    const bin = join(root, "bin");
    const calls = join(root, "calls");
    const originalPath = process.env.PATH;
    if (!originalPath) throw new Error("PATH is required for the wait test.");
    mkdirSync(bin, { recursive: true });
    writeFileSync(
      join(bin, "gh"),
      `#!/usr/bin/env node
import { appendFileSync, existsSync, readFileSync } from "node:fs";
const count = existsSync(process.env.CALLS) ? readFileSync(process.env.CALLS, "utf8").length : 0;
appendFileSync(process.env.CALLS, ".");
const statuses = process.env.STATUSES.split(",");
if (statuses[0] === "error") process.exit(1);
if (process.argv[2] !== "api" || process.argv[3] !== \`repos/\${process.env.GITHUB_REPOSITORY}/actions/runs/\${process.env.PUBLICATION_RUN_ID}/attempts/\${process.env.PUBLICATION_RUN_ATTEMPT}\`) process.exit(2);
console.log(statuses[Math.min(count, statuses.length - 1)]);
`,
      { mode: 0o755 },
    );
    writeFileSync(join(bin, "sleep"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
    if (timeout) writeFileSync(join(bin, "seq"), "#!/bin/sh\necho 720\n", { mode: 0o755 });
    try {
      expect(step.if).toContain("github.workflow_ref");

      const result = spawnSync("bash", ["-e", "-c", step.run], {
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${bin}:${originalPath}`,
          CALLS: calls,
          STATUSES: statuses,
          GITHUB_REPOSITORY: repo.full_name,
          PUBLICATION_RUN_ID: id,
          PUBLICATION_RUN_ATTEMPT: attempt,
        },
      });

      expect(result.status === 0).toBe(success);
      expect(existsSync(calls) ? readFileSync(calls, "utf8").length : 0).toBe(expectedCalls);
      expect(result.stdout.includes("Publication did not finish within one hour.")).toBe(
        Boolean(timeout),
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  },
);

function fakeGitHub(f: ReconciliationFixture, protection: unknown): string {
  const bin = join(f.root, ".fake-bin");
  mkdirSync(bin);
  const script = `#!/usr/bin/env node
import { appendFileSync } from "node:fs";
const args = process.argv.slice(2);
appendFileSync(${JSON.stringify(join(f.root, ".fake-gh.log"))}, args.join(" ") + "\\n");
const endpoint = args[1];
if (args[0] === "api" && endpoint === "user") console.log(JSON.stringify({login:"bot"}));
else if (args[0] === "api" && endpoint.endsWith("/protection")) console.log(${JSON.stringify(JSON.stringify(protection))});
else if (args[0] === "api" && endpoint.includes("/rules/branches/")) console.log(JSON.stringify([[]]));
else if (args[0] === "api" && endpoint.endsWith("/heads/main")) console.log(JSON.stringify({object:{sha:${JSON.stringify(f.main)}}}));
else if (args[0] === "api" && endpoint.endsWith("/heads/release/1.0")) console.log(JSON.stringify({object:{sha:${JSON.stringify(f.release)}}}));
else if (args[0] === "api") console.log(JSON.stringify({allow_auto_merge:true}));
else if (args[0] === "pr" && args[1] === "create") console.log("https://github.com/thedannywahl/cssdoc/pull/42");
else if (args[0] === "pr" && args[1] === "view") console.log(JSON.stringify({
  author:{login:"bot"}, headRepository:{nameWithOwner:"thedannywahl/cssdoc"},
  headRefName:"reconcile/release-1.0-123-2", baseRefName:"main"
}));
`;
  writeFileSync(join(bin, "gh"), script);
  chmodSync(join(bin, "gh"), 0o755);
  return bin;
}

function fakeSyncProofGitHub(
  f: ReconciliationFixture,
  archive: string,
  overrides: {
    artifact?: Record<string, unknown>;
    publication?: Record<string, unknown>;
  } = {},
): string {
  const bin = join(f.root, ".proof-bin");
  mkdirSync(bin, { recursive: true });
  const digest = `sha256:${createHash("sha256").update(readFileSync(archive)).digest("hex")}`;
  const run = {
    id: 123,
    run_attempt: 2,
    path: f.recovery ? ".github/workflows/release-sync.yml" : ".github/workflows/release.yml",
    head_sha: f.recovery ? f.main : f.release,
    head_branch: f.recovery ? "main" : "release/1.0",
    event: "workflow_dispatch",
    repository: repo,
    head_repository: repo,
    status: "in_progress",
    conclusion: null,
  };
  const jobs = [
    {
      jobs: f.recovery
        ? [{ name: "sync-prepare", status: "completed", conclusion: "success" }]
        : [
            { name: "publish", status: "completed", conclusion: "success" },
            { name: "reconcile / sync-prepare", status: "completed", conclusion: "success" },
          ],
    },
  ];
  const artifacts = [
    {
      artifacts: [
        {
          id: 8,
          name: "version-candidate-2",
          expired: false,
          digest,
          workflow_run: {
            id: 123,
            head_sha: run.head_sha,
            head_branch: run.head_branch,
            ...overrides.artifact,
          },
        },
      ],
    },
  ];
  const script = `#!/usr/bin/env node
import { readFileSync } from "node:fs";
const endpoint = process.argv[3];
if (endpoint.endsWith("/artifacts/8/zip")) process.stdout.write(readFileSync(${JSON.stringify(archive)}));
else if (endpoint.includes("/runs/600/") && endpoint.includes("/jobs?")) console.log(JSON.stringify([{jobs:[{name:"publish",status:"completed",conclusion:"success"}]}]));
else if (endpoint.includes("/runs/600/")) console.log(${JSON.stringify(JSON.stringify({ ...publicationRuns(f).publication, ...overrides.publication }))});
else if (endpoint.includes("/jobs?")) process.stdout.write(${JSON.stringify(JSON.stringify(jobs))});
else if (endpoint.includes("/artifacts?")) process.stdout.write(${JSON.stringify(JSON.stringify(artifacts))});
else process.stdout.write(${JSON.stringify(JSON.stringify(run))});
`;
  writeFileSync(join(bin, "gh"), script);
  chmodSync(join(bin, "gh"), 0o755);
  return bin;
}

function assertRecoveryArtifactFailures(
  f: ReconciliationFixture,
  outside: string,
  candidate: string,
  event: unknown,
): void {
  const path = join(outside, "artifact/sync.json");
  const original = record(JSON.parse(readFileSync(path, "utf8")));
  const publication = record(original.publication);
  const cases: Array<{
    metadata?: Record<string, unknown>;
    artifact?: Record<string, unknown>;
    publication?: Record<string, unknown>;
    error: string;
  }> = [
    { metadata: { publication: undefined }, error: "lacks exact" },
    { metadata: { publication: { ...publication, source: sha } }, error: "lacks exact" },
    { metadata: { publication: { ...publication, branch: "release/2.3" } }, error: "lacks exact" },
    { metadata: { publication: { ...publication, completed: false } }, error: "lacks exact" },
    { artifact: { head_sha: f.release }, error: "different CI source" },
    { artifact: { head_branch: "release/1.0" }, error: "different CI source" },
    { publication: { head_sha: sha }, error: "exact completed" },
  ];
  for (const [index, bad] of cases.entries()) {
    const root = join(outside, `negative-${index}`);
    f.git("clone", "-q", "--branch", "main", f.root, root);
    writeFileSync(path, JSON.stringify({ ...original, ...bad.metadata }));
    const archive = join(outside, "artifact.zip");
    execFileSync("zip", ["-q", "-j", archive, path]);
    process.env.PATH = `${fakeSyncProofGitHub(f, archive, bad)}:${process.env.PATH ?? ""}`;

    expect(() => checkSyncPr(root, candidate, event, "bot")).toThrow(bad.error);
  }
}

test.each([false, true])(
  "reconciliation exemption verifies exact server artifact and tree (recovery=%s)",
  (recovery) => {
    const f = fixture();
    f.recovery = recovery;
    const originalPath = process.env.PATH;
    const outside = resolve(".test-tmp", `sync-proof-${randomUUID()}`);
    const trusted = join(outside, "trusted");
    const candidate = join(outside, "candidate");
    try {
      mkdirSync(outside, { recursive: true });
      f.git("clone", "-q", f.root, trusted);
      const result = prepareReconciliation(
        f.root,
        f.main,
        f.hotfix,
        f.release,
        [],
        join(outside, "artifact"),
        recovery
          ? {
              versionMerge: f.release,
              publication: {
                source: f.release,
                branch: "release/1.0",
                runId: 600,
                runAttempt: 1,
                completed: true,
              },
            }
          : undefined,
      );
      execFileSync("zip", [
        "-q",
        "-j",
        join(outside, "artifact.zip"),
        join(outside, "artifact/sync.json"),
        join(outside, "artifact/sync.patch"),
      ]);
      f.git("switch", "-c", "reconcile/release-1.0-123-2");
      f.git("-c", "core.hooksPath=/dev/null", "commit", "-qm", "reconcile");
      const commit = f.git("rev-parse", "HEAD");
      f.git("clone", "-q", f.root, candidate);
      const event = {
        repository: repo,
        pull_request: {
          user: { login: "bot" },
          base: { ref: "main", sha: f.main, repo },
          head: { ref: "reconcile/release-1.0-123-2", sha: commit, repo },
        },
      };
      process.env.PATH = `${fakeSyncProofGitHub(f, join(outside, "artifact.zip"))}:${originalPath ?? ""}`;

      expect(() => checkSyncPr(trusted, candidate, event, "bot")).not.toThrow();
      expect(execFileSync("git", ["write-tree"], { cwd: trusted, encoding: "utf8" }).trim()).toBe(
        result.tree,
      );
      expect(() => checkSyncPr(trusted, candidate, event, "attacker")).toThrow("identity");

      const forged = structuredClone(event);
      forged.pull_request.head.sha = f.main;

      expect(() => checkSyncPr(trusted, candidate, forged, "bot")).toThrow(
        "exact current main base",
      );

      if (recovery) assertRecoveryArtifactFailures(f, outside, candidate, event);
    } finally {
      process.env.PATH = originalPath;
      rmSync(f.root, { recursive: true, force: true });
      rmSync(outside, { recursive: true, force: true });
    }
  },
);

function assertSyncWriterFailures(
  writer: string,
  input: Parameters<typeof writeReconciliationPr>[1],
): void {
  for (const bad of [
    { ...input, repository: "attacker/repo" },
    { ...input, actor: "" },
    { ...input, main: "wrong" },
    { ...input, release: "wrong" },
    { ...input, runId: "0" },
    { ...input, attempt: "0" },
  ]) {
    expect(() => writeReconciliationPr(writer, bad)).toThrow("valid reconciliation source");
  }

  expect(() => writeReconciliationPr(writer, { ...input, actor: "attacker" })).toThrow(
    "doesn't identify",
  );
  expect(() => writeReconciliationPr(writer, { ...input, release: sha })).toThrow("advanced");
  expect(() => writeReconciliationPr(writer, { ...input, tree: head })).toThrow("candidate source");

  const unexpected = join(input.directory, "unexpected");
  writeFileSync(unexpected, "unexpected");

  expect(() => writeReconciliationPr(writer, input)).toThrow("inventory");

  rmSync(unexpected);

  const patchPath = join(input.directory, "sync.patch");
  const patch = readFileSync(patchPath);
  writeFileSync(patchPath, Buffer.from("forged"));

  expect(() => writeReconciliationPr(writer, input)).toThrow("checksum");

  writeFileSync(patchPath, patch);
}

test.each(["refs/heads/release/1.0", "refs/heads/main"])(
  "writer opens a protected source-bound PR without executing its contents (caller=%s)",
  (ref) => {
    const f = fixture();
    const originalPath = process.env.PATH;
    const outside = resolve(".test-tmp", `reconcile-writer-${randomUUID()}`);
    const origin = join(outside, "origin.git");
    const runner = join(outside, "runner");
    const writer = join(runner, "main-work");
    try {
      mkdirSync(outside, { recursive: true });
      mkdirSync(runner);
      f.git("clone", "-q", "--bare", f.root, origin);
      f.git("clone", "-q", origin, writer);
      const result = prepareReconciliation(
        f.root,
        f.main,
        f.hotfix,
        f.release,
        [
          {
            parent: f.initial,
            commit: f.hotfix,
            paths: ["packages/core/src/index.ts"],
          },
        ],
        join(f.root, ".artifact"),
      );
      const protection = {
        required_status_checks: { strict: true, contexts: ["ci-gate", "changeset-gate"] },
        required_pull_request_reviews: { required_approving_review_count: 0 },
        enforce_admins: { enabled: true },
        allow_force_pushes: { enabled: false },
        allow_deletions: { enabled: false },
      };
      process.env.PATH = `${fakeGitHub(f, protection)}:${originalPath ?? ""}`;
      const input = {
        repository: repo.full_name,
        branch: "release/1.0",
        actor: "bot",
        main: f.main,
        release: f.release,
        runId: "123",
        attempt: "2",
        tree: result.tree,
        hash: result.hash,
        directory: join(f.root, ".artifact"),
      };

      assertSyncWriterFailures(writer, input);

      expect(readFileSync(join(f.root, ".fake-gh.log"), "utf8")).not.toContain("pr merge");

      execFileSync(process.execPath, [resolve("scripts/release/write-reconciliation-pr.mts")], {
        cwd: runner,
        env: {
          ...process.env,
          GITHUB_REPOSITORY: input.repository,
          GITHUB_REF: ref,
          RELEASE_BRANCH: ref === "refs/heads/main" ? "release/1.0" : "",
          RELEASE_ACTOR: input.actor,
          SYNC_MAIN: input.main,
          RELEASE_SOURCE: input.release,
          GITHUB_RUN_ID: input.runId,
          GITHUB_RUN_ATTEMPT: input.attempt,
          SYNC_TREE: input.tree,
          SYNC_HASH: input.hash,
          SYNC_DIRECTORY: input.directory,
        },
      });

      expect(
        f.git("--git-dir", origin, "rev-parse", "refs/heads/reconcile/release-1.0-123-2^{tree}"),
      ).toBe(result.tree);
      expect(readFileSync(join(f.root, ".fake-gh.log"), "utf8")).toContain(
        "pr merge https://github.com/thedannywahl/cssdoc/pull/42 --repo thedannywahl/cssdoc --auto --squash",
      );

      const retry = join(outside, "retry");
      f.git("clone", "-q", origin, retry);

      expect(() => writeReconciliationPr(retry, input)).toThrow("already exists");
    } finally {
      process.env.PATH = originalPath;
      rmSync(f.root, { recursive: true, force: true });
      rmSync(outside, { recursive: true, force: true });
    }
  },
);
