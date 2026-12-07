import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { type } from "arktype";

import { CandidateBranch, ReleaseRef, releaseBranchFromRef } from "../release-branch.mts";
import { checkVersionPr, versionPrIdentity } from "./check-version-pr.mts";
import { api, git, JobPages, Repo, repository, WorkflowRun } from "./github-proof.mts";
import { prepareReconciliation } from "./reconciliation.mts";

/** Fields that prove a PR was actually merged on the release branch. */
const Pull = type({
  number: "number.safe > 0",
  merged_at: "string | null",
  merge_commit_sha: "string | null",
  user: { login: "string" },
  base: { ref: "string", sha: "string", repo: Repo },
  head: { ref: "string", sha: "string", repo: Repo.or("null") },
});
/** Valid source and workflow identity supplied by Actions. */
const contextBase = {
  GITHUB_REPOSITORY: "'thedannywahl/cssdoc'",
  GITHUB_SHA: "string.hex == 40",
  GITHUB_EVENT_NAME: "'workflow_dispatch'",
  GITHUB_RUN_ID: "string.integer.parse",
  GITHUB_RUN_ATTEMPT: "string.integer.parse",
  RELEASE_SOURCE: "string.hex == 40",
  RELEASE_ACTOR: "string > 0",
  GITHUB_WORKFLOW_REF: "string",
} as const;
/** Keep the shared ref schema's identity in isolated declarations. */
const contextDefinition: typeof contextBase & { readonly GITHUB_REF: typeof ReleaseRef } = {
  ...contextBase,
  GITHUB_REF: ReleaseRef,
};
/** Validate caller-supplied runtime context. */
const Context: type.instantiate<typeof contextDefinition> = type(contextDefinition);
/** Positive comma-delimited PR numbers, never shell arguments. */
const prList = /^[1-9]\d*(?:,[1-9]\d*)*$/;
/** GitHub's full SHA-1 commit identifiers. */
const oid = /^[a-f0-9]{40}$/;
/** Reject an advanced branch rather than reconciling a moving target. */
function assertBranch(branch: string, sha: string): void {
  CandidateBranch.assert(branch);
  const ref = type({ object: { sha: "string" } }).assert(
    api(`repos/${repository}/git/ref/heads/${branch}`),
  );
  if (ref.object.sha !== sha) throw new Error(`${branch} advanced; prepare reconciliation again.`);
}

/** Authenticate the caller and its completed npm/GitHub publication job. */
export function assertPublication(
  input: unknown,
  jobsInput: unknown,
  context: typeof Context.infer,
): void {
  const run = WorkflowRun.assert(input);
  const pages = JobPages.assert(jobsInput);
  const branch = releaseBranchFromRef(context.GITHUB_REF);
  if (
    context.GITHUB_SHA !== context.RELEASE_SOURCE ||
    context.GITHUB_WORKFLOW_REF !==
      `${repository}/.github/workflows/release.yml@${context.GITHUB_REF}` ||
    run.id !== context.GITHUB_RUN_ID ||
    run.run_attempt !== context.GITHUB_RUN_ATTEMPT ||
    run.path !== ".github/workflows/release.yml" ||
    run.head_sha !== context.RELEASE_SOURCE ||
    run.head_branch !== branch ||
    run.event !== "workflow_dispatch" ||
    run.repository.full_name !== repository ||
    run.head_repository.full_name !== repository ||
    run.status !== "in_progress"
  ) {
    throw new Error("Reconciliation requires the exact active release publication workflow.");
  }
  const matches = pages.flatMap((page) => page.jobs).filter((job) => job.name === "publish");
  if (
    matches.length !== 1 ||
    matches[0].status !== "completed" ||
    matches[0].conclusion !== "success"
  ) {
    throw new Error("Reconciliation requires successful npm and GitHub publication.");
  }
}

/** Require a same-repository merged PR targeting the authenticated release line. */
function mergedPull(input: unknown, branch: string): typeof Pull.infer {
  const pr = Pull.assert(input);
  if (
    !pr.merged_at ||
    !pr.merge_commit_sha ||
    !oid.test(pr.merge_commit_sha) ||
    pr.base.ref !== branch ||
    pr.base.repo.full_name !== repository ||
    pr.head.repo?.full_name !== repository
  ) {
    throw new Error("PR isn't an authenticated same-repository release-line merge.");
  }
  return pr;
}

/** Require a squash commit with exactly one parent. */
function parent(root: string, commit: string): string {
  const parts = git(root, "rev-list", "--parents", "-n", "1", commit).split(" ");
  if (parts.length !== 2 || parts[0] !== commit) {
    throw new Error("Expected a single-parent squash commit.");
  }
  return parts[1];
}

