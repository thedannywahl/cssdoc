import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { env } from "node:process";

import { type } from "arktype";

import { checkVersionPr, versionPrIdentity } from "./check-version-pr.mts";
import { api, git, Repo, repository, WorkflowRun } from "./github-proof.mts";
import { assertPublishedRun, type PublicationIdentity } from "./publication-proof.mts";
import { prepareReconciliation } from "./reconciliation.mts";
import {
  CandidateBranch,
  ReleaseBranch,
  ReleaseRef,
  releaseBranchFromRef,
} from "./release-branch.mts";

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
const releaseContextDefinition: typeof contextBase & { readonly GITHUB_REF: typeof ReleaseRef } = {
  ...contextBase,
  GITHUB_REF: ReleaseRef,
};
/** Recovery inputs are distinct from the current main workflow's identity. */
const recoveryFields = {
  GITHUB_REF: "'refs/heads/main'",
  PUBLICATION_RUN_ID: "string.integer.parse",
  PUBLICATION_RUN_ATTEMPT: "string.integer.parse",
} as const;
/** Preserve named schema identities in emitted declarations. */
const recoveryContextDefinition: typeof contextBase &
  typeof recoveryFields & { readonly RELEASE_BRANCH: typeof ReleaseBranch } = {
  ...contextBase,
  ...recoveryFields,
  RELEASE_BRANCH: ReleaseBranch,
};
/** Both trusted callers share publication checks but have different source identities. */
const contextDefinition: readonly [
  typeof releaseContextDefinition,
  "|",
  typeof recoveryContextDefinition,
] = [releaseContextDefinition, "|", recoveryContextDefinition];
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
  const recovery = context.GITHUB_REF === "refs/heads/main" && "PUBLICATION_RUN_ID" in context;
  if (
    (!recovery && context.GITHUB_SHA !== context.RELEASE_SOURCE) ||
    context.GITHUB_WORKFLOW_REF !==
      `${repository}/.github/workflows/${recovery ? "release-sync" : "release"}.yml@${context.GITHUB_REF}`
  ) {
    throw new Error("Reconciliation requires the exact active release publication workflow.");
  }
  assertPublishedRun(input, jobsInput, publicationIdentity(context));
}

/** Recovery names a completed publication separately from its active main-only producer. */
function publicationIdentity(context: typeof Context.infer): PublicationIdentity {
  return context.GITHUB_REF === "refs/heads/main" && "PUBLICATION_RUN_ID" in context
    ? {
        source: context.RELEASE_SOURCE,
        branch: context.RELEASE_BRANCH,
        runId: context.PUBLICATION_RUN_ID,
        runAttempt: context.PUBLICATION_RUN_ATTEMPT,
        completed: true,
      }
    : {
        source: context.RELEASE_SOURCE,
        branch: releaseBranchFromRef(context.GITHUB_REF),
        runId: context.GITHUB_RUN_ID,
        runAttempt: context.GITHUB_RUN_ATTEMPT,
        completed: false,
      };
}

/** Matches the exact active recovery workflow identity. */
function recoveryRunMatches(run: typeof WorkflowRun.infer, context: typeof Context.infer): boolean {
  return (
    run.id === context.GITHUB_RUN_ID &&
    run.run_attempt === context.GITHUB_RUN_ATTEMPT &&
    run.path === ".github/workflows/release-sync.yml" &&
    run.head_branch === "main" &&
    run.head_sha === context.GITHUB_SHA &&
    run.event === "workflow_dispatch" &&
    run.repository.full_name === repository &&
    run.head_repository.full_name === repository &&
    run.status === "in_progress"
  );
}

