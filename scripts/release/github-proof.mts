import { execFileSync } from "node:child_process";

import { type } from "arktype";

/** Repository allowed to produce release artifacts. */
export const repository = "thedannywahl/cssdoc";
/** Definition of repository identity. */
const repoDefinition = { full_name: "string" } as const;
/** Minimal repository identity. */
export const Repo: type.instantiate<typeof repoDefinition> = type(repoDefinition);
/** Definition of the untrusted PR event. */
const pullEventDefinition = {
  repository: { full_name: "string" },
  pull_request: {
    user: { login: "string" },
    base: { ref: "string", sha: "string", repo: { full_name: "string" } },
    head: { ref: "string", sha: "string", repo: [{ full_name: "string" }, "|", "null"] },
  },
} as const;
/** Server-owned fields used to authenticate generated PRs. */
export const PullEvent: type.instantiate<typeof pullEventDefinition> = type(pullEventDefinition);
/** Definition of the workflow run response. */
const workflowRunDefinition = {
  id: "number",
  run_attempt: "number",
  path: "string",
  head_sha: "string",
  head_branch: "string",
  event: "string",
  repository: { full_name: "string" },
  head_repository: { full_name: "string" },
  status: "string",
  conclusion: "string | null",
} as const;
/** Authoritative workflow run fields. */
export const WorkflowRun: type.instantiate<typeof workflowRunDefinition> =
  type(workflowRunDefinition);
/** Definition of paginated job results. */
const jobPagesDefinition = [
  { jobs: [{ name: "string", status: "string", conclusion: "string | null" }, "[]"] },
  "[]",
] as const;
/** Paginated workflow job results. */
export const JobPages: type.instantiate<typeof jobPagesDefinition> = type(jobPagesDefinition);

/** Read Git metadata without a shell. */
export const git = (root: string, ...args: string[]): string =>
  execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 100 * 1024 * 1024 }).trim();

/** Read GitHub API data without exposing credentials. */
export const api = (path: string, paginate = false): unknown =>
  JSON.parse(
    execFileSync("gh", ["api", path, ...(paginate ? ["--paginate", "--slurp"] : [])], {
      encoding: "utf8",
      maxBuffer: 100 * 1024 * 1024,
    }),
  );

/** Verify author, repository, and target branch. */
export function matchesPullIdentity(
  event: typeof PullEvent.infer,
  actor: string | undefined,
  base: string,
): boolean {
  const pr = event.pull_request;
  return Boolean(
    actor &&
    event.repository.full_name === repository &&
    pr.user.login === actor &&
    pr.head.repo?.full_name === repository &&
    pr.base.repo.full_name === repository &&
    pr.base.ref === base,
  );
}

/** Match an authoritative run to its generated PR identity. */
export function matchesWorkflow(
  run: typeof WorkflowRun.infer,
  identity: { runId: number; runAttempt: number },
  path: string,
): boolean {
  return (
    run.id === identity.runId &&
    run.run_attempt === identity.runAttempt &&
    run.path === path &&
    run.head_branch === "release/1.0" &&
    run.event === "workflow_dispatch" &&
    run.repository.full_name === repository &&
    run.head_repository.full_name === repository &&
    ["in_progress", "completed"].includes(run.status) &&
    (run.status !== "completed" || run.conclusion === "success")
  );
}

/** Reject unsafe workflow run numbers parsed from generated branch names. */
export function runNumbers(match: RegExpExecArray): { runId: number; runAttempt: number } {
  const runId = Number(match[1]);
  const runAttempt = Number(match[2]);
  if (!Number.isSafeInteger(runId) || !Number.isSafeInteger(runAttempt)) {
    throw new TypeError("Generated PR workflow identity is invalid.");
  }
  return { runId, runAttempt };
}
