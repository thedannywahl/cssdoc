import { execFileSync, spawnSync } from "node:child_process";

/** Exact GitHub CLI message that represents an absent classic protection policy. */
const unprotected = /^gh: Branch not protected \(HTTP 404\)\s*$/;
/** JSON objects read from GitHub responses. */
type JsonObject = Record<string, unknown>;
/** Optional working directory for trusted local subprocesses. */
type RunOptions = { cwd?: string };
/** Identity and authored content for a release-generated PR. */
type GeneratedPrInput = {
  repository: string;
  actor: string;
  branch: string;
  base: string;
  title: string;
  body: string;
  existsError: string;
};

/** Narrow unknown JSON to a non-array object. */
function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Return an object when a value has the expected JSON object shape. */
function object(value: unknown): JsonObject | undefined {
  return isObject(value) ? value : undefined;
}

/** Parse one GitHub JSON object and reject every other top-level shape. */
function parseObject(value: string): JsonObject {
  const parsed: unknown = JSON.parse(value);
  if (!isObject(parsed)) throw new Error("GitHub returned an invalid object.");
  return parsed;
}

/** Run a command and return trimmed UTF-8 output, preserving command failures. */
export const run = (command: string, args: string[], options: RunOptions = {}): string =>
  execFileSync(command, args, { encoding: "utf8", ...options }).trim();
/** Read one GitHub API response as untrusted JSON. */
export const api = (path: string, paginate = false): unknown =>
  JSON.parse(run("gh", ["api", path, ...(paginate ? ["--paginate", "--slurp"] : [])]));

/** Require the authenticated GitHub account to match the configured release actor. */
export function assertReleaseActor(actor: string): void {
  const user = object(api("user"));
  if (user?.login !== actor) {
    throw new Error("RELEASE_TOKEN doesn't identify RELEASE_ACTOR.");
  }
}

/** Require all review controls to permit an automated release PR without bypasses. */
function validReviewPolicy(reviews: JsonObject | undefined): boolean {
  const bypass = object(reviews?.bypass_pull_request_allowances);
  return (
    reviews !== undefined &&
    reviews.required_approving_review_count === 0 &&
    reviews.require_code_owner_reviews !== true &&
    reviews.require_last_push_approval !== true &&
    (!bypass ||
      Object.values(bypass).every((entries) => Array.isArray(entries) && entries.length === 0))
  );
}

/** Assert the classic branch-protection settings required by release automation. */
export function assertProtection(settings: JsonObject, protection: JsonObject | null): void {
  const checks = object(protection?.required_status_checks);
  const contexts = Array.isArray(checks?.contexts) ? checks.contexts : [];
  const namedChecks = Array.isArray(checks?.checks) ? checks.checks : [];
  const names = new Set([
    ...contexts.filter((context): context is string => typeof context === "string"),
    ...namedChecks.flatMap((check) => {
      const context = object(check)?.context;
      return typeof context === "string" ? [context] : [];
    }),
  ]);
  const validChecks =
    checks?.strict === true && names.has("ci-gate") && names.has("changeset-gate");
  if (settings.allow_auto_merge !== true || !validChecks || !validBranchPolicy(protection)) {
    throw new Error(
      "Release branch protection and auto-merge must be configured before opening a version PR.",
    );
  }
}

/** Require the classic branch policy used by release automation. */
function validBranchPolicy(protection: JsonObject | null): boolean {
  return (
    validReviewPolicy(object(protection?.required_pull_request_reviews)) &&
    (
      [
        ["enforce_admins", true],
        ["allow_force_pushes", false],
        ["allow_deletions", false],
      ] as const
    ).every(([field, enabled]) => object(protection?.[field])?.enabled === enabled)
  );
}

/** Require both CI gates in a strict required-status-check ruleset rule. */
function validRuleChecks(rule: JsonObject): boolean {
  const parameters = object(rule.parameters);
  const checks = parameters?.required_status_checks;
  if (parameters?.strict_required_status_checks_policy !== true || !Array.isArray(checks)) {
    return false;
  }
  return ["ci-gate", "changeset-gate"].every((context) =>
    checks.some((check) => {
      const entry = object(check);
      return entry?.context === context && entry.integration_id === 15_368;
    }),
  );
}

/** Require the complete deletion, force-push, review, and CI ruleset policy. */
function completeRuleset(rules: JsonObject[]): boolean {
  return (
    rules.some((rule) => rule.type === "deletion") &&
    rules.some((rule) => rule.type === "non_fast_forward") &&
    rules.some(
      (rule) =>
        rule.type === "pull_request" &&
        object(rule.parameters)?.required_approving_review_count === 0,
    ) &&
    rules.some((rule) => rule.type === "required_status_checks" && validRuleChecks(rule))
  );
}

/** Resolve a ruleset endpoint only when its source identity is authoritative. */
function rulesetEndpoint(repository: string, rule: JsonObject): string | undefined {
  if (
    typeof rule.ruleset_id !== "number" ||
    !Number.isSafeInteger(rule.ruleset_id) ||
    rule.ruleset_id < 1
  ) {
    return undefined;
  }
  if (rule.ruleset_source_type === "Repository" && rule.ruleset_source === repository) {
    return `repos/${repository}/rulesets/${rule.ruleset_id}`;
  }
  if (
    rule.ruleset_source_type === "Organization" &&
    rule.ruleset_source === repository.split("/")[0]
  ) {
    return `orgs/${rule.ruleset_source}/rulesets/${rule.ruleset_id}`;
  }
  return undefined;
}

