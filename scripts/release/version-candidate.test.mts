import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, test, vi } from "vite-plus/test";
import { parse } from "yaml";

import { assertPreparationRun, checkVersionPr, versionPrIdentity } from "./check-version-pr.mts";
import { assertBranchProtection, assertCreatedPr, assertProtection } from "./github-pr.mts";
import { createCandidate, readCandidate, validateCandidate } from "./version-candidate.mts";
import { writeVersionPr } from "./write-version-pr.mts";

const sha = "a".repeat(40);
const head = "b".repeat(40);
const fixtureDirectory = (name: string): string => {
  const directory = resolve(".test-tmp", `${name}-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  return directory;
};
const event = (branch = "release/1.0") => ({
  repository: { full_name: "thedannywahl/cssdoc" },
  pull_request: {
    user: { login: "release-bot" },
    base: { ref: branch, sha, repo: { full_name: "thedannywahl/cssdoc" } },
    head: {
      ref: `changeset-release/${branch.replace("/", "-")}-123-2`,
      sha: head,
      repo: { full_name: "thedannywahl/cssdoc" },
    },
  },
});
type VersionIdentity = NonNullable<ReturnType<typeof versionPrIdentity>>;
function versionIdentity(branch = "release/1.0"): VersionIdentity {
  const identity = versionPrIdentity(event(branch), "release-bot");
  if (!identity) throw new Error("Expected a generated version PR identity.");
  return identity;
}

test("requires configured actor, same repository, exact target, and generated branch", () => {
  const identity = versionIdentity();

  expect(identity).toEqual({ source: sha, head, branch: "release/1.0", runId: 123, runAttempt: 2 });

  const changes: Array<(input: ReturnType<typeof event>) => void> = [
    (e) => {
      e.pull_request.user.login = "attacker";
    },
    (e) => {
      e.pull_request.head.repo.full_name = "attacker/cssdoc";
    },
    (e) => {
      e.pull_request.base.repo.full_name = "attacker/cssdoc";
    },
    (e) => {
      e.pull_request.base.ref = "main";
    },
    (e) => {
      e.pull_request.base.sha = "bad";
    },
  ];
  for (const change of changes) {
    const forged = event();
    change(forged);

    expect(() => versionPrIdentity(forged, "release-bot")).toThrow("identity");
  }

  expect(() => versionPrIdentity(event(), undefined)).toThrow("identity");

  const ordinary = event();
  ordinary.pull_request.head.ref = "changeset-release/release-1.0";

  expect(versionPrIdentity(ordinary, "release-bot")).toBeUndefined();
  expect(() => checkVersionPr(".", ".", ordinary, "release-bot")).toThrow(
    "Expected an authenticated generated version branch",
  );
});

test("requires exact trusted preparation run and successful job", () => {
  const identity = versionIdentity();
  const run = {
    id: 123,
    run_attempt: 2,
    path: ".github/workflows/release-prepare.yml",
    head_sha: sha,
    head_branch: "release/1.0",
    event: "workflow_dispatch",
    repository: { full_name: "thedannywahl/cssdoc" },
    head_repository: { full_name: "thedannywahl/cssdoc" },
    status: "in_progress",
    conclusion: null,
  };
  const jobs = [{ jobs: [{ name: "prepare", status: "completed", conclusion: "success" }] }];

  expect(() => assertPreparationRun(run, jobs, identity)).not.toThrow();

  const future = versionIdentity("release/2.3");

  expect(() =>
    assertPreparationRun({ ...run, head_branch: "release/2.3" }, jobs, future),
  ).not.toThrow();
  expect(() => assertPreparationRun(run, jobs, future)).toThrow("producer");

  for (const bad of [
    { ...run, head_sha: head },
    { ...run, event: "pull_request" },
    { ...run, head_branch: "main" },
    { ...run, run_attempt: 1 },
    { ...run, path: ".github/workflows/ci.yml" },
    { ...run, status: "completed", conclusion: "failure" },
  ]) {
    expect(() => assertPreparationRun(bad, jobs, identity)).toThrow("producer");
  }

  expect(() => assertPreparationRun(run, [{ jobs: [] }], identity)).toThrow("preparation job");
  expect(() =>
    assertPreparationRun(run, [{ jobs: [...jobs[0].jobs, ...jobs[0].jobs] }], identity),
  ).toThrow("preparation job");
});

test("binds prepared patch, source, and complete tree; rejects substitutions", () => {
  const root = fixtureDirectory("version-candidate");
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  try {
    git("init", "-q", "-b", "release/1.0");
    git("config", "user.name", "Fixture");
    git("config", "user.email", "fixture@example.invalid");
    writeFileSync(join(root, "package.json"), '{"version":"1"}\n');
    git("add", ".");
    git("-c", "core.hooksPath=/dev/null", "commit", "-qm", "base");
    const source = git("rev-parse", "HEAD");
    writeFileSync(join(root, "package.json"), '{"version":"2"}\n');
    writeFileSync(join(root, "notes.md"), "release\n");
    const directory = join(root, "artifact");
    const metadata = createCandidate(root, source, "rc", directory);
    const { patch } = readCandidate(directory);
    git("reset", "-q", "HEAD", "--", ".");

    expect(() =>
      validateCandidate(root, metadata, patch, source, metadata.tree, metadata.patchSha256),
    ).not.toThrow();
    expect(git("write-tree")).toBe(metadata.tree);

    git("reset", "-q", "HEAD", "--", ".");

    expect(() =>
      validateCandidate(
        root,
        metadata,
        Buffer.from("forged"),
        source,
        metadata.tree,
        metadata.patchSha256,
      ),
    ).toThrow("metadata, source, or checksum");
    expect(() =>
      validateCandidate(
        root,
        { ...metadata, source: sha },
        patch,
        source,
        metadata.tree,
        metadata.patchSha256,
      ),
    ).toThrow("metadata, source, or checksum");
    expect(() =>
      validateCandidate(root, metadata, patch, source, head, metadata.patchSha256),
    ).toThrow("metadata, source, or checksum");

    writeFileSync(join(directory, "extra"), "unexpected");

    expect(() => readCandidate(directory)).toThrow("inventory");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("candidate CLI writes its artifact and output bindings", () => {
  const root = fixtureDirectory("version-cli");
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  try {
    git("init", "-q", "-b", "release/1.0");
    git("config", "user.name", "Fixture");
    git("config", "user.email", "fixture@example.invalid");
    writeFileSync(join(root, "file"), "before");
    git("add", "file");
    git("-c", "core.hooksPath=/dev/null", "commit", "-qm", "base");
    const source = git("rev-parse", "HEAD");
    writeFileSync(join(root, "file"), "after");
    const output = join(root, "output");
    execFileSync(process.execPath, [resolve("scripts/release/version-candidate.mts")], {
      cwd: root,
      env: { ...process.env, GITHUB_SHA: source, RELEASE_MODE: "rc", GITHUB_OUTPUT: output },
    });
    const candidate = readCandidate(join(root, ".release-artifacts/version-candidate"));

    expect(candidate.metadata.source).toBe(source);
    expect(readFileSync(output, "utf8")).toContain(`tree=${candidate.metadata.tree}\n`);
    expect(readFileSync(output, "utf8")).toContain(`hash=${candidate.metadata.patchSha256}\n`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

function fakeGitHub(fixture: string, source: string, branch = "release/1.0"): string {
  const archive = readFileSync(join(fixture, "artifact.zip"));
  const digest = `sha256:${createHash("sha256").update(archive).digest("hex")}`;
  const repo = { full_name: "thedannywahl/cssdoc" };
  const run = {
    id: 123,
    run_attempt: 2,
    path: ".github/workflows/release-prepare.yml",
    head_sha: source,
    head_branch: branch,
    event: "workflow_dispatch",
    repository: repo,
    head_repository: repo,
    status: "in_progress",
    conclusion: null,
  };
  const jobs = [{ jobs: [{ name: "prepare", status: "completed", conclusion: "success" }] }];
  const artifacts = [
    {
      artifacts: [
        {
          id: 7,
          name: "version-candidate-2",
          expired: false,
          digest,
          workflow_run: { id: 123, head_sha: source, head_branch: branch },
        },
      ],
    },
  ];
  const bin = join(fixture, "bin");
  mkdirSync(bin);
  const script = `#!/usr/bin/env node
import { readFileSync } from "node:fs";
const endpoint = process.argv[3];
if (endpoint.endsWith("/artifacts/7/zip")) process.stdout.write(readFileSync(${JSON.stringify(join(fixture, "artifact.zip"))}));
else if (endpoint.includes("/jobs?")) process.stdout.write(${JSON.stringify(JSON.stringify(jobs))});
else if (endpoint.includes("/artifacts?")) process.stdout.write(${JSON.stringify(JSON.stringify(artifacts))});
else process.stdout.write(${JSON.stringify(JSON.stringify(run))});
`;
  writeFileSync(join(bin, "gh"), script);
  chmodSync(join(bin, "gh"), 0o755);
  return bin;
}

function fakeWriterGitHub(
  fixture: string,
  source: string,
  protection: unknown,
  branch: string,
): string {
  const bin = join(fixture, "bin");
  mkdirSync(bin);
  const script = `#!/usr/bin/env node
import { appendFileSync } from "node:fs";
const args = process.argv.slice(2);
appendFileSync(${JSON.stringify(join(fixture, "gh.log"))}, args.join(" ") + "\\n");
const endpoint = args[1];
if (args[0] === "api" && endpoint === "user") console.log(JSON.stringify({login:"release-bot"}));
else if (args[0] === "api" && endpoint.endsWith("/protection")) console.log(${JSON.stringify(JSON.stringify(protection))});
else if (args[0] === "api" && endpoint.includes("/rules/branches/")) console.log(JSON.stringify([[]]));
else if (args[0] === "api" && endpoint.includes("/git/ref/")) console.log(JSON.stringify({object:{sha:${JSON.stringify(source)}}}));
else if (args[0] === "api") console.log(JSON.stringify({allow_auto_merge:true}));
else if (args[0] === "pr" && args[1] === "create") console.log("https://github.com/thedannywahl/cssdoc/pull/42");
else if (args[0] === "pr" && args[1] === "view") console.log(JSON.stringify({
  author:{login:"release-bot"}, headRepository:{nameWithOwner:"thedannywahl/cssdoc"},
  headRefName:${JSON.stringify(`changeset-release/${branch.replace("/", "-")}-123-2`)}, baseRefName:${JSON.stringify(branch)}
}));
`;
  writeFileSync(join(bin, "gh"), script);
  chmodSync(join(bin, "gh"), 0o755);
  return bin;
}

function assertVersionGateCli(
  fixture: string,
  trusted: string,
  candidate: string,
  proofEvent: unknown,
): void {
  const root = join(fixture, "cli-base");
  execFileSync("git", ["clone", "-q", trusted, root]);
  execFileSync("git", ["clone", "-q", candidate, join(root, "gate-candidate")]);
  const eventPath = join(fixture, "event.json");
  writeFileSync(eventPath, JSON.stringify(proofEvent));
  const output = execFileSync(
    process.execPath,
    [resolve("scripts/release/check-version-pr.mts"), "--version"],
    {
      cwd: root,
      env: { ...process.env, GITHUB_EVENT_PATH: eventPath, RELEASE_ACTOR: "release-bot" },
      encoding: "utf8",
    },
  );

  expect(output).toContain("authenticated exact generated version output");
}

test.each(["release/1.0", "release/2.3"])(
  "authenticates the exact generated tree on %s",
  (branch) => {
    const fixture = fixtureDirectory("version-proof");
    const producer = join(fixture, "producer");
    const trusted = join(fixture, "trusted");
    const candidate = join(fixture, "candidate");
    const artifact = join(fixture, "artifact");
    const originalPath = process.env.PATH;
    const git = (root: string, ...args: string[]) =>
      execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
    try {
      mkdirSync(producer);
      git(producer, "init", "-q", "-b", branch);
      git(producer, "config", "user.name", "Fixture");
      git(producer, "config", "user.email", "fixture@example.invalid");
      writeFileSync(join(producer, "package.json"), '{"version":"1"}\n');
      git(producer, "add", ".");
      git(producer, "-c", "core.hooksPath=/dev/null", "commit", "-qm", "base");
      const source = git(producer, "rev-parse", "HEAD");
      git(fixture, "clone", "-q", producer, trusted);
      writeFileSync(join(producer, "package.json"), '{"version":"2"}\n');
      const metadata = createCandidate(producer, source, "rc", artifact);
      execFileSync("zip", [
        "-q",
        "-j",
        join(fixture, "artifact.zip"),
        join(artifact, "version.json"),
        join(artifact, "version.patch"),
      ]);
      git(producer, "-c", "core.hooksPath=/dev/null", "commit", "-qm", "version");
      const headSha = git(producer, "rev-parse", "HEAD");
      git(fixture, "clone", "-q", producer, candidate);
      const proofEvent = event(branch);
      proofEvent.pull_request.base.sha = source;
      proofEvent.pull_request.head.sha = headSha;
      const bin = fakeGitHub(fixture, source, branch);
      process.env.PATH = `${bin}:${originalPath ?? ""}`;

      expect(() => checkVersionPr(trusted, candidate, proofEvent, "release-bot")).not.toThrow();
      expect(git(trusted, "write-tree")).toBe(metadata.tree);

      assertVersionGateCli(fixture, trusted, candidate, proofEvent);

      const forged = structuredClone(proofEvent);
      forged.pull_request.head.sha = source;

      expect(() => checkVersionPr(trusted, candidate, forged, "release-bot")).toThrow(
        "exact current base",
      );

      git(trusted, "reset", "-q", "HEAD", "--", ".");
      rmSync(join(trusted, ".release-artifacts"), { recursive: true, force: true });
      appendFileSync(join(fixture, "artifact.zip"), "forged");

      expect(() => checkVersionPr(trusted, candidate, proofEvent, "release-bot")).toThrow(
        "doesn't match its Actions digest",
      );
    } finally {
      process.env.PATH = originalPath;
      rmSync(fixture, { recursive: true, force: true });
    }
  },
);

function assertVersionWriterFailures(
  writer: string,
  input: Parameters<typeof writeVersionPr>[1],
): void {
  for (const bad of [
    { ...input, actor: "" },
    { ...input, repository: "attacker/repo" },
    { ...input, runId: "0" },
    { ...input, attempt: "0" },
  ]) {
    expect(() => writeVersionPr(writer, bad)).toThrow("Configure RELEASE_ACTOR");
  }

  expect(() => writeVersionPr(writer, { ...input, actor: "attacker" })).toThrow("doesn't identify");
  expect(() => writeVersionPr(writer, { ...input, source: sha })).toThrow("advanced");
  expect(() => writeVersionPr(writer, { ...input, hash: "0".repeat(64) })).toThrow("checksum");
  expect(() =>
    assertCreatedPr(
      writer,
      "https://github.com/x/y/pull/42",
      input.repository,
      "attacker",
      "changeset-release/release-1.0-123-2",
      "release/1.0",
    ),
  ).toThrow("identity");
}

test.each(["release/1.0", "release/2.3"])(
  "creates an authenticated version PR on %s without executing candidate code",
  (branch) => {
    const fixture = fixtureDirectory("version-writer");
    const producer = join(fixture, "producer");
    const writer = join(fixture, "writer");
    const origin = join(fixture, "origin.git");
    const artifact = join(fixture, "artifact");
    const originalPath = process.env.PATH;
    const git = (root: string, ...args: string[]) =>
      execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
    try {
      mkdirSync(producer);
      git(producer, "init", "-q", "-b", branch);
      git(producer, "config", "user.name", "Fixture");
      git(producer, "config", "user.email", "fixture@example.invalid");
      writeFileSync(join(producer, "file"), "before");
      git(producer, "add", ".");
      git(producer, "-c", "core.hooksPath=/dev/null", "commit", "-qm", "base");
      const source = git(producer, "rev-parse", "HEAD");
      git(fixture, "clone", "-q", "--bare", producer, origin);
      git(fixture, "clone", "-q", origin, writer);
      writeFileSync(join(producer, "file"), "after");
      writeFileSync(join(producer, "candidate-script"), `touch ${join(fixture, "executed")}\n`);
      const metadata = createCandidate(producer, source, "rc", artifact);
      const protection = {
        required_status_checks: { strict: true, contexts: ["ci-gate", "changeset-gate"] },
        required_pull_request_reviews: { required_approving_review_count: 0 },
        enforce_admins: { enabled: true },
        allow_force_pushes: { enabled: false },
        allow_deletions: { enabled: false },
      };
      process.env.PATH = `${fakeWriterGitHub(fixture, source, protection, branch)}:${originalPath ?? ""}`;
      const input = {
        repository: "thedannywahl/cssdoc",
        branch,
        source,
        actor: "release-bot",
        runId: "123",
        attempt: "2",
        tree: metadata.tree,
        hash: metadata.patchSha256,
        directory: artifact,
      };

      assertVersionWriterFailures(writer, input);

      execFileSync(process.execPath, [resolve("scripts/release/write-version-pr.mts")], {
        cwd: writer,
        env: {
          ...process.env,
          GITHUB_REPOSITORY: input.repository,
          GITHUB_REF: `refs/heads/${branch}`,
          RELEASE_SOURCE: source,
          RELEASE_ACTOR: input.actor,
          GITHUB_RUN_ID: input.runId,
          GITHUB_RUN_ATTEMPT: input.attempt,
          CANDIDATE_TREE: input.tree,
          CANDIDATE_HASH: input.hash,
          CANDIDATE_DIRECTORY: artifact,
        },
      });

      expect(
        git(
          fixture,
          "--git-dir",
          origin,
          "rev-parse",
          `refs/heads/changeset-release/${branch.replace("/", "-")}-123-2^{tree}`,
        ),
      ).toBe(metadata.tree);
      expect(readFileSync(join(fixture, "gh.log"), "utf8")).toContain("pr merge");
      expect(() => readFileSync(join(fixture, "executed"))).toThrow("ENOENT");

      const retry = join(fixture, "retry");
      git(fixture, "clone", "-q", origin, retry);

      expect(() => writeVersionPr(retry, input)).toThrow("already exists");
    } finally {
      process.env.PATH = originalPath;
      rmSync(fixture, { recursive: true, force: true });
    }
  },
);

test("refuses auto-merge without current-base checks, protected PRs, and zero approvals", () => {
  const settings = { allow_auto_merge: true };
  const protection = {
    required_status_checks: { strict: true, contexts: ["ci-gate", "changeset-gate"] },
    required_pull_request_reviews: { required_approving_review_count: 0 },
    enforce_admins: { enabled: true },
    allow_force_pushes: { enabled: false },
    allow_deletions: { enabled: false },
  };

  expect(() => assertProtection(settings, protection)).not.toThrow();
  expect(() =>
    assertProtection(settings, {
      ...protection,
      required_status_checks: {
        strict: true,
        checks: [{ context: "ci-gate" }, { context: "changeset-gate" }],
      },
      required_pull_request_reviews: {
        required_approving_review_count: 0,
        bypass_pull_request_allowances: { users: [] },
      },
    }),
  ).not.toThrow();

  for (const bad of [
    {
      ...protection,
      required_status_checks: { strict: false, contexts: ["ci-gate", "changeset-gate"] },
    },
    { ...protection, required_status_checks: { strict: true, contexts: ["ci-gate"] } },
    { ...protection, required_pull_request_reviews: null },
    { ...protection, required_pull_request_reviews: { required_approving_review_count: 1 } },
    {
      ...protection,
      required_pull_request_reviews: {
        required_approving_review_count: 0,
        require_code_owner_reviews: true,
      },
    },
    {
      ...protection,
      required_pull_request_reviews: {
        required_approving_review_count: 0,
        bypass_pull_request_allowances: { users: ["bot"] },
      },
    },
    { ...protection, enforce_admins: { enabled: false } },
  ]) {
    expect(() => assertProtection(settings, bad)).toThrow("protection");
  }

  expect(() => assertProtection({ allow_auto_merge: false }, protection)).toThrow("protection");
});

function protectionApiFixture(root: string): {
  bin: string;
  check: (data: unknown) => void;
} {
  const file = join(root, "response.json");
  const bin = join(root, "bin");
  mkdirSync(bin);
  const script = `#!/usr/bin/env node
import { readFileSync } from "node:fs";
const data = JSON.parse(readFileSync(${JSON.stringify(file)}, "utf8"));
const endpoint = process.argv[3];
if (endpoint.includes("/rules/branches/")) {
  if (data.rulesError) { console.error(data.rulesError); process.exit(1); }
  console.log(JSON.stringify([data.rules]));
} else if (endpoint.includes("/rulesets/")) {
  if (data.detailsError) { console.error(data.detailsError); process.exit(1); }
  console.log(JSON.stringify(data.details));
} else if (endpoint.endsWith("/protection")) {
  if (data.classicError) { console.error(data.classicError); process.exit(1); }
  console.log(JSON.stringify(data.classic));
} else console.log(JSON.stringify({ allow_auto_merge: true }));
`;
  writeFileSync(join(bin, "gh"), script);
  chmodSync(join(bin, "gh"), 0o755);
  return {
    bin,
    check: (data: unknown) => {
      writeFileSync(file, JSON.stringify(data));
      assertBranchProtection("thedannywahl/cssdoc", "release/1.0");
    },
  };
}

type RulesetRule = { type: string; parameters?: Record<string, unknown> };
type RulesetPolicy = { rules: RulesetRule[]; [key: string]: unknown };
type WorkflowStep = {
  run?: string;
  uses?: string;
  with: Record<string, unknown>;
  env?: Record<string, unknown>;
};
type WorkflowJob = { needs?: unknown; steps: WorkflowStep[] };
type Workflow = {
  on: Record<string, unknown>;
  permissions: Record<string, unknown>;
  jobs: Record<string, WorkflowJob>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRuleset(value: unknown): RulesetPolicy {
  if (!isRecord(value) || !Array.isArray(value.rules)) {
    throw new Error("Invalid release ruleset fixture.");
  }
  const rules = value.rules.map((entry: unknown): RulesetRule => {
    if (
      !isRecord(entry) ||
      typeof entry.type !== "string" ||
      ("parameters" in entry && !isRecord(entry.parameters))
    ) {
      throw new Error("Invalid release ruleset rule fixture.");
    }
    return {
      ...entry,
      type: entry.type,
      ...(isRecord(entry.parameters) ? { parameters: entry.parameters } : {}),
    };
  });
  return { ...value, rules };
}

function readWorkflow(text: string): Workflow {
  const value: unknown = parse(text);
  if (!isRecord(value) || !isRecord(value.jobs)) {
    throw new Error("Invalid workflow fixture.");
  }
  const jobs: Record<string, WorkflowJob> = {};
  for (const [name, entry] of Object.entries(value.jobs)) {
    if (!isRecord(entry) || !Array.isArray(entry.steps) || !entry.steps.every(isRecord)) {
      throw new Error("Invalid workflow job fixture.");
    }
    jobs[name] = {
      needs: entry.needs,
      steps: entry.steps.map((raw: Record<string, unknown>) => ({
        run: typeof raw.run === "string" ? raw.run : undefined,
        uses: typeof raw.uses === "string" ? raw.uses : undefined,
        with: isRecord(raw.with) ? raw.with : {},
        env: isRecord(raw.env) ? raw.env : undefined,
      })),
    };
  }
  if (!isRecord(value.on) || !isRecord(value.permissions)) {
    throw new Error("Invalid workflow settings fixture.");
  }
  return { on: value.on, permissions: value.permissions, jobs };
}

function replaceRequiredChecks(
  rules: RulesetRule[],
  checks: Array<Record<string, unknown>>,
): RulesetRule[] {
  return rules.map((rule) =>
    rule.type === "required_status_checks"
      ? {
          ...rule,
          parameters: { ...rule.parameters, required_status_checks: checks },
        }
      : rule,
  );
}

test("accepts effective no-bypass rulesets or classic protection and fails closed on errors", () => {
  const root = fixtureDirectory("protection-api");
  const originalPath = process.env.PATH;
  const { bin, check } = protectionApiFixture(root);
  process.env.PATH = `${bin}:${originalPath ?? ""}`;
  const policy = readRuleset(
    JSON.parse(
      readFileSync(
        new URL("../../.github/rulesets/release-branches.json", import.meta.url),
        "utf8",
      ),
    ),
  );
  const rules = policy.rules.map((rule) => ({
    ...rule,
    ruleset_id: 17,
    ruleset_source_type: "Repository",
    ruleset_source: "thedannywahl/cssdoc",
  }));
  const classic = {
    required_status_checks: { strict: true, contexts: ["ci-gate", "changeset-gate"] },
    required_pull_request_reviews: { required_approving_review_count: 0 },
    enforce_admins: { enabled: true },
    allow_force_pushes: { enabled: false },
    allow_deletions: { enabled: false },
  };
  const missing = "gh: Branch not protected (HTTP 404)";
  const active = { ...policy, enforcement: "active" };
  try {
    expect(() => check({ rules, details: active, classicError: missing })).not.toThrow();
    expect(() => check({ rules: [], classic })).not.toThrow();
    expect(() => check({ rules: [], classicError: missing })).toThrow("protection");

    const incomplete = rules.filter((rule) => rule.type !== "required_status_checks");

    expect(() => check({ rules: incomplete, classicError: missing })).toThrow("protection");

    const wrongCheck = replaceRequiredChecks(rules, [
      { context: "ci-gate", integration_id: 15_368 },
    ]);

    expect(() => check({ rules: wrongCheck, classicError: missing })).toThrow("protection");

    const wrongIntegration = replaceRequiredChecks(rules, [
      { context: "ci-gate", integration_id: 42 },
      { context: "changeset-gate", integration_id: 42 },
    ]);

    expect(() => check({ rules: wrongIntegration, classicError: missing })).toThrow("protection");

    const approvals = rules.map((rule) =>
      rule.type === "pull_request"
        ? { ...rule, parameters: { ...rule.parameters, require_last_push_approval: true } }
        : rule,
    );

    expect(() => check({ rules: approvals, classic })).toThrow("require approvals");
    expect(() =>
      check({
        rules,
        details: { ...active, bypass_actors: [{ actor_id: 1 }] },
        classicError: missing,
      }),
    ).toThrow("protection");

    const stderr = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    try {
      expect(() => check({ rulesError: "gh: forbidden (HTTP 403)" })).toThrow("Command failed");
      expect(() => check({ rules, detailsError: "gh: forbidden (HTTP 403)" })).toThrow(
        "Command failed",
      );
      expect(stderr).toHaveBeenCalledTimes(2);
      expect(stderr).toHaveBeenCalledWith(expect.stringContaining("gh: forbidden (HTTP 403)"));
    } finally {
      stderr.mockRestore();
    }

    expect(() => check({ rules: [], classicError: "gh: forbidden (HTTP 403)" })).toThrow(
      "Unable to read classic branch protection",
    );
  } finally {
    process.env.PATH = originalPath;
    rmSync(root, { recursive: true, force: true });
  }
});

test("keeps preparation read-only and writer isolated from preparation or candidate execution", () => {
  const workflow = readWorkflow(
    readFileSync(new URL("../../.github/workflows/release-prepare.yml", import.meta.url), "utf8"),
  );
  const gate = readWorkflow(
    readFileSync(new URL("../../.github/workflows/changeset-check.yml", import.meta.url), "utf8"),
  );

  expect(workflow.permissions).toEqual({ contents: "read" });
  expect(workflow.jobs.writer.needs).toBe("prepare");

  const prepare = JSON.stringify(workflow.jobs.prepare);
  const writer = JSON.stringify(workflow.jobs.writer);
  const preparationSteps = workflow.jobs.prepare.steps;

  expect(prepare).not.toContain("RELEASE_TOKEN");
  expect(prepare).not.toContain("id-token");
  expect(
    preparationSteps.findIndex((step) => step.run === "vp run release:check-previous"),
  ).toBeLessThan(
    preparationSteps.findIndex((step) => step.run === 'vp run release "$RELEASE_MODE"'),
  );
  expect(preparationSteps.some((step) => step.run === "vp run release:version-candidate")).toBe(
    true,
  );
  expect(writer).toContain("secrets.RELEASE_TOKEN");

  const writerSteps = workflow.jobs.writer.steps;
  const setup = writerSteps.findIndex((step) => step.uses?.includes("setup-vp"));
  const download = writerSteps.findIndex((step) => step.uses?.includes("download-artifact"));
  const write = writerSteps.findIndex((step) =>
    step.run?.includes("vp run release:write-version-pr"),
  );

  expect(setup).toBeGreaterThan(0);
  expect(writerSteps[0].with.ref).toBe("${{ github.sha }}");
  expect(setup).toBeLessThan(download);
  expect(download).toBeLessThan(write);
  expect(writerSteps[setup].with["run-install"]).toContain("--ignore-scripts");
  expect(writerSteps[setup].env).toBeUndefined();
  expect(writer).not.toContain('vp run release "');
  expect(gate.permissions).toEqual({ contents: "read", actions: "read" });
  expect(Object.keys(gate.on)).toEqual(["pull_request_target"]);
  expect(gate.jobs["changeset-gate"].steps[0].with.ref).toContain("base.sha");

  const { steps } = gate.jobs["changeset-gate"];
  const ordinaryStep = steps.find(
    (step) => step.run === "vp run release:check-version-pr --ordinary",
  );
  const versionStep = steps.find(
    (step) => step.run === "vp run release:check-version-pr --version",
  );
  if (!ordinaryStep || !versionStep?.env) throw new Error("Missing changeset gate steps.");

  expect(ordinaryStep.env).toBeUndefined();
  expect(versionStep.env.GH_TOKEN).toBe("${{ github.token }}");
  expect(steps.some((step) => step.run === "vp run release:check-sync-pr")).toBe(true);
});
