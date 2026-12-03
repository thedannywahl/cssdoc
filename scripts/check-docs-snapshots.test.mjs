import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { checkDocsSnapshots } from "./check-docs-snapshots.mts";

function git(root, ...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function commit(root, subject) {
  git(root, "add", "-A");
  git(
    root,
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "-qm",
    subject,
  );
  return git(root, "rev-parse", "HEAD");
}

test("allows snapshots and the byte-identical current-tree move, but rejects ordinary edits", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-gate-"));
  try {
    git(root, "init", "-q");
    mkdirSync(join(root, "docs/src"), { recursive: true });
    writeFileSync(join(root, "docs/src/index.md"), "original\n");
    const base = commit(root, "chore: initial");
    renameSync(join(root, "docs/src"), join(root, "docs/current"));
    commit(root, "refactor(docs): rename current release tree");
    expect(() => checkDocsSnapshots(root, base)).not.toThrow();

    writeFileSync(join(root, "docs/current/index.md"), "snapshot\n");
    expect(() => checkDocsSnapshots(root, base)).toThrow("Commit or remove changes");
    commit(root, "docs(snapshot): refresh current");
    expect(() => checkDocsSnapshots(root, base)).not.toThrow();

    writeFileSync(join(root, "docs/current/index.md"), "manual edit\n");
    commit(root, "docs: edit current");
    expect(() => checkDocsSnapshots(root, base)).toThrow("outside a snapshot commit");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("doesn't treat an altered move as the original migration", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-move-"));
  try {
    git(root, "init", "-q");
    mkdirSync(join(root, "docs/src"), { recursive: true });
    writeFileSync(join(root, "docs/src/index.md"), "original\n");
    const base = commit(root, "chore: initial");
    renameSync(join(root, "docs/src"), join(root, "docs/current"));
    writeFileSync(join(root, "docs/current/index.md"), "changed\n");
    commit(root, "refactor(docs): rename current release tree");
    expect(() => checkDocsSnapshots(root, base)).toThrow("outside a snapshot commit");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

function withMerge(altered, check) {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-merge-"));
  try {
    git(root, "init", "-q");
    git(root, "config", "user.name", "Test");
    git(root, "config", "user.email", "test@example.invalid");
    mkdirSync(join(root, "docs/current"), { recursive: true });
    writeFileSync(join(root, "docs/current/index.md"), "original\n");
    const base = commit(root, "chore: initial");
    const branch = git(root, "branch", "--show-current");
    git(root, "switch", "-qc", "snapshot");
    writeFileSync(join(root, "docs/current/index.md"), "snapshot\n");
    commit(root, "docs(snapshot): refresh current");
    git(root, "switch", "-q", branch);
    writeFileSync(join(root, "other.txt"), "unrelated\n");
    commit(root, "chore: unrelated");
    git(root, "merge", "--no-commit", "--no-ff", "snapshot");
    if (altered) writeFileSync(join(root, "docs/current/index.md"), "merge edit\n");
    commit(root, "chore: merge snapshot");
    check(() => checkDocsSnapshots(root, base));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("allows a merge that selects a parent's snapshot", () => {
  withMerge(false, (check) => expect(check).not.toThrow());
});

test("rejects manual edits introduced in a merge", () => {
  withMerge(true, (check) => expect(check).toThrow("outside a snapshot commit"));
});
