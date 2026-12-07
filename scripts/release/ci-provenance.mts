import { execFileSync } from "node:child_process";
import { env } from "node:process";

import { type } from "arktype";

import { CandidateBranch, ReleaseBranch } from "../release-branch.mts";

/** Explicit candidate identity for dispatch and reusable-workflow consumption. */
const candidateRequestBase = {
  CSSDOC_CI_RUN_ID: "string.integer.parse",
  CSSDOC_CI_RUN_ATTEMPT: "string.integer.parse",
  CSSDOC_RELEASE_SHA: "string.hex == 40",
  CSSDOC_CI_EVENT: "'push' | 'workflow_dispatch'",
} as const;
/** Explicit schema identity keeps isolated declaration generation stable. */
const candidateRequestDefinition: typeof candidateRequestBase & {
  readonly CSSDOC_CI_BRANCH: typeof CandidateBranch;
} = { ...candidateRequestBase, CSSDOC_CI_BRANCH: CandidateBranch };
/** Typed dispatch inputs shared by all consumers. */
export const CandidateRequest: type.instantiate<typeof candidateRequestDefinition> = type(
  candidateRequestDefinition,
);

/** Actions identity recorded by unprivileged candidate production. */
export const ciProvenanceDefinition = {
  repository: "'thedannywahl/cssdoc'",
  workflow: "'.github/workflows/ci.yml'",
  branch: "string",
  event: "'push' | 'pull_request' | 'workflow_dispatch'",
  runId: "number.safe > 0",
  runAttempt: "number.safe > 0",
} as const;
/** Candidate identity isn't trusted until Actions confirms the successful run. */
export const CiProvenance: type.instantiate<typeof ciProvenanceDefinition> =
  type(ciProvenanceDefinition);
/** Required Actions inputs, rejecting absent or malformed identifiers. */
const ActionsEnvironment = type({
  GITHUB_REPOSITORY: "'thedannywahl/cssdoc'",
  GITHUB_WORKFLOW_REF: "string",
  GITHUB_REF: "string",
  GITHUB_REF_NAME: "string",
  GITHUB_SHA: "string.hex == 40",
  GITHUB_EVENT_NAME: "'push' | 'pull_request' | 'workflow_dispatch'",
  GITHUB_RUN_ID: "string.integer.parse",
  GITHUB_RUN_ATTEMPT: "string.integer.parse",
});
/** Server-owned workflow run fields needed for exact-commit authorization. */
const WorkflowRun = type({
  id: "number.safe > 0",
  run_attempt: "number.safe > 0",
  path: "string",
  head_sha: "string",
  head_branch: "string",
  event: "string",
  status: "string",
  conclusion: "string | null",
  repository: { full_name: "string" },
  head_repository: { full_name: "string" },
});
/** Paginated jobs from the specific run attempt, not a similarly named status. */
const JobPages = type({
  jobs: [{ name: "string", status: "string", conclusion: "string | null" }, "[]"],
}).array();
/** A branch ref, not a similarly named tag or a redirect supplied by the candidate. */
const BranchRef = type({ ref: "string", object: { type: "'commit'", sha: "string.hex == 40" } });

/** Fail closed when dispatch or deployment would consume a superseded branch candidate. */
export function assertCandidateBranchHead(input: unknown, sourceSha: string): void {
  const context = CiProvenance.assert(input);
  CandidateBranch.assert(context.branch);
  const ref = BranchRef.assert(
    JSON.parse(
      execFileSync("gh", ["api", `repos/${context.repository}/git/ref/heads/${context.branch}`], {
        encoding: "utf8",
      }),
    ),
  );
  if (ref.ref !== `refs/heads/${context.branch}` || ref.object.sha !== sourceSha) {
    throw new Error("Candidate branch advanced; wait for new exact-source CI.");
  }
}

