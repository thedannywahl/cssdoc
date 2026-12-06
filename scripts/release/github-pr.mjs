import { execFileSync, spawnSync } from "node:child_process";

const unprotected = /^gh: Branch not protected \(HTTP 404\)\s*$/;
export const run = (command, args, options = {}) =>
  execFileSync(command, args, { encoding: "utf8", ...options }).trim();
export const api = (path, paginate = false) =>
  JSON.parse(run("gh", ["api", path, ...(paginate ? ["--paginate", "--slurp"] : [])]));

function validReviewPolicy(reviews) {
  const bypass = reviews?.bypass_pull_request_allowances;
  return (
    reviews &&
    reviews.required_approving_review_count === 0 &&
    reviews.require_code_owner_reviews !== true &&
    reviews.require_last_push_approval !== true &&
    (!bypass || Object.values(bypass).every((entries) => entries.length === 0))
  );
}

export function assertProtection(settings, protection) {
  const checks = protection?.required_status_checks;
  const names = new Set([
    ...(checks?.contexts ?? []),
    ...(checks?.checks ?? []).map((check) => check.context),
  ]);
  const validChecks =
    checks?.strict === true && names.has("ci-gate") && names.has("changeset-gate");
  if (settings.allow_auto_merge !== true || !validChecks || !validBranchPolicy(protection)) {
    throw new Error(
      "Release branch protection and auto-merge must be configured before opening a version PR.",
    );
  }
}

function validBranchPolicy(protection) {
  return (
    validReviewPolicy(protection?.required_pull_request_reviews) &&
    protection.enforce_admins?.enabled === true &&
    protection.allow_force_pushes?.enabled === false &&
    protection.allow_deletions?.enabled === false
  );
}

function validRuleChecks(rule) {
  const checks = rule.parameters?.required_status_checks;
  if (rule.parameters?.strict_required_status_checks_policy !== true || !Array.isArray(checks)) {
    return false;
  }
  return ["ci-gate", "changeset-gate"].every((context) =>
    checks.some((check) => check.context === context && check.integration_id === 15_368),
  );
}

function completeRuleset(rules) {
  return (
    rules.some((rule) => rule.type === "deletion") &&
    rules.some((rule) => rule.type === "non_fast_forward") &&
    rules.some(
      (rule) =>
        rule.type === "pull_request" && rule.parameters?.required_approving_review_count === 0,
    ) &&
    rules.some((rule) => rule.type === "required_status_checks" && validRuleChecks(rule))
  );
}

function rulesetEndpoint(repository, rule) {
  if (!Number.isSafeInteger(rule.ruleset_id) || rule.ruleset_id < 1) return undefined;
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

function groupRulesets(repository, rules) {
  const groups = new Map();
  for (const rule of rules) {
    const endpoint = rulesetEndpoint(repository, rule);
    if (endpoint) groups.set(endpoint, [...(groups.get(endpoint) ?? []), rule]);
  }
  return groups;
}

function noRequiredApprovals(rules) {
  return rules.every((rule) => rule.type !== "pull_request" || noApprovalRule(rule.parameters));
}

function noApprovalRule(parameters) {
  return (
    parameters?.required_approving_review_count === 0 &&
    parameters.require_code_owner_review !== true &&
    parameters.require_last_push_approval !== true &&
    !(parameters.required_reviewers?.length > 0)
  );
}

function activeWithoutBypass(endpoint) {
  const details = api(endpoint);
  return (
    details.enforcement === "active" &&
    details.target === "branch" &&
    Array.isArray(details.bypass_actors) &&
    details.bypass_actors.length === 0
  );
}

function protectedByRuleset(repository, pages) {
  if (!Array.isArray(pages) || pages.some((page) => !Array.isArray(page))) {
    throw new Error("Invalid effective branch rules response.");
  }
  const rules = pages.flat();
  if (!noRequiredApprovals(rules)) {
    throw new Error("Branch rules require approvals; release automation requires zero.");
  }
  for (const [endpoint, group] of groupRulesets(repository, rules)) {
    if (completeRuleset(group) && activeWithoutBypass(endpoint)) return true;
  }
  return false;
}

function classicProtection(repository, branch) {
  const endpoint = `repos/${repository}/branches/${encodeURIComponent(branch)}/protection`;
  const result = spawnSync("gh", ["api", endpoint], { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status === 0) return JSON.parse(result.stdout);
  if (unprotected.test(result.stderr)) return null;
  throw new Error(`Unable to read classic branch protection (gh exit ${result.status}).`);
}

export function assertBranchProtection(repository, branch) {
  const settings = api(`repos/${repository}`);
  const pages = api(
    `repos/${repository}/rules/branches/${encodeURIComponent(branch)}?per_page=100`,
    true,
  );
  if (settings.allow_auto_merge === true && protectedByRuleset(repository, pages)) return;
  assertProtection(settings, classicProtection(repository, branch));
}

export function assertCreatedPr(root, url, repository, actor, branch, base) {
  const pr = JSON.parse(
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
    pr.author?.login !== actor ||
    pr.headRepository?.nameWithOwner !== repository ||
    pr.headRefName !== branch ||
    pr.baseRefName !== base
  ) {
    throw new Error("Created PR identity doesn't match the authenticated request.");
  }
}

export function createGeneratedPr(
  root,
  { repository, actor, branch, base, title, body, existsError },
) {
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
  return url;
}
