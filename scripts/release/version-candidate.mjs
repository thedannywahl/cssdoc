import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  lstatSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { ReleaseBranch } from "../release-branch.mts";

const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const git = (root, args, options = {}) =>
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 100 * 1024 * 1024,
    ...options,
  }).trim();
const commitId = /^[a-f0-9]{40}$/;
const digest = /^[a-f0-9]{64}$/;

export function createCandidate(root, source, mode, directory) {
  if (
    !commitId.test(source) ||
    !["rc", "stable"].includes(mode) ||
    git(root, ["rev-parse", "HEAD"]) !== source ||
    !ReleaseBranch.allows(git(root, ["branch", "--show-current"]))
  ) {
    throw new Error("Preparation source or mode doesn't match the release checkout.");
  }
  git(root, ["add", "-A"]);
  const tree = git(root, ["write-tree"]);
  if (tree === git(root, ["rev-parse", `${source}^{tree}`])) {
    throw new Error("Preparation produced no release changes.");
  }
  const patch = execFileSync("git", ["diff", "--cached", "--binary", "--full-index", source], {
    cwd: root,
    maxBuffer: 100 * 1024 * 1024,
  });
  const metadata = { source, mode, tree, patchSha256: sha(patch) };
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "version.patch"), patch, { flag: "wx" });
  writeFileSync(join(directory, "version.json"), JSON.stringify(metadata), { flag: "wx" });
  return metadata;
}

export function applyCandidate(root, metadata, patch, source, expectedTree, expectedHash) {
  if (
    !metadata ||
    !commitId.test(source) ||
    !commitId.test(expectedTree) ||
    !digest.test(expectedHash) ||
    metadata.source !== source ||
    metadata.tree !== expectedTree ||
    metadata.patchSha256 !== expectedHash ||
    sha(patch) !== expectedHash ||
    git(root, ["rev-parse", "HEAD"]) !== source
  ) {
    throw new Error("Version candidate metadata, source, or checksum doesn't match.");
  }
  git(root, ["diff", "--cached", "--exit-code"]);
  execFileSync("git", ["apply", "--cached", "--binary", "-"], { cwd: root, input: patch });
  if (
    git(root, ["write-tree"]) !== expectedTree ||
    expectedTree === git(root, ["rev-parse", `${source}^{tree}`])
  ) {
    throw new Error("Version candidate tree doesn't match its prepared output.");
  }
}

export function validateCandidate(root, metadata, patch, source, expectedTree, expectedHash) {
  if (!["rc", "stable"].includes(metadata?.mode)) {
    throw new Error("Version candidate mode is invalid.");
  }
  applyCandidate(root, metadata, patch, source, expectedTree, expectedHash);
}

export function readCandidate(directory) {
  const files = readdirSync(directory).sort();
  if (
    files.join(",") !== "version.json,version.patch" ||
    files.some((file) => !lstatSync(join(directory, file)).isFile())
  ) {
    throw new Error("Unexpected version candidate inventory.");
  }

  return {
    metadata: JSON.parse(readFileSync(join(directory, "version.json"), "utf8")),
    patch: readFileSync(join(directory, "version.patch")),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const metadata = createCandidate(
    process.cwd(),
    env.GITHUB_SHA,
    env.RELEASE_MODE,
    join(process.cwd(), ".release-artifacts", "version-candidate"),
  );
  appendFileSync(env.GITHUB_OUTPUT, `tree=${metadata.tree}\nhash=${metadata.patchSha256}\n`);
}
