import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { env } from "node:process";

import { type } from "arktype";

import { CandidateBranch } from "../release-branch.mts";
import {
  assertCandidateBranchHead,
  assertSuccessfulCandidateCI,
  CandidateRequest,
  requestedCiProvenance,
} from "./ci-provenance.mts";
import { checkMergedVersionPr } from "./merged-version-pr.mts";

/** Require valid committed versions before choosing a privileged consumer. */
const PackageVersion = type({ version: "string.semver" });

/** Only explicit docs inputs qualify; mixed or unknown changes wait for release publication. */
export function dispatchKind(
  files: readonly string[],
  before: string,
  after: string,
  branch: string,
): "release" | "docs" | "none" {
  CandidateBranch.assert(branch);
  if (before !== after) return branch === "main" ? "none" : "release";
  return files.length > 0 &&
    files.every(
      (file) =>
        file.startsWith("docs/") ||
        file.startsWith("examples/") ||
        ["README.md", "CONTRIBUTING.md", "RELEASING.md"].includes(file),
    )
    ? "docs"
    : "none";
}

/** Compare the actual first-parent integration tree, not the version PR's pre-merge SHA. */
export function sourceDispatchKind(root: string, branch: string): ReturnType<typeof dispatchKind> {
  const git = (args: string[]): string =>
    execFileSync("git", args, { cwd: root, encoding: "utf8" });
  const version = (revision: string): string =>
    PackageVersion.assert(JSON.parse(git(["show", `${revision}:package.json`]))).version;
  const files = git(["diff", "--name-only", "-z", "HEAD^", "HEAD"]).split("\0").filter(Boolean);
  return dispatchKind(files, version("HEAD^"), version("HEAD"), branch);
}

/** Validate exact-source CI and generated output before emitting a consumer choice. */
export function planDispatch(
  root: string,
  input: unknown,
  actor: string | undefined,
): ReturnType<typeof dispatchKind> {
  const request = CandidateRequest.assert(input);
  const context = requestedCiProvenance(request);
  const branch = request.CSSDOC_CI_BRANCH;
  assertSuccessfulCandidateCI(context, request.CSSDOC_RELEASE_SHA, branch);
  assertCandidateBranchHead(context, request.CSSDOC_RELEASE_SHA);
  const source = execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (source !== request.CSSDOC_RELEASE_SHA) {
    throw new Error("Dispatch checkout differs from the authorized CI source.");
  }
  const kind = sourceDispatchKind(root, branch);
  if (kind === "release") checkMergedVersionPr(root, source, actor, branch);
  return kind;
}

if (import.meta.main) {
  const output = type({ GITHUB_OUTPUT: "string > 0" }).assert(env);
  const kind = planDispatch(process.cwd(), env, env.RELEASE_ACTOR);
  appendFileSync(output.GITHUB_OUTPUT, `kind=${kind}\n`);
}
