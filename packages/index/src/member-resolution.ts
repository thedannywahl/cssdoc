import type { MemberCandidatesResolution } from "./reference-types.ts";

/** Classifies a member candidate list by its cardinality. */
export function resolveMemberCandidates<Candidate>(
  candidates: Candidate[],
): MemberCandidatesResolution<Candidate> {
  if (candidates.length === 0) return { status: "missing" };
  if (candidates.length > 1) return { status: "ambiguous", stage: "member", candidates };
  return { status: "resolved", candidate: candidates[0] };
}
