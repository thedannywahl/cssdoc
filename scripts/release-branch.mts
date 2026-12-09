import { type } from "arktype";

import { releaseChannel } from "./release-version.mts";

/** Canonical maintenance lines exclude channels, leading zeroes, and nested refs. */
const releaseBranch = /^release\/(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
/** Generated identities use canonical positive workflow numbers. */
const positiveInteger = /^[1-9]\d*$/;

/** Shared release-line boundary for preparation, publication, and generated PRs. */
export const ReleaseBranch: type.instantiate<"string"> = type("string").narrow(
  (value, ctx) =>
    releaseBranch.test(value) || ctx.reject({ expected: "a release/<major>.<minor> branch" }),
);
/** Main produces deployable docs, but never authorizes release publication. */
export const CandidateBranch: type.instantiate<"string"> = ReleaseBranch.or("'main'");
/** Require an actual maintenance branch rather than a similarly named tag. */
export const ReleaseRef: type.instantiate<"string"> = type("string").narrow(
  (value, ctx) =>
    (value.startsWith("refs/heads/") && ReleaseBranch.allows(value.slice("refs/heads/".length))) ||
    ctx.reject({ expected: "a refs/heads/release/<major>.<minor> ref" }),
);
/** Reject workflow identifiers outside JavaScript's exact integer range. */
const WorkflowNumbers = type({ runId: "number.safe > 0", runAttempt: "number.safe > 0" });

/** Derive the maintenance line independently of the release's prerelease channel. */
export function releaseBranchFromVersion(version: string): string {
  return ReleaseBranch.assert(`release/${releaseChannel(version).line}`);
}

/** Convert the verified full Actions ref to a canonical branch name. */
export function releaseBranchFromRef(ref: string): string {
  return ReleaseRef.assert(ref).slice("refs/heads/".length);
}

/** Reject a version prepared or consumed on a different maintenance line. */
export function assertReleaseBranchVersion(branch: string, version: string): void {
  if (ReleaseBranch.assert(branch) !== releaseBranchFromVersion(version)) {
    throw new Error(`Release version ${version} doesn't belong to ${branch}.`);
  }
}

/** Parse generated PR provenance without treating an arbitrary branch prefix as authority. */
export function generatedReleaseIdentity(
  value: string,
  kind: "changeset-release" | "reconcile",
): { branch: string; runId: number; runAttempt: number } | undefined {
  const prefix = `${kind}/release-`;
  if (!value.startsWith(prefix)) return undefined;
  const parts = value.slice(prefix.length).split("-");
  if (
    parts.length !== 3 ||
    !ReleaseBranch.allows(`release/${parts[0]}`) ||
    !positiveInteger.test(parts[1]) ||
    !positiveInteger.test(parts[2])
  ) {
    return undefined;
  }
  return {
    branch: `release/${parts[0]}`,
    ...WorkflowNumbers.assert({ runId: Number(parts[1]), runAttempt: Number(parts[2]) }),
  };
}

/** Bind both generated PR kinds to their originating line, run, and attempt. */
export function generatedReleaseBranch(
  branch: string,
  kind: "changeset-release" | "reconcile",
  runId: string,
  attempt: string,
): string {
  ReleaseBranch.assert(branch);
  const value = `${kind}/${branch.replace("/", "-")}-${runId}-${attempt}`;
  if (!generatedReleaseIdentity(value, kind)) throw new Error("Invalid generated PR identity.");
  return value;
}

/** Allow local preparation on the maintenance branch or its generated version branch. */
export function preparationBranch(branch: string): string {
  const generated = generatedReleaseIdentity(branch, "changeset-release");
  if (generated) return generated.branch;
  const prefix = "changeset-release/release-";
  return ReleaseBranch.assert(
    branch.startsWith(prefix) ? `release/${branch.slice(prefix.length)}` : branch,
  );
}