/** Authenticate the active main workflow before trusting any recovery inputs. */
function assertRecovery(context: typeof Context.infer): void {
  if (context.GITHUB_REF !== "refs/heads/main" || !("PUBLICATION_RUN_ID" in context)) return;
  const run = WorkflowRun.assert(
    api(
      `repos/${repository}/actions/runs/${context.GITHUB_RUN_ID}/attempts/${context.GITHUB_RUN_ATTEMPT}`,
    ),
  );
  if (!recoveryRunMatches(run, context)) {
    throw new Error("Recovery requires the exact active main reconciliation workflow.");
  }
  assertBranch("main", context.GITHUB_SHA);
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

/** Stop at the actual version transition; never skip an unauthenticated version bump. */
function versionMerge(root: string, source: string): string {
  const versionAt = (commit: string): string =>
    type({ version: "string.semver" }).assert(
      JSON.parse(git(root, "show", `${commit}:package.json`)),
    ).version;
  const version = versionAt(source);
  const commits = git(root, "rev-list", "--first-parent", source, "--", "package.json").split("\n");
  for (const commit of commits) {
    const before = parent(root, commit);
    if (versionAt(commit) !== version) throw new Error("Published version ancestry changed.");
    if (versionAt(before) !== version) return commit;
  }
  throw new Error("Published source has no version transition.");
}

/** Authenticate publication and resolve the exact generated PR for isolated proof checkouts. */
export function authorizeSync(root: string, input: unknown): { base: string; head: string } {
  const context = Context.assert(input);
  const publication = publicationIdentity(context);
  const { branch } = publication;
  if (git(root, "rev-parse", "HEAD") !== context.RELEASE_SOURCE) {
    throw new Error("Wrong release checkout.");
  }
  assertRecovery(context);
  const endpoint = `repos/${repository}/actions/runs/${publication.runId}/attempts/${publication.runAttempt}`;
  assertPublication(api(endpoint), api(`${endpoint}/jobs?per_page=100`, true), context);
  assertBranch(branch, context.RELEASE_SOURCE);
  const merge = versionMerge(root, context.RELEASE_SOURCE);
  const pages = Pull.array()
    .array()
    .assert(api(`repos/${repository}/commits/${merge}/pulls?per_page=100`, true));
  const matches = pages
    .flat()
    .filter((pr) => pr.merge_commit_sha === merge && pr.merged_at !== null);
  if (matches.length !== 1) {
    throw new Error("Release commit must have one associated merged version PR.");
  }
  const pr = mergedPull(matches[0], branch);
  const base = parent(root, merge);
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
  assertRecovery(context);
  const integrateSource = type("'true' | 'false'").assert(env.INTEGRATE_RELEASE_SOURCE ?? "false");
  if (integrateSource === "true" && context.GITHUB_REF !== "refs/heads/main") {
    throw new Error("Source integration is available only for reconciliation recovery on main.");
  }
  const publication = publicationIdentity(context);
  const { branch } = publication;
  const event: unknown = JSON.parse(
    readFileSync(join(root, ".release-artifacts", "sync-proof", "event.json"), "utf8"),
  );
  const identity = versionPrIdentity(event, context.RELEASE_ACTOR);
  const merge = versionMerge(root, context.RELEASE_SOURCE);
  if (!identity || identity.source !== parent(root, merge)) {
    throw new Error("Version proof source changed.");
  }
  const proofBase = join(root, "proof-base");
  const proofHead = join(root, "proof-head");
  checkVersionPr(proofBase, proofHead, event, context.RELEASE_ACTOR);
  if (git(root, "rev-parse", `${merge}^{tree}`) !== git(proofHead, "rev-parse", "HEAD^{tree}")) {
    throw new Error("Release merge tree differs from the authenticated generated version PR.");
  }
  const mainRoot = join(root, "main-work");
  const main = git(mainRoot, "rev-parse", "HEAD");
  assertBranch("main", main);
  assertBranch(branch, context.RELEASE_SOURCE);
  const hotfixes = selectedHotfixes(root, context.RELEASE_SOURCE, hotfixPrs, branch);
  const result = prepareReconciliation(
    mainRoot,
    main,
    identity.source,
    context.RELEASE_SOURCE,
    hotfixes,
    join(root, ".release-artifacts", "sync-candidate"),
    { versionMerge: merge, publication, integrateSource: integrateSource === "true" },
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
