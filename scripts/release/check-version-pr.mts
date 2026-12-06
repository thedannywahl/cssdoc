import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { type } from "arktype";

import { checkChangesets } from "../check-changesets.mts";
import { assertArtifactZip, downloadCiArtifact } from "./ci-artifact.mts";
import {
  api,
  git,
  JobPages,
  matchesPullIdentity,
  matchesWorkflow,
  PullEvent,
  repository,
  runNumbers,
  WorkflowRun,
} from "./github-proof.mts";
import { validateCandidate } from "./version-candidate.mjs";

/** Generated branches bind the producer run and attempt. */
const branchPattern = /^changeset-release\/release-1\.0-([1-9]\d*)-([1-9]\d*)$/;
/** Artifact metadata is untrusted until its patch and tree are validated. */
const Metadata = type({
  source: "string",
  mode: "'rc' | 'stable'",
  tree: "string",
  patchSha256: "string",
});
/** The exact PR and producer required for the exemption. */
type VersionIdentity = { source: string; head: string; runId: number; runAttempt: number };
/** SHA-1 object identifiers used by GitHub. */
const oid = /^[a-f0-9]{40}$/;

/** Match server-provided PR identity before attempting the generated-output exemption. */
export function versionPrIdentity(
  input: unknown,
  actor: string | undefined,
): VersionIdentity | undefined {
  const event = PullEvent.assert(input);
  const pr = event.pull_request;
  const match = branchPattern.exec(pr.head.ref);
  if (!match) return undefined;
  if (
    !matchesPullIdentity(event, actor, "release/1.0") ||
    !oid.test(pr.base.sha) ||
    !oid.test(pr.head.sha)
  ) {
    throw new Error("Generated version PR identity or RELEASE_ACTOR configuration is invalid.");
  }
  return {
    source: pr.base.sha,
    head: pr.head.sha,
    ...runNumbers(match),
  };
}

/** Require the exact trusted dispatch and its successful preparation job, even while its writer runs. */
export function assertPreparationRun(
  input: unknown,
  jobInput: unknown,
  identity: VersionIdentity,
): void {
  const run = WorkflowRun.assert(input);
  const pages = JobPages.assert(jobInput);
  if (
    !matchesWorkflow(run, identity, ".github/workflows/release-prepare.yml") ||
    run.head_sha !== identity.source
  ) {
    throw new Error("Version candidate producer isn't the exact trusted release dispatch.");
  }
  const jobs = pages.flatMap((page) => page.jobs).filter((job) => job.name === "prepare");
  if (jobs.length !== 1 || jobs[0].status !== "completed" || jobs[0].conclusion !== "success") {
    throw new Error("Version candidate lacks a successful preparation job.");
  }
}

/** Verify generated output against GitHub evidence without accepting ordinary PRs. */
export function checkVersionPr(
  root: string,
  candidate: string,
  input: unknown,
  actor: string | undefined,
): void {
  const event = PullEvent.assert(input);
  const identity = versionPrIdentity(event, actor);
  if (!identity) {
    throw new Error("Expected an authenticated generated version branch.");
  }
  if (
    git(root, "rev-parse", "HEAD") !== identity.source ||
    git(candidate, "rev-parse", "HEAD") !== identity.head ||
    git(candidate, "rev-list", "--parents", "-n", "1", identity.head) !==
      `${identity.head} ${identity.source}`
  ) {
    throw new Error("Version PR isn't one generated commit on the exact current base.");
  }
  const endpoint = `repos/${repository}/actions/runs/${identity.runId}/attempts/${identity.runAttempt}`;
  const run = api(endpoint);
  const pages = api(`${endpoint}/jobs?per_page=100`, true);
  assertPreparationRun(run, pages, identity);
  const directory = join(root, ".release-artifacts", "version-proof");
  mkdirSync(directory, { recursive: true });
  const zip = downloadCiArtifact(
    { repository, branch: "release/1.0", ...identity },
    identity.source,
    "version-candidate",
    directory,
  );
  assertArtifactZip(zip, ["version.json", "version.patch"]);
  const metadata = Metadata.assert(
    JSON.parse(execFileSync("unzip", ["-p", zip, "version.json"], { encoding: "utf8" })),
  );
  const patch = execFileSync("unzip", ["-p", zip, "version.patch"], {
    maxBuffer: 100 * 1024 * 1024,
  });
  const tree = git(candidate, "rev-parse", `${identity.head}^{tree}`);
  validateCandidate(root, metadata, patch, identity.source, tree, metadata.patchSha256);
  console.log("Changeset policy: authenticated exact generated version output.");
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const event: unknown = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH!, "utf8"));
  const candidate = join(process.cwd(), "gate-candidate");
  if (process.argv[2] === "--ordinary") {
    checkChangesets(candidate, PullEvent.assert(event).pull_request.base.sha);
  } else if (process.argv[2] === "--version") {
    checkVersionPr(process.cwd(), candidate, event, env.RELEASE_ACTOR);
  } else {
    throw new Error("Select --ordinary or --version.");
  }
}
