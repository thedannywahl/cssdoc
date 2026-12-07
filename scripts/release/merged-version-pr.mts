import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type } from "arktype";

import { ReleaseBranch } from "../release-branch.mts";
import { checkVersionPr } from "./check-version-pr.mts";

/** Only server-confirmed, same-repository version PRs can authorize a merged release source. */
const MergedPrPages = type({
  number: "number.safe > 0",
  merged_at: "string | null",
  merge_commit_sha: "string | null",
  user: { login: "string" },
  base: { ref: "string", sha: "string.hex == 40", repo: { full_name: "string" } },
  head: { ref: "string", sha: "string.hex == 40", repo: [{ full_name: "string" }, "|", "null"] },
})
  .array()
  .array();

/** Keep proof commands in explicit checkouts without a shell or ambient directory changes. */
function gitAt(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

/** Reuse authenticated preparation proof without modifying the consumer's working tree or index. */
export function checkMergedVersionPr(
  root: string,
  sourceSha: string,
  actor: string | undefined,
  branch: string,
): void {
  ReleaseBranch.assert(branch);
  if (!actor) throw new Error("Set RELEASE_ACTOR before authorizing a generated version merge.");
  const pages = MergedPrPages.assert(
    JSON.parse(
      execFileSync(
        "gh",
        [
          "api",
          `repos/thedannywahl/cssdoc/commits/${sourceSha}/pulls?per_page=100`,
          "--paginate",
          "--slurp",
        ],
        { encoding: "utf8" },
      ),
    ),
  );
  const matches = pages
    .flat()
    .filter((pr) => pr.merged_at !== null && pr.merge_commit_sha === sourceSha);
  if (matches.length !== 1) {
    throw new Error("Release source must belong to exactly one merged version PR.");
  }
  const pr = matches[0];
  if (
    pr.base.ref !== branch ||
    pr.base.repo.full_name !== "thedannywahl/cssdoc" ||
    pr.head.repo?.full_name !== "thedannywahl/cssdoc" ||
    pr.user.login !== actor
  ) {
    throw new Error("Release source isn't an authenticated same-repository version PR.");
  }
  const parents = gitAt(root, ["rev-list", "--parents", "-n", "1", sourceSha]).split(" ");
  if (parents.length !== 2) {
    throw new Error("Generated version PRs require a single-parent squash merge.");
  }
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-merged-version-"));
  try {
    const base = join(directory, "base");
    const head = join(directory, "head");
    for (const checkout of [base, head]) {
      gitAt(root, ["clone", "--quiet", "--shared", "--no-checkout", root, checkout]);
    }
    gitAt(base, ["checkout", "--quiet", "--detach", parents[1]]);
    gitAt(head, [
      "fetch",
      "--quiet",
      "--no-tags",
      "https://github.com/thedannywahl/cssdoc.git",
      `refs/pull/${pr.number}/head`,
    ]);
    if (gitAt(head, ["rev-parse", "FETCH_HEAD"]) !== pr.head.sha) {
      throw new Error("Version PR head changed while obtaining its preparation proof.");
    }
    gitAt(head, ["checkout", "--quiet", "--detach", pr.head.sha]);
    if (
      gitAt(root, ["rev-parse", `${sourceSha}^{tree}`]) !==
      gitAt(head, ["rev-parse", "HEAD^{tree}"])
    ) {
      throw new Error("Merged release source differs from the authenticated version PR head.");
    }
    checkVersionPr(
      base,
      head,
      {
        repository: { full_name: "thedannywahl/cssdoc" },
        pull_request: { ...pr, base: { ...pr.base, sha: parents[1] } },
      },
      actor,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
