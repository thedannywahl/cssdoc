import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { type } from "arktype";

import { generatedReleaseIdentity } from "../release-branch.mts";
import { assertArtifactZip, downloadCiArtifact } from "./ci-artifact.mts";
import {
  api,
  git,
  JobPages,
  matchesPullIdentity,
  matchesWorkflow,
  PullEvent,
  repository,
  WorkflowRun,
} from "./github-proof.mts";
import { assertPublishedRun } from "./publication-proof.mts";
import { applyCandidate } from "./version-candidate.mjs";

/** GitHub object identifier. */
const Sha = type("string.hex == 40");
/** Artifact claims are checked against server identity and its patch bytes. */
const Metadata = type({
  main: "string.hex == 40",
  base: "string.hex == 40",
  release: "string.hex == 40",
  tree: "string.hex == 40",
  hash: "string.hex == 64",
  "publication?": {
    source: "string.hex == 40",
    branch: "string",
    runId: "number.safe > 0",
    runAttempt: "number.safe > 0",
    completed: "boolean",
  },
});
/** Identity linked to an exact main base, head commit, and release run. */
type SyncIdentity = {
  base: string;
  head: string;
  branch: string;
  runId: number;
  runAttempt: number;
};

/** Reject spoofed authors, forks, target branches, and generated branch names. */
export function syncPrIdentity(input: unknown, actor: string | undefined): SyncIdentity {
  const event = PullEvent.assert(input);
  const pr = event.pull_request;
  Sha.assert(pr.base.sha);
  Sha.assert(pr.head.sha);
  const identity = generatedReleaseIdentity(pr.head.ref, "reconcile");
  if (!identity || !matchesPullIdentity(event, actor, "main")) {
    throw new Error("Reconciliation PR identity or RELEASE_ACTOR configuration is invalid.");
  }
  return {
    base: pr.base.sha,
    head: pr.head.sha,
    ...identity,
  };
}

/** Require the exact release workflow, successful publication, and successful sync preparation. */
export function assertSyncRun(input: unknown, pagesInput: unknown, identity: SyncIdentity): string {
  const run = WorkflowRun.assert(input);
  Sha.assert(run.head_sha);
  const pages = JobPages.assert(pagesInput);
  const recovery = run.path === ".github/workflows/release-sync.yml";
  if (
    !matchesWorkflow(
      run,
      { ...identity, branch: recovery ? "main" : identity.branch },
      recovery ? ".github/workflows/release-sync.yml" : ".github/workflows/release.yml",
    )
  ) {
    throw new Error("Reconciliation producer isn't the authenticated release workflow.");
  }
  for (const name of recovery ? ["sync-prepare"] : ["publish", "reconcile / sync-prepare"]) {
    const jobs = pages.flatMap((page) => page.jobs).filter((job) => job.name === name);
    if (jobs.length !== 1 || jobs[0].status !== "completed" || jobs[0].conclusion !== "success") {
      throw new Error(`Reconciliation requires successful ${name}.`);
    }
  }
  return run.head_sha;
}

/** Authenticate the immutable preparation artifact and compare its tree to the PR head. */
export function checkSyncPr(
  root: string,
  candidate: string,
  input: unknown,
  actor: string | undefined,
): void {
  const identity = syncPrIdentity(input, actor);
  if (
    git(root, "rev-parse", "HEAD") !== identity.base ||
    git(candidate, "rev-parse", "HEAD") !== identity.head ||
    git(candidate, "rev-list", "--parents", "-n", "1", identity.head) !==
      `${identity.head} ${identity.base}`
  ) {
    throw new Error("Reconciliation PR isn't one generated commit on the exact current main base.");
  }
  const endpoint = `repos/${repository}/actions/runs/${identity.runId}/attempts/${identity.runAttempt}`;
  const run = WorkflowRun.assert(api(endpoint));
  const source = assertSyncRun(run, api(`${endpoint}/jobs?per_page=100`, true), identity);
  const directory = join(root, ".release-artifacts", "sync-proof");
  mkdirSync(directory, { recursive: true });
  // The transport prefix is shared; run identity and exact member names distinguish this artifact.
  const zip = downloadCiArtifact(
    { repository, ...identity, branch: run.head_branch },
    source,
    "version-candidate",
    directory,
  );
  assertArtifactZip(zip, ["sync.json", "sync.patch"]);
  const metadata = Metadata.assert(
    JSON.parse(execFileSync("unzip", ["-p", zip, "sync.json"], { encoding: "utf8" })),
  );
  if (metadata.main !== identity.base) {
    throw new Error("Wrong reconciliation artifact sources.");
  }
  if (run.path === ".github/workflows/release-sync.yml") {
    const { publication } = metadata;
    if (
      !publication ||
      publication.source !== metadata.release ||
      publication.branch !== identity.branch ||
      !publication.completed
    ) {
      throw new Error("Recovery artifact lacks exact completed publication evidence.");
    }
    const publicationEndpoint = `repos/${repository}/actions/runs/${publication.runId}/attempts/${publication.runAttempt}`;
    assertPublishedRun(
      api(publicationEndpoint),
      api(`${publicationEndpoint}/jobs?per_page=100`, true),
      publication,
    );
  } else if (metadata.release !== source) {
    throw new Error("Wrong reconciliation artifact sources.");
  }
  const patch = execFileSync("unzip", ["-p", zip, "sync.patch"], { maxBuffer: 100 * 1024 * 1024 });
  const tree = git(candidate, "rev-parse", `${identity.head}^{tree}`);
  applyCandidate(
    root,
    { source: metadata.main, tree: metadata.tree, patchSha256: metadata.hash },
    patch,
    identity.base,
    tree,
    metadata.hash,
  );
  console.log("Changeset policy: authenticated exact reconciliation output.");
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  checkSyncPr(
    process.cwd(),
    join(process.cwd(), "gate-candidate"),
    JSON.parse(readFileSync(env.GITHUB_EVENT_PATH!, "utf8")),
    env.RELEASE_ACTOR,
  );
}
