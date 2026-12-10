import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

import {
  PROVENANCE_PATH,
  SnapshotProvenance,
  hashSnapshotFiles,
  type SnapshotFile,
} from "./docs-snapshot-hash.mts";

/** The published current-docs tree, relative to the repository root. */
const CURRENT = "docs/current";
/** The command that regenerates current docs and their provenance. */
const REFRESH = "regenerate it with `vp run docs:snapshot` (or a release)";

/** Reads git output relative to the repository being checked. */
function git(root: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}

/** Reads the current-docs tree committed at `head`, with paths relative to it. */
function committedTree(root: string, head: string): SnapshotFile[] {
  const entries = git(root, "ls-tree", "-r", "-z", head, "--", CURRENT)
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const [meta, path] = line.split("\t");
      const [mode, kind, object] = meta.split(" ");
      if (kind !== "blob" || mode === "120000") {
        throw new Error(`Current docs can only contain files: ${path}`);
      }
      return { object, path: path.slice(CURRENT.length + 1) };
    });
  if (entries.length === 0) return [];
  const output = execFileSync("git", ["cat-file", "--batch"], {
    cwd: root,
    input: entries.map(({ object }) => `${object}\n`).join(""),
    maxBuffer: 1024 * 1024 * 1024,
  });
  let offset = 0;
  return entries.map(({ path }) => {
    const header = output.indexOf(10, offset);
    const size = Number(output.subarray(offset, header).toString("utf8").split(" ")[2]);
    const content = output.subarray(header + 1, header + 1 + size);
    offset = header + 2 + size;
    return { path, content };
  });
}

/** Without provenance, only an unchanged tree from a reachable base passes. */
function checkWithoutProvenance(root: string, base: string, head: string): void {
  let unchanged = false;
  try {
    git(root, "rev-parse", "--verify", "--quiet", `${base}^{commit}`);
    unchanged = git(root, "diff", "--name-only", base, head, "--", CURRENT).trim() === "";
  } catch {
    // A force-push or new branch can leave `base` unreachable; treat the tree as unverified.
  }
  if (!unchanged) {
    throw new Error(`Current docs are missing ${CURRENT}/${PROVENANCE_PATH}; ${REFRESH}`);
  }
}

/**
 * Verifies that committed current docs are exactly the snapshot their provenance describes. The
 * check depends only on the tree at `head`, so squash merges, reverts, cherry-picks, and
 * force-pushes pass or fail on content rather than on commit history. `base` matters only for a
 * tree that predates provenance records.
 */
export function checkDocsSnapshots(root: string, base: string, head = "HEAD"): void {
  const dirty = git(root, "status", "--porcelain", "--untracked-files=all", "--", CURRENT);
  if (dirty) throw new Error("Commit or remove changes in docs/current before running the gate");
  const files = committedTree(root, head);
  if (files.length === 0) return;
  const record = files.find(({ path }) => path === PROVENANCE_PATH);
  if (!record) {
    checkWithoutProvenance(root, base, head);
    return;
  }
  const validate = SnapshotProvenance;
  const provenance = validate(JSON.parse(Buffer.from(record.content).toString("utf8")));
  if (provenance instanceof type.errors) {
    throw new TypeError(`Invalid ${CURRENT}/${PROVENANCE_PATH}: ${provenance.summary}`);
  }
  if (hashSnapshotFiles(files) !== provenance.hash) {
    throw new Error(
      `Current docs don't match the snapshot recorded from ${provenance.source}; edit docs/stable and ${REFRESH}`,
    );
  }
}

/** Applies the snapshot gate's environment overrides to a repository. */
export function checkDocsSnapshotsCli(root: string, environment: NodeJS.ProcessEnv): void {
  checkDocsSnapshots(
    root,
    environment.DOCS_SNAPSHOT_BASE ?? "origin/main",
    environment.DOCS_SNAPSHOT_HEAD ?? "HEAD",
  );
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  checkDocsSnapshotsCli(fileURLToPath(new URL("../..", import.meta.url)), env);
}
