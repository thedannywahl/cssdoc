import { JobPages, repository, WorkflowRun } from "./github-proof.mts";
import { ReleaseBranch } from "./release-branch.mts";

/** Server identities required for an active publication or a completed-publication recovery. */
export interface PublicationIdentity {
  source: string;
  branch: string;
  runId: number;
  runAttempt: number;
  completed: boolean;
}

/** GitHub can report a nonterminal workflow status while its jobs are running. */
function matchesPublicationStatus(run: typeof WorkflowRun.infer, completed: boolean): boolean {
  if (completed) return run.status === "completed";
  return (
    ["requested", "waiting", "pending", "queued", "in_progress"].includes(run.status) &&
    run.conclusion === null
  );
}

/** A failed downstream job doesn't invalidate a completed successful publication job. */
export function assertPublishedRun(
  input: unknown,
  jobsInput: unknown,
  expected: PublicationIdentity,
): void {
  const run = WorkflowRun.assert(input);
  const pages = JobPages.assert(jobsInput);
  ReleaseBranch.assert(expected.branch);
  const checks: Array<[string, string | number, string | number]> = [
    ["id", run.id, expected.runId],
    ["run_attempt", run.run_attempt, expected.runAttempt],
    ["path", run.path, ".github/workflows/release.yml"],
    ["head_sha", run.head_sha, expected.source],
    ["head_branch", run.head_branch, expected.branch],
    ["event", run.event, "workflow_dispatch"],
    ["repository", run.repository.full_name, repository],
    ["head_repository", run.head_repository.full_name, repository],
  ];
  const mismatches = checks.filter(([, actual, wanted]) => actual !== wanted).map(([name]) => name);
  if (!matchesPublicationStatus(run, expected.completed)) mismatches.push("status");
  if (mismatches.length > 0) {
    throw new Error(
      `Reconciliation requires the exact ${expected.completed ? "completed" : "active"} release publication workflow. Mismatched fields: ${mismatches.join(", ")} (observed status: ${run.status}).`,
    );
  }
  const jobs = pages.flatMap((page) => page.jobs).filter((job) => job.name === "publish");
  if (jobs.length !== 1 || jobs[0].status !== "completed" || jobs[0].conclusion !== "success") {
    throw new Error("Reconciliation requires successful npm and GitHub publication.");
  }
}
