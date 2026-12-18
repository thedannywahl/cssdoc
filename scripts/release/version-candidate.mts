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

import { ReleaseBranch } from "./release-branch.mts";
import { requiredEnvironment } from "./release-inputs.mts";

/** Release modes accepted by generated version candidates. */
type ReleaseMode = "beta" | "rc" | "stable";
/** Candidate integrity fields stored beside the generated patch. */
type VersionCandidateMetadata = {
  source: string;
  mode: ReleaseMode;
  tree: string;
  patchSha256: string;
};

/** Return the lowercase SHA-256 digest of candidate bytes. */
const sha = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
/** Run Git in a checkout with a large enough output cap for generated patches. */
const git = (root: string, args: string[]): string =>
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 100 * 1024 * 1024,
  }).trim();
/** Full lowercase Git object identifiers. */
const commitId = /^[a-f0-9]{40}$/;
/** Full lowercase SHA-256 digests. */
const digest = /^[a-f0-9]{64}$/;

/** Narrow a mode string to the release modes supported by this workflow. */
function isReleaseMode(mode: string): mode is ReleaseMode {
  return mode === "beta" || mode === "rc" || mode === "stable";
}

/** Validate candidate fields shared by reconciliation and version preparation. */
function isPatchMetadata(
  value: unknown,
): value is { source: string; tree: string; patchSha256: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return (
    "source" in value &&
    typeof value.source === "string" &&
    "tree" in value &&
    typeof value.tree === "string" &&
    "patchSha256" in value &&
    typeof value.patchSha256 === "string"
  );
}

/** Validate metadata that is authorized to prepare a release version. */
function isCandidateMetadata(value: unknown): value is VersionCandidateMetadata {
  return (
    isPatchMetadata(value) &&
    "mode" in value &&
    typeof value.mode === "string" &&
    isReleaseMode(value.mode)
  );
}

/** Create a signed-off artifact candidate from the exact release checkout. */
export function createCandidate(
  root: string,
  source: string,
  mode: string,
  directory: string,
): VersionCandidateMetadata {
  if (
    !commitId.test(source) ||
    !isReleaseMode(mode) ||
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
  const metadata: VersionCandidateMetadata = {
    source,
    mode,
    tree,
    patchSha256: sha(patch),
  };
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "version.patch"), patch, { flag: "wx" });
  writeFileSync(join(directory, "version.json"), JSON.stringify(metadata), { flag: "wx" });
  return metadata;
}

/** Verify and stage an exact-source candidate without executing its contents. */
export function applyCandidate(
  root: string,
  metadata: unknown,
  patch: Buffer,
  source: string,
  expectedTree: string,
  expectedHash: string,
): void {
  if (
    !isPatchMetadata(metadata) ||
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

/** Verify and stage a version candidate with a valid release mode. */
export function validateCandidate(
  root: string,
  metadata: unknown,
  patch: Buffer,
  source: string,
  expectedTree: string,
  expectedHash: string,
): void {
  if (!isCandidateMetadata(metadata)) {
    throw new Error("Version candidate mode is invalid.");
  }
  applyCandidate(root, metadata, patch, source, expectedTree, expectedHash);
}

/** Read the exact version candidate inventory and validate its metadata shape. */
export function readCandidate(directory: string): {
  metadata: VersionCandidateMetadata;
  patch: Buffer;
} {
  const files = readdirSync(directory).sort();
  if (
    files.join(",") !== "version.json,version.patch" ||
    files.some((file) => !lstatSync(join(directory, file)).isFile())
  ) {
    throw new Error("Unexpected version candidate inventory.");
  }

  const metadata: unknown = JSON.parse(readFileSync(join(directory, "version.json"), "utf8"));
  if (!isCandidateMetadata(metadata)) {
    throw new Error("Version candidate metadata is invalid.");
  }
  return {
    metadata,
    patch: readFileSync(join(directory, "version.patch")),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const metadata = createCandidate(
    process.cwd(),
    requiredEnvironment("GITHUB_SHA", env.GITHUB_SHA),
    requiredEnvironment("RELEASE_MODE", env.RELEASE_MODE),
    join(process.cwd(), ".release-artifacts", "version-candidate"),
  );
  appendFileSync(
    requiredEnvironment("GITHUB_OUTPUT", env.GITHUB_OUTPUT),
    `tree=${metadata.tree}\nhash=${metadata.patchSha256}\n`,
  );
}
