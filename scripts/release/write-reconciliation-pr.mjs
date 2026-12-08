import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { generatedReleaseBranch, releaseBranchFromRef, ReleaseBranch } from "../release-branch.mts";
import { api, assertBranchProtection, createGeneratedPr } from "./github-pr.mjs";
import { applyCandidate } from "./version-candidate.mjs";

const oid = /^[a-f0-9]{40}$/;
const positiveInteger = /^[1-9]\d*$/;

function readSyncCandidate(directory, main, release, tree, hash) {
  const files = readdirSync(directory).sort();
  if (
    files.join(",") !== "sync.json,sync.patch" ||
    files.some((file) => !lstatSync(join(directory, file)).isFile())
  ) {
    throw new Error("Unexpected reconciliation candidate inventory.");
  }
  const metadata = JSON.parse(readFileSync(join(directory, "sync.json"), "utf8"));
  if (
    metadata.main !== main ||
    metadata.release !== release ||
    metadata.tree !== tree ||
    metadata.hash !== hash
  ) {
    throw new Error("Reconciliation candidate source or hash doesn't match.");
  }
  return readFileSync(join(directory, "sync.patch"));
}

export function writeReconciliationPr(root, input) {
  const { repository, actor, main, release, runId, attempt, tree, hash, directory } = input;
  const releaseBranch = ReleaseBranch.assert(input.branch);
  if (
    repository !== "thedannywahl/cssdoc" ||
    !actor ||
    !oid.test(main) ||
    !oid.test(release) ||
    !positiveInteger.test(runId) ||
    !positiveInteger.test(attempt)
  ) {
    throw new Error("Configure RELEASE_ACTOR and valid reconciliation source identities.");
  }
  if (api("user").login !== actor) throw new Error("RELEASE_TOKEN doesn't identify RELEASE_ACTOR.");
  assertBranchProtection(repository, "main");
  for (const [branch, sha] of [
    ["main", main],
    [releaseBranch, release],
  ]) {
    if (api(`repos/${repository}/git/ref/heads/${branch}`).object.sha !== sha) {
      throw new Error(`${branch} advanced; prepare reconciliation again.`);
    }
  }
  const patch = readSyncCandidate(directory, main, release, tree, hash);
  applyCandidate(root, { source: main, tree, patchSha256: hash }, patch, main, tree, hash);
  const branch = generatedReleaseBranch(releaseBranch, "reconcile", runId, attempt);
  return createGeneratedPr(root, {
    repository,
    actor,
    branch,
    base: "main",
    title: "chore(release): reconcile release bookkeeping",
    body: `Reconcile published release ${release} onto ${main}.`,
    existsError: "Reconciliation branch already exists; use a new workflow attempt.",
  });
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  writeReconciliationPr(join(process.cwd(), "main-work"), {
    repository: env.GITHUB_REPOSITORY,
    branch: env.RELEASE_BRANCH || releaseBranchFromRef(env.GITHUB_REF),
    actor: env.RELEASE_ACTOR,
    main: env.SYNC_MAIN,
    release: env.RELEASE_SOURCE,
    runId: env.GITHUB_RUN_ID,
    attempt: env.GITHUB_RUN_ATTEMPT,
    tree: env.SYNC_TREE,
    hash: env.SYNC_HASH,
    directory: env.SYNC_DIRECTORY,
  });
}
