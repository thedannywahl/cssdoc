import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { checkDocsSnapshots } from "./check-docs-snapshots.mts";
import { writeSnapshotProvenance } from "./docs-snapshot-hash.mts";

const directories = [];

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function git(root, ...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function commit(root, subject) {
  git(root, "add", "-A");
  git(root, "commit", "-qm", subject);
  return git(root, "rev-parse", "HEAD");
}

/** A repository whose current docs carry valid provenance. */
function repository() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-gate-"));
  directories.push(root);
  git(root, "init", "-q");
  git(root, "config", "user.name", "Test");
  git(root, "config", "user.email", "test@example.invalid");
  const current = join(root, "docs/current");
  mkdirSync(join(current, "guide"), { recursive: true });
  writeFileSync(join(current, "index.md"), "original\n");
  writeFileSync(join(current, "guide/intro.md"), "intro\n");
  writeSnapshotProvenance(current, "source-1");
  const base = commit(root, "chore(release): v1.0.0");
  return { root, current, base };
}

test("accepts generated snapshots and rejects uncommitted or hand edits", () => {
  const { root, current, base } = repository();

  expect(() => checkDocsSnapshots(root, base)).not.toThrow();

  writeFileSync(join(current, "index.md"), "snapshot\n");

  expect(() => checkDocsSnapshots(root, base)).toThrow("Commit or remove changes");

  // A snapshot-style subject no longer exempts an edit that skipped the generator.
  commit(root, "docs(snapshot): refresh current");

  expect(() => checkDocsSnapshots(root, base)).toThrow("don't match the snapshot recorded");
});

test("accepts a squash-style change with a matching hash under any subject", () => {
  const { root, current, base } = repository();
  writeFileSync(join(current, "index.md"), "refreshed\n");
  writeFileSync(join(current, "guide/new.md"), "new page\n");
  writeSnapshotProvenance(current, "source-2");
  writeFileSync(join(root, "other.txt"), "unrelated\n");
  commit(root, "feat: squash of several commits (#12)");

  expect(() => checkDocsSnapshots(root, base)).not.toThrow();
});

test("accepts a revert of a snapshot and checks a tree without walking history", () => {
  const { root, current, base } = repository();
  writeFileSync(join(current, "index.md"), "refreshed\n");
  writeSnapshotProvenance(current, "source-2");
  const snapshot = commit(root, "docs(snapshot): refresh current");
  git(root, "revert", "--no-edit", snapshot);

  expect(() => checkDocsSnapshots(root, base)).not.toThrow();
  // A force-pushed or unknown base doesn't matter once provenance exists.
  expect(() => checkDocsSnapshots(root, "0".repeat(40))).not.toThrow();
  expect(() => checkDocsSnapshots(root, base, snapshot)).not.toThrow();
});

test("rejects edits that also alter or remove the provenance record", () => {
  const { root, current, base } = repository();
  writeFileSync(join(current, "snapshot/provenance.json"), '{"source":"x","hash":"sha256-0"}\n');
  commit(root, "docs: corrupt provenance");

  expect(() => checkDocsSnapshots(root, base)).toThrow("Invalid docs/current/snapshot");

  rmSync(join(current, "snapshot/provenance.json"));
  commit(root, "docs: remove provenance");

  expect(() => checkDocsSnapshots(root, base)).toThrow("missing docs/current/snapshot");
});

test("a tree without provenance passes only when unchanged from a reachable base", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-legacy-"));
  directories.push(root);
  git(root, "init", "-q");
  git(root, "config", "user.name", "Test");
  git(root, "config", "user.email", "test@example.invalid");
  mkdirSync(join(root, "docs/current"), { recursive: true });
  writeFileSync(join(root, "docs/current/index.md"), "legacy\n");
  const base = commit(root, "chore: initial");
  writeFileSync(join(root, "other.txt"), "unrelated\n");
  commit(root, "chore: unrelated");

  expect(() => checkDocsSnapshots(root, base)).not.toThrow();
  expect(() => checkDocsSnapshots(root, "0".repeat(40))).toThrow("vp run docs:snapshot");

  writeFileSync(join(root, "docs/current/index.md"), "edited\n");
  commit(root, "docs(snapshot): edit");

  expect(() => checkDocsSnapshots(root, base)).toThrow("missing docs/current/snapshot");
});

test("trees without current docs pass", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-snapshot-empty-"));
  directories.push(root);
  git(root, "init", "-q");
  git(root, "config", "user.name", "Test");
  git(root, "config", "user.email", "test@example.invalid");
  writeFileSync(join(root, "README.md"), "readme\n");
  const base = commit(root, "chore: initial");

  expect(() => checkDocsSnapshots(root, base)).not.toThrow();
});