/** Authenticate publication and resolve the exact generated PR for isolated proof checkouts. */
export function authorizeSync(root: string, input: unknown): { base: string; head: string } {
  const context = Context.assert(input);
  const branch = releaseBranchFromRef(context.GITHUB_REF);
  if (git(root, "rev-parse", "HEAD") !== context.RELEASE_SOURCE) {
    throw new Error("Wrong release checkout.");
  }
  const endpoint = `repos/${repository}/actions/runs/${context.GITHUB_RUN_ID}/attempts/${context.GITHUB_RUN_ATTEMPT}`;
  assertPublication(api(endpoint), api(`${endpoint}/jobs?per_page=100`, true), context);
  assertBranch(branch, context.RELEASE_SOURCE);
  const pages = Pull.array()
    .array()
    .assert(api(`repos/${repository}/commits/${context.RELEASE_SOURCE}/pulls?per_page=100`, true));
  const matches = pages
    .flat()
    .filter((pr) => pr.merge_commit_sha === context.RELEASE_SOURCE && pr.merged_at !== null);
  if (matches.length !== 1) {
    throw new Error("Release commit must have one associated merged version PR.");
  }
  const pr = mergedPull(matches[0], branch);
  const base = parent(root, context.RELEASE_SOURCE);
  const event = {
    repository: { full_name: repository },
    pull_request: { ...pr, base: { ...pr.base, sha: base } },
  };
  if (!versionPrIdentity(event, context.RELEASE_ACTOR)) {
    throw new Error("Release merge isn't a generated version PR.");
  }
  const directory = join(root, ".release-artifacts", "sync-proof");
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "event.json"), JSON.stringify(event), { flag: "wx" });
  return { base, head: pr.head.sha };
}

/** Authenticate and select explicit squash-merged hotfixes already present in the release source. */
export function selectedHotfixes(
  root: string,
  base: string,
  value: string,
  branch: string,
): Array<{ parent: string; commit: string; paths: string[] }> {
  if (!value) return [];
  if (!prList.test(value)) throw new Error("Hotfix PRs must be comma-separated positive integers.");
  const numbers = value.split(",");
  if (new Set(numbers).size !== numbers.length) throw new Error("Duplicate hotfix PR.");
  return numbers.map((number) => {
    const pr = mergedPull(api(`repos/${repository}/pulls/${number}`), branch);
    if (String(pr.number) !== number || !pr.merge_commit_sha) throw new Error("Wrong hotfix PR.");
    const commit = pr.merge_commit_sha;
    const ancestor = spawnSync("git", ["merge-base", "--is-ancestor", commit, base], { cwd: root });
    if (ancestor.error) throw ancestor.error;
    if (ancestor.status !== 0) {
      throw new Error("Hotfix merge isn't in the published release ancestry.");
    }
    const before = parent(root, commit);
    const paths = git(root, "diff", "--no-renames", "--name-only", "-z", before, commit)
      .split("\0")
      .filter(Boolean);
    return { parent: before, commit, paths };
  });
}

/** Verify the generated PR, select hotfixes, and prepare a main-bound artifact without write credentials. */
function prepareSync(
  root: string,
  input: unknown,
  hotfixPrs: string,
): { tree: string; hash: string; main: string } {
  const context = Context.assert(input);
  const branch = releaseBranchFromRef(context.GITHUB_REF);
  const event: unknown = JSON.parse(
    readFileSync(join(root, ".release-artifacts", "sync-proof", "event.json"), "utf8"),
  );
  const identity = versionPrIdentity(event, context.RELEASE_ACTOR);
  if (!identity || identity.source !== parent(root, context.RELEASE_SOURCE)) {
    throw new Error("Version proof source changed.");
  }
  const proofBase = join(root, "proof-base");
  const proofHead = join(root, "proof-head");
  checkVersionPr(proofBase, proofHead, event, context.RELEASE_ACTOR);
  if (
    git(root, "rev-parse", `${context.RELEASE_SOURCE}^{tree}`) !==
    git(proofHead, "rev-parse", "HEAD^{tree}")
  ) {
    throw new Error("Release merge tree differs from the authenticated generated version PR.");
  }
  const mainRoot = join(root, "main-work");
  const main = git(mainRoot, "rev-parse", "HEAD");
  assertBranch("main", main);
  assertBranch(branch, context.RELEASE_SOURCE);
  const hotfixes = selectedHotfixes(root, identity.source, hotfixPrs, branch);
  const result = prepareReconciliation(
    mainRoot,
    main,
    identity.source,
    context.RELEASE_SOURCE,
    hotfixes,
    join(root, ".release-artifacts", "sync-candidate"),
  );
  assertBranch("main", main);
  assertBranch(branch, context.RELEASE_SOURCE);
  return { ...result, main };
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (process.argv[2] === "authorize") {
    const result = authorizeSync(process.cwd(), env);
    appendFileSync(env.GITHUB_OUTPUT!, `base=${result.base}\nhead=${result.head}\n`);
  } else if (process.argv[2] === "prepare") {
    const result = prepareSync(process.cwd(), env, env.HOTFIX_PRS ?? "");
    appendFileSync(
      env.GITHUB_OUTPUT!,
      `main=${result.main}\ntree=${result.tree}\nhash=${result.hash}\n`,
    );
  } else throw new Error("Select authorize or prepare.");
}
