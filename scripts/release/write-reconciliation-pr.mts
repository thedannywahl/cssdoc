import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import {
  api,
  assertBranchProtection,
  assertReleaseActor,
  createAutoMergeGeneratedPr,
} from "./github-pr.mts";
import { generatedReleaseBranch, releaseBranchFromRef, ReleaseBranch } from "./release-branch.mts";
import { requiredEnvironment } from "./release-inputs.mts";
import { applyCandidate } from "./version-candidate.mts";

/** Full Git object identifiers used for release source identity. */
const oid = /^[a-f0-9]{40}$/;
/** Positive decimal integers used for CI run identity. */
const positiveInteger = /^[1-9]\d*$/;

/** Authenticated source and candidate fields required to open a reconciliation PR. */
type ReconciliationPrInput = {
  repository: string;
  branch: string;
  actor: string;
  main: string;
  release: string;
  runId: string;
  attempt: string;
  tree: string;
  hash: string;
  directory: string;
};

/** Narrow unknown JSON to a non-array object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read the only authorized reconciliation inputs and verify their exact provenance. */
function readSyncCandidate(
  directory: string,
  main: string,
  release: string,
  tree: string,
  hash: string,
): Buffer {
  const files = readdirSync(directory).sort();
  if (
    files.join(",") !== "sync.json,sync.patch" ||
    files.some((file) => !lstatSync(join(directory, file)).isFile())
  ) {
    throw new Error("Unexpected reconciliation candidate inventory.");
  }
  const parsed: unknown = JSON.parse(readFileSync(join(directory, "sync.json"), "utf8"));
  if (!isRecord(parsed)) {
    throw new Error("Reconciliation candidate source or hash doesn't match.");
  }
  const metadata = parsed;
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

/** Write a reconciliation PR only from the authenticated candidate and exact source commits. */
export function writeReconciliationPr(root: string, input: ReconciliationPrInput): string {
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
  assertReleaseActor(actor);
  assertBranchProtection(repository, "main");
  for (const [branch, sha] of [
    ["main", main],
    [releaseBranch, release],
  ]) {
    const ref = api(`repos/${repository}/git/ref/heads/${branch}`);
    if (
      typeof ref !== "object" ||
      ref === null ||
      !("object" in ref) ||
      typeof ref.object !== "object" ||
      ref.object === null ||
      !("sha" in ref.object) ||
      ref.object.sha !== sha
    ) {
      throw new Error(`${branch} advanced; prepare reconciliation again.`);
    }
  }
  const patch = readSyncCandidate(directory, main, release, tree, hash);
  applyCandidate(root, { source: main, tree, patchSha256: hash }, patch, main, tree, hash);
  const branch = generatedReleaseBranch(releaseBranch, "reconcile", runId, attempt);
  return createAutoMergeGeneratedPr(root, {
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
    repository: requiredEnvironment("GITHUB_REPOSITORY", env.GITHUB_REPOSITORY),
    branch:
      env.RELEASE_BRANCH || releaseBranchFromRef(requiredEnvironment("GITHUB_REF", env.GITHUB_REF)),
    actor: requiredEnvironment("RELEASE_ACTOR", env.RELEASE_ACTOR),
    main: requiredEnvironment("SYNC_MAIN", env.SYNC_MAIN),
    release: requiredEnvironment("RELEASE_SOURCE", env.RELEASE_SOURCE),
    runId: requiredEnvironment("GITHUB_RUN_ID", env.GITHUB_RUN_ID),
    attempt: requiredEnvironment("GITHUB_RUN_ATTEMPT", env.GITHUB_RUN_ATTEMPT),
    tree: requiredEnvironment("SYNC_TREE", env.SYNC_TREE),
    hash: requiredEnvironment("SYNC_HASH", env.SYNC_HASH),
    directory: requiredEnvironment("SYNC_DIRECTORY", env.SYNC_DIRECTORY),
  });
}
