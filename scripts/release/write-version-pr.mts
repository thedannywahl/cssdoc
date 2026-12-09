import { resolve } from "node:path";
import { env } from "node:process";

import {
  api,
  assertBranchProtection,
  assertReleaseActor,
  createGeneratedPr,
  run,
} from "./github-pr.mts";
import { generatedReleaseBranch, releaseBranchFromRef, ReleaseBranch } from "./release-branch.mts";
import { requiredEnvironment } from "./release-inputs.mts";
import { readCandidate, validateCandidate } from "./version-candidate.mts";

/** Positive decimal integers used for CI run identity. */
const positiveInteger = /^[1-9]\d*$/;

/** Authenticated source fields required to open a prepared version PR. */
type VersionPrInput = {
  repository: string;
  branch: string;
  source: string;
  actor: string;
  runId: string;
  attempt: string;
  tree: string;
  hash: string;
  directory: string;
};

/** Write and auto-merge a generated release PR after verifying exact source evidence. */
export function writeVersionPr(root: string, input: VersionPrInput): string {
  const { repository, source, actor, runId, attempt, tree, hash, directory } = input;
  const releaseBranch = ReleaseBranch.assert(input.branch);
  if (
    repository !== "thedannywahl/cssdoc" ||
    !actor ||
    !positiveInteger.test(runId) ||
    !positiveInteger.test(attempt)
  ) {
    throw new Error("Configure RELEASE_ACTOR and a valid release workflow identity.");
  }
  assertReleaseActor(actor);
  assertBranchProtection(repository, releaseBranch);
  const remote = api(`repos/${repository}/git/ref/heads/${releaseBranch}`);
  if (
    typeof remote !== "object" ||
    remote === null ||
    !("object" in remote) ||
    typeof remote.object !== "object" ||
    remote.object === null ||
    !("sha" in remote.object) ||
    remote.object.sha !== source
  ) {
    throw new Error("Release branch advanced; prepare again.");
  }
  const { metadata, patch } = readCandidate(directory);
  validateCandidate(root, metadata, patch, source, tree, hash);
  const branch = generatedReleaseBranch(releaseBranch, "changeset-release", runId, attempt);
  const url = createGeneratedPr(root, {
    repository,
    actor,
    branch,
    base: releaseBranch,
    title: "chore(release): prepare release",
    body: `Generated ${metadata.mode} release from ${source}.`,
    existsError: "Version branch already exists; use a new workflow attempt.",
  });
  run("gh", ["pr", "merge", url, "--repo", repository, "--auto", "--squash"], { cwd: root });
  return url;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  writeVersionPr(process.cwd(), {
    repository: requiredEnvironment("GITHUB_REPOSITORY", env.GITHUB_REPOSITORY),
    branch: releaseBranchFromRef(requiredEnvironment("GITHUB_REF", env.GITHUB_REF)),
    source: requiredEnvironment("RELEASE_SOURCE", env.RELEASE_SOURCE),
    actor: requiredEnvironment("RELEASE_ACTOR", env.RELEASE_ACTOR),
    runId: requiredEnvironment("GITHUB_RUN_ID", env.GITHUB_RUN_ID),
    attempt: requiredEnvironment("GITHUB_RUN_ATTEMPT", env.GITHUB_RUN_ATTEMPT),
    tree: requiredEnvironment("CANDIDATE_TREE", env.CANDIDATE_TREE),
    hash: requiredEnvironment("CANDIDATE_HASH", env.CANDIDATE_HASH),
    directory: requiredEnvironment("CANDIDATE_DIRECTORY", env.CANDIDATE_DIRECTORY),
  });
}