/** Record CI only when the environment names this workflow and the actual checkout. */
export function candidateCiProvenance(root: string): typeof CiProvenance.infer | undefined {
  if (env.GITHUB_ACTIONS !== "true") return undefined;
  const context = ActionsEnvironment.assert(env);
  const workflow = ".github/workflows/ci.yml";
  if (
    context.GITHUB_WORKFLOW_REF !== `${context.GITHUB_REPOSITORY}/${workflow}@${context.GITHUB_REF}`
  ) {
    throw new Error("Candidate production must run in the CI workflow.");
  }
  const source = execFileSync("git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (source !== context.GITHUB_SHA) {
    throw new Error("CI checkout doesn't match the Actions source SHA.");
  }
  return CiProvenance.assert({
    repository: context.GITHUB_REPOSITORY,
    workflow,
    branch: context.GITHUB_REF_NAME,
    event: context.GITHUB_EVENT_NAME,
    runId: context.GITHUB_RUN_ID,
    runAttempt: context.GITHUB_RUN_ATTEMPT,
  });
}

/** Convert validated dispatch inputs to the same closed producer identity used by CI. */
export function requestedCiProvenance(
  request: typeof CandidateRequest.infer,
): typeof CiProvenance.infer {
  return CiProvenance.assert({
    repository: "thedannywahl/cssdoc",
    workflow: ".github/workflows/ci.yml",
    branch: request.CSSDOC_CI_BRANCH,
    event: request.CSSDOC_CI_EVENT,
    runId: request.CSSDOC_CI_RUN_ID,
    runAttempt: request.CSSDOC_CI_RUN_ATTEMPT,
  });
}

/** Reverify successful trusted-branch CI on every publish or tag-synchronization attempt. */
export function assertSuccessfulCandidateCI(
  input: unknown,
  sourceSha: string,
  branch?: string,
): void {
  const context = CiProvenance.assert(input);
  const expectedBranch =
    branch === undefined ? ReleaseBranch.assert(context.branch) : CandidateBranch.assert(branch);
  if (context.branch !== expectedBranch || context.event === "pull_request") {
    throw new Error(`Consumption requires ${expectedBranch} branch-produced candidates.`);
  }
  const endpoint = `repos/${context.repository}/actions/runs/${context.runId}`;
  const run = WorkflowRun.assert(
    JSON.parse(
      execFileSync("gh", ["api", endpoint], {
        encoding: "utf8",
      }),
    ),
  );
  assertRunIdentity(run, context, sourceSha);
  const pages = JobPages.assert(
    JSON.parse(
      execFileSync(
        "gh",
        [
          "api",
          `${endpoint}/attempts/${context.runAttempt}/jobs?per_page=100`,
          "--paginate",
          "--slurp",
        ],
        { encoding: "utf8" },
      ),
    ),
  );
  const gates = pages.flatMap((page) => page.jobs).filter((job) => job.name === "ci-gate");
  if (gates.length !== 1 || gates[0].status !== "completed" || gates[0].conclusion !== "success") {
    throw new Error("Exact candidate run attempt lacks a successful ci-gate.");
  }
}

/** Reject identity mismatches before querying or trusting aggregate-job evidence. */
function assertRunIdentity(
  run: typeof WorkflowRun.infer,
  context: typeof CiProvenance.infer,
  sourceSha: string,
): void {
  const actual = [
    run.id,
    run.run_attempt,
    run.path,
    run.head_sha,
    run.head_branch,
    run.event,
    run.repository.full_name,
    run.head_repository.full_name,
    run.status,
    run.conclusion,
  ];
  const expected = [
    context.runId,
    context.runAttempt,
    context.workflow,
    sourceSha,
    context.branch,
    context.event,
    context.repository,
    context.repository,
    "completed",
    "success",
  ];
  if (actual.some((value, index) => value !== expected[index])) {
    throw new Error("Candidate CI run isn't successful exact-source trusted-branch evidence.");
  }
}

if (import.meta.main) {
  const request = CandidateRequest.assert(env);
  const context = requestedCiProvenance(request);
  assertSuccessfulCandidateCI(context, request.CSSDOC_RELEASE_SHA, request.CSSDOC_CI_BRANCH);
  assertCandidateBranchHead(context, request.CSSDOC_RELEASE_SHA);
}
