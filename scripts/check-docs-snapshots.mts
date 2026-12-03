import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";

/** Reads git output relative to the repository being checked. */
function git(root: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}

/** Allows the one-time move of unchanged historical docs into the current tree. */
function isUnchangedCurrentMove(root: string, commit: string): boolean {
  const diff = git(
    root,
    "diff-tree",
    "--no-commit-id",
    "--name-status",
    "-r",
    "-M100%",
    `${commit}^`,
    commit,
    "--",
    "docs/src",
    "docs/current",
  ).trim();
  return (
    diff.length > 0 &&
    diff.split("\n").every((line) => {
      const [status, from, to] = line.split("\t");
      return (
        status === "R100" &&
        from.startsWith("docs/src/") &&
        to === from.replace("docs/src/", "docs/current/")
      );
    })
  );
}

/** A merge may select a parent's current tree but must not synthesize edits of its own. */
function isUnchangedMerge(root: string, commit: string, parents: string): boolean {
  const tree = git(root, "ls-tree", commit, "--", "docs/current");
  return parents
    .split(" ")
    .some((parent) => git(root, "ls-tree", parent, "--", "docs/current") === tree);
}

/** Validates the provenance of one commit that touches current documentation. */
function checkCommit(root: string, line: string): void {
  const [commit, parents, subject] = line.split("\t");
  if (parents.includes(" ") && isUnchangedMerge(root, commit, parents)) return;
  if (subject.startsWith("docs(snapshot): ") || subject.startsWith("chore(release): v")) return;
  if (
    subject === "refactor(docs): rename current release tree" &&
    isUnchangedCurrentMove(root, commit)
  ) {
    return;
  }
  throw new Error(`Current docs changed outside a snapshot commit: ${commit} ${subject}`);
}

/** Rejects current-tree edits that aren't release or explicit snapshot commits. */
export function checkDocsSnapshots(root: string, base: string, head = "HEAD"): void {
  const dirty = git(root, "status", "--porcelain", "--untracked-files=all", "--", "docs/current");
  if (dirty) throw new Error("Commit or remove changes in docs/current before running the gate");
  const commits = git(
    root,
    "log",
    "--full-history",
    "--format=%H%x09%P%x09%s",
    `${base}..${head}`,
    "--",
    "docs/current",
  ).trim();
  if (!commits) return;
  for (const line of commits.split("\n")) checkCommit(root, line);
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  checkDocsSnapshots(
    fileURLToPath(new URL("..", import.meta.url)),
    env.DOCS_SNAPSHOT_BASE ?? "origin/main",
    env.DOCS_SNAPSHOT_HEAD ?? "HEAD",
  );
}
