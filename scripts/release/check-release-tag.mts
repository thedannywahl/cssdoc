import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { type } from "arktype";

/** Existing release tags must resolve to the exact candidate commit, including annotated tags. */
export function checkReleaseTag(root: string): void {
  const { version } = type({ version: "string.semver" }).assert(
    JSON.parse(readFileSync(join(root, "package.json"), "utf8")),
  );
  const ref = `refs/tags/v${version}`;
  const names = execFileSync("git", ["for-each-ref", "--format=%(refname)", ref], {
    cwd: root,
    encoding: "utf8",
  })
    .trim()
    .split("\n");
  if (!names.includes(ref)) return;
  const tagged = execFileSync("git", ["rev-parse", "--verify", `${ref}^{commit}`], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  const source = execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (tagged !== source) {
    throw new Error(`Release tag v${version} belongs to another source commit.`);
  }
}

if (import.meta.main) checkReleaseTag(process.cwd());
