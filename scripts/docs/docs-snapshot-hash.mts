import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";

import { type } from "arktype";

/** Location of the provenance record inside a published current-docs tree. */
export const PROVENANCE_PATH = "snapshot/provenance.json";
/** Local metadata that Git ignores; the writer removes it so the hash matches the commit. */
const IGNORED_NAMES = new Set([".DS_Store"]);

/** One file of a docs snapshot, by its tree-relative POSIX path. */
export type SnapshotFile = { path: string; content: Uint8Array };

/** Fields recorded beside a frozen current-docs tree. */
const snapshotProvenanceDefinition = {
  source: "string > 0",
  hash: "/^sha256-[0-9a-f]{64}$/",
} as const;
/** Validates the provenance written beside a frozen current-docs tree. */
export const SnapshotProvenance: type.instantiate<typeof snapshotProvenanceDefinition> = type(
  snapshotProvenanceDefinition,
);

/**
 * Hashes a docs snapshot's paths and bytes in path order, excluding its own provenance record, so a
 * filesystem tree and the same tree read back from Git produce the same digest.
 */
export function hashSnapshotFiles(files: Iterable<SnapshotFile>): string {
  const hash = createHash("sha256");
  const included = [...files]
    .filter(({ path }) => path !== PROVENANCE_PATH)
    .toSorted((left, right) => (left.path < right.path ? -1 : 1));
  for (const { path, content } of included) {
    hash.update(`${path}\0${content.byteLength}\0`);
    hash.update(content);
  }
  return `sha256-${hash.digest("hex")}`;
}

/** Reads every regular file below a snapshot directory, refusing symbolic links. */
export function readSnapshotTree(directory: string, prefix = ""): SnapshotFile[] {
  const files: SnapshotFile[] = [];
  for (const entry of readdirSync(join(directory, prefix), { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...readSnapshotTree(directory, path));
    else if (entry.isFile()) files.push({ path, content: readFileSync(join(directory, path)) });
    else throw new Error(`Docs snapshots can only contain files and directories: ${path}`);
  }
  return files;
}

/** Records which commit produced a snapshot and the content hash the CI guard recomputes. */
export function writeSnapshotProvenance(directory: string, source: string): void {
  for (const { path } of readSnapshotTree(directory)) {
    if (IGNORED_NAMES.has(posix.basename(path))) rmSync(join(directory, path));
  }
  const provenance = SnapshotProvenance.assert({
    source,
    hash: hashSnapshotFiles(readSnapshotTree(directory)),
  });
  mkdirSync(join(directory, posix.dirname(PROVENANCE_PATH)), { recursive: true });
  writeFileSync(join(directory, PROVENANCE_PATH), `${JSON.stringify(provenance, null, 2)}\n`);
}

// `--accept` records a reviewed hand fix to `docs/current/` that no release-branch snapshot can
// produce, such as a tree frozen before snapshots carried provenance. The guard then verifies the
// accepted content like any snapshot.
if (import.meta.main) {
  if (process.argv.includes("--accept")) {
    const root = fileURLToPath(new URL("../..", import.meta.url));
    const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
    writeSnapshotProvenance(join(root, "docs/current"), head);
    console.log(`Recorded docs/current provenance at ${head}`);
  } else {
    console.error("Usage: node scripts/docs/docs-snapshot-hash.mts --accept");
    process.exitCode = 1;
  }
}