/** Group effective branch rules by their authoritative repository or organization ruleset. */
function groupRulesets(repository: string, rules: JsonObject[]): Map<string, JsonObject[]> {
  const groups = new Map<string, JsonObject[]>();
  for (const rule of rules) {
    const endpoint = rulesetEndpoint(repository, rule);
    if (endpoint) groups.set(endpoint, [...(groups.get(endpoint) ?? []), rule]);
  }
  return groups;
}

/** Reject effective rules that require any approvals. */
function noRequiredApprovals(rules: JsonObject[]): boolean {
  return rules.every(
    (rule) => rule.type !== "pull_request" || noApprovalRule(object(rule.parameters)),
  );
}

/** Check that one pull-request rule has no approval or reviewer requirements. */
function noApprovalRule(parameters: JsonObject | undefined): boolean {
  return (
    parameters?.required_approving_review_count === 0 &&
    parameters.require_code_owner_review !== true &&
    parameters.require_last_push_approval !== true &&
    !(Array.isArray(parameters.required_reviewers) && parameters.required_reviewers.length > 0)
  );
}

/** Require an active ruleset with no bypass actors. */
function activeWithoutBypass(endpoint: string): boolean {
  const details = object(api(endpoint));
  if (!details) throw new Error("Invalid effective ruleset response.");
  return (
    details.enforcement === "active" &&
    details.target === "branch" &&
    Array.isArray(details.bypass_actors) &&
    details.bypass_actors.length === 0
  );
}

/** Require complete effective branch rules and active no-bypass rulesets. */
function protectedByRuleset(repository: string, pages: unknown): boolean {
  if (!Array.isArray(pages) || pages.some((page) => !Array.isArray(page))) {
    throw new Error("Invalid effective branch rules response.");
  }
  const rulePages = pages.filter((page: unknown): page is unknown[] => Array.isArray(page));
  if (rulePages.length !== pages.length) {
    throw new Error("Invalid effective branch rules response.");
  }
  const rules = rulePages.flatMap((page) => page.filter((rule) => isObject(rule)));
  if (!noRequiredApprovals(rules)) {
    throw new Error("Branch rules require approvals; release automation requires zero.");
  }
  for (const [endpoint, group] of groupRulesets(repository, rules)) {
    if (completeRuleset(group) && activeWithoutBypass(endpoint)) return true;
  }
  return false;
}

/** Read the classic branch-protection endpoint, preserving CLI failures. */
function classicProtection(repository: string, branch: string): JsonObject | null {
  const endpoint = `repos/${repository}/branches/${encodeURIComponent(branch)}/protection`;
  const result = spawnSync("gh", ["api", endpoint], { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status === 0) return parseObject(result.stdout);
  if (unprotected.test(result.stderr)) return null;
  throw new Error(`Unable to read classic branch protection (gh exit ${String(result.status)}).`);
}

/** Require complete branch protections before release automation creates a PR. */
export function assertBranchProtection(repository: string, branch: string): void {
  const settings = object(api(`repos/${repository}`));
  if (!settings) throw new Error("Unable to read repository settings.");
  const pages = api(
    `repos/${repository}/rules/branches/${encodeURIComponent(branch)}?per_page=100`,
    true,
  );
  if (settings.allow_auto_merge === true && protectedByRuleset(repository, pages)) return;
  assertProtection(settings, classicProtection(repository, branch));
}

/** Verify the created PR identity against the authenticated request. */
export function assertCreatedPr(
  root: string,
  url: string,
  repository: string,
  actor: string,
  branch: string,
  base: string,
): void {
  const pr = parseObject(
    execFileSync(
      "gh",
      [
        "pr",
        "view",
        url,
        "--repo",
        repository,
        "--json",
        "author,headRepository,headRefName,baseRefName",
      ],
      { cwd: root, encoding: "utf8" },
    ),
  );
  if (
    object(pr.author)?.login !== actor ||
    object(pr.headRepository)?.nameWithOwner !== repository ||
    pr.headRefName !== branch ||
    pr.baseRefName !== base
  ) {
    throw new Error("Created PR identity doesn't match the authenticated request.");
  }
}

/** Create and request protected auto-merge for a verified generated release PR. */
export function createAutoMergeGeneratedPr(root: string, input: GeneratedPrInput): string {
  const { repository, actor, branch, base, title, body, existsError } = input;
  if (run("git", ["ls-remote", "--heads", "origin", `refs/heads/${branch}`], { cwd: root })) {
    throw new Error(existsError);
  }
  run("git", ["switch", "-c", branch], { cwd: root });
  run(
    "git",
    [
      "-c",
      "core.hooksPath=/dev/null",
      "-c",
      "commit.gpgSign=false",
      "-c",
      `user.name=${actor}`,
      "-c",
      "user.email=release-bot@users.noreply.github.com",
      "commit",
      "-m",
      title,
    ],
    { cwd: root },
  );
  run("gh", ["auth", "setup-git"], { cwd: root });
  run("git", ["-c", "core.hooksPath=/dev/null", "push", "origin", `HEAD:refs/heads/${branch}`], {
    cwd: root,
  });
  const url = run(
    "gh",
    [
      "pr",
      "create",
      "--repo",
      repository,
      "--base",
      base,
      "--head",
      branch,
      "--title",
      title,
      "--body",
      body,
    ],
    { cwd: root },
  );
  assertCreatedPr(root, url, repository, actor, branch, base);
  run("gh", ["pr", "merge", url, "--repo", repository, "--auto", "--squash"], { cwd: root });
  return url;
}
