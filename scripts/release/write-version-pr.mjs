import { resolve } from "node:path";
import { env } from "node:process";

import { generatedReleaseBranch, releaseBranchFromRef, ReleaseBranch } from "../release-branch.mts";
import { api, assertBranchProtection, createGeneratedPr, run } from "./github-pr.mjs";
import { readCandidate, validateCandidate } from "./version-candidate.mjs";

const positiveInteger = /^[1-9]\d*$/;

export function writeVersionPr(root, input) {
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
  if (api("user").login !== actor) throw new Error("RELEASE_TOKEN doesn't identify RELEASE_ACTOR.");
  assertBranchProtection(repository, releaseBranch);
  const remote = api(`repos/${repository}/git/ref/heads/${releaseBranch}`);
  if (remote.object.sha !== source) throw new Error("Release branch advanced; prepare again.");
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
    repository: env.GITHUB_REPOSITORY,
    branch: releaseBranchFromRef(env.GITHUB_REF),
    source: env.RELEASE_SOURCE,
    actor: env.RELEASE_ACTOR,
    runId: env.GITHUB_RUN_ID,
    attempt: env.GITHUB_RUN_ATTEMPT,
    tree: env.CANDIDATE_TREE,
    hash: env.CANDIDATE_HASH,
    directory: env.CANDIDATE_DIRECTORY,
  });
}
