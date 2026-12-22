import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";
import { parse } from "yaml";

type WorkflowStep = {
  id?: string;
  name?: string;
  run?: string;
  uses?: string;
  if?: string;
  with: Record<string, unknown>;
  env: Record<string, unknown>;
  "continue-on-error"?: unknown;
};
type WorkflowJob = {
  needs?: unknown;
  environment?: unknown;
  if?: string;
  permissions: Record<string, unknown>;
  steps: WorkflowStep[];
};
type Workflow = {
  on: Record<string, unknown>;
  env?: Record<string, unknown>;
  jobs: Record<string, WorkflowJob>;
};

function requiredStep(
  steps: WorkflowStep[],
  matches: (step: WorkflowStep) => boolean,
  name: string,
): WorkflowStep {
  const step = steps.find((candidate) => matches(candidate));
  if (!step) throw new Error(`Missing workflow step: ${name}`);
  return step;
}

function firstStep(steps: WorkflowStep[], name: string): WorkflowStep {
  const step = steps[0];
  if (step === undefined) throw new Error(`Missing first workflow step: ${name}`);
  return step;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function recordOrEmpty(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function workflowStep(value: unknown): WorkflowStep {
  if (!isRecord(value)) throw new TypeError("Invalid workflow step fixture.");
  return {
    id: optionalString(value.id),
    name: optionalString(value.name),
    run: optionalString(value.run),
    uses: optionalString(value.uses),
    if: optionalString(value.if),
    with: recordOrEmpty(value.with),
    env: recordOrEmpty(value.env),
    "continue-on-error": value["continue-on-error"],
  };
}

function workflowJob(value: unknown): WorkflowJob {
  if (!isRecord(value) || (value.steps !== undefined && !Array.isArray(value.steps))) {
    throw new Error("Invalid workflow job fixture.");
  }
  const rawSteps = value.steps ?? [];
  return {
    needs: value.needs,
    environment: value.environment,
    if: optionalString(value.if),
    permissions: recordOrEmpty(value.permissions),
    steps: rawSteps.map((step) => workflowStep(step)),
  };
}

function workflow(text: string): Workflow {
  const parsed: unknown = parse(text);
  if (
    !isRecord(parsed) ||
    !isRecord(parsed.jobs) ||
    !isRecord(parsed.on) ||
    (parsed.env !== undefined && !isRecord(parsed.env))
  ) {
    throw new Error("Invalid workflow fixture.");
  }
  const jobs = Object.fromEntries(
    Object.entries(parsed.jobs).map(([name, value]) => [name, workflowJob(value)]),
  );
  return {
    on: parsed.on,
    ...(isRecord(parsed.env) ? { env: parsed.env } : {}),
    jobs,
  };
}

const release = workflow(
  readFileSync(new URL("../../.github/workflows/release.yml", import.meta.url), "utf8"),
);
const docs = workflow(
  readFileSync(new URL("../../.github/workflows/docs.yml", import.meta.url), "utf8"),
);
const dispatcher = workflow(
  readFileSync(new URL("../../.github/workflows/release-dispatch.yml", import.meta.url), "utf8"),
);
const ci = workflow(
  readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8"),
);

test("requires exact-source read-only validation before OIDC publication without rebuild fallbacks", () => {
  expect(Object.keys(release.on)).toEqual(["workflow_dispatch"]);

  const verify = release.jobs["verify-assets"];

  expect(verify.permissions).toEqual({ contents: "read", actions: "read" });
  expect(verify.steps[0].run).toContain('"$GITHUB_SHA" != "$CSSDOC_RELEASE_SHA"');
  expect(verify.steps[0].run).toContain("refs/heads/release/*");
  expect(release.env?.CSSDOC_CI_BRANCH).toBe("${{ github.ref_name }}");
  expect(release.jobs.publish.needs).toBe("verify-assets");
  expect(release.jobs.publish.environment).toBe("release");

  const commands = Object.values(release.jobs)
    .flatMap((job) => job.steps ?? [])
    .map((step) => step.run ?? "")
    .join("\n");

  expect(commands).not.toContain("vp run ready");
  expect(commands).not.toContain("vp run build");
  expect(commands).not.toContain("ext:package");
  expect(commands).not.toContain("cargo");

  const attachment = requiredStep(
    release.jobs.publish.steps,
    (step) => step.name === "GitHub Release",
    "GitHub Release",
  );

  expect(attachment.with.body_path).toBe(".release-artifacts/verified/release-notes.md");
  expect(attachment.with.generate_release_notes).toBeUndefined();
  expect(attachment.with.target_commitish).toBe("${{ inputs.source-sha }}");
  expect(release.jobs.docs.needs).toBe("publish");
});

test("disables lifecycle scripts throughout privileged consumers and reports independent marketplace failures", () => {
  const setups = Object.values(release.jobs)
    .flatMap((job) => job.steps ?? [])
    .filter((step) => step.uses?.startsWith("voidzero-dev/setup-vp@"));
  for (const step of setups) {
    const install = step.with["run-install"];
    if (typeof install !== "string") throw new TypeError("Missing Vite+ install arguments.");

    const parsedInstall: unknown = parse(install);
    if (!isRecord(parsedInstall)) throw new TypeError("Invalid Vite+ install arguments.");

    expect(parsedInstall.args).toEqual(["--ignore-scripts"]);
  }
  const publishers = release.jobs["publish-extension"];

  expect(publishers.needs).toBe("publish");
  expect(publishers.environment).toBe("release");

  const ovsx = requiredStep(publishers.steps, (step) => step.id === "ovsx", "ovsx");

  expect(ovsx.if).toBe("${{ needs.publish.outputs.prerelease != 'true' }}");
  expect(ovsx["continue-on-error"]).toBe(true);
  expect(ovsx.run).toContain(
    "packages=(cssdoc-darwin-arm64.vsix cssdoc-darwin-x64.vsix cssdoc-linux-arm64.vsix cssdoc-linux-x64.vsix cssdoc-win32-x64.vsix)",
  );
  expect(ovsx.run).toContain('--packagePath "${packages[@]}" --trusted-publishing');

  const ovsxPreview = requiredStep(
    publishers.steps,
    (step) => step.id === "ovsx-preview",
    "ovsx-preview",
  );

  expect(ovsxPreview.if).toBe("${{ needs.publish.outputs.prerelease == 'true' }}");
  expect(ovsxPreview["continue-on-error"]).toBe(true);
  expect(ovsxPreview.run).toContain("--pre-release");
  expect(ovsxPreview.run).toContain("--trusted-publishing");

  const vscePreview = requiredStep(
    publishers.steps,
    (step) => step.id === "vsce-preview",
    "vsce-preview",
  );

  expect(vscePreview.if).toBe("${{ needs.publish.outputs.prerelease == 'true' }}");
  expect(vscePreview.run).toContain("--pre-release");

  const preview = requiredStep(
    ci.jobs.verify.steps,
    (step) => step.name === "Package preview VSIX candidate",
    "Package preview VSIX candidate",
  );

  expect(preview.if).toBe("steps.candidate.outputs.prerelease == 'true'");
  expect(preview.run).toBe("vp run ext:package:preview");

  const report = requiredStep(
    publishers.steps,
    (step) => step.name === "Report Marketplace failure",
    "Report Marketplace failure",
  );

  expect(report.if).toContain("steps.ovsx.outcome");
  expect(report.run).toContain("exit 1");
});

test("authorizes source before executing candidate docs code and deploys already-tested bytes with separate permissions", () => {
  expect(docs.jobs.authorize.permissions).toEqual({ contents: "read", actions: "read" });
  expect(
    requiredStep(
      docs.jobs.authorize.steps,
      (step) => step.uses?.startsWith("actions/checkout@") ?? false,
      "authorization checkout",
    ).with.ref,
  ).toBeUndefined();
  expect(docs.jobs.consume.needs).toBe("authorize");
  expect(docs.jobs.consume.permissions).toEqual({ contents: "read", actions: "read" });
  expect(
    requiredStep(
      docs.jobs.consume.steps,
      (step) => step.uses?.startsWith("actions/checkout@") ?? false,
      "consumer checkout",
    ).with.ref,
  ).toBe("${{ inputs.source-sha }}");

  const command = requiredStep(
    docs.jobs.consume.steps,
    (step) => step.name === "Consume exact search-verified documentation",
    "documentation consumer",
  ).run;

  expect(command).toContain("artifacts:consume --docs");
  expect(command).not.toContain("build");
  expect(command).not.toContain("test");
  expect(docs.jobs.deploy.permissions).toEqual({
    contents: "read",
    pages: "write",
    "id-token": "write",
  });
  expect(docs.jobs.deploy.needs).toBe("consume");

  const deployStep = firstStep(docs.jobs.deploy.steps, "documentation deploy");

  expect(deployStep.run).toContain('"$current" != "$DOCS_SOURCE_SHA"');
  expect(deployStep.run).toContain("exit 1");
});

test("retains opt-in stable Zed registry PRs without rebuilding or exposing credentials to validation", () => {
  const job = release.jobs["update-zed-registry"];

  expect(job.needs).toBe("publish");
  expect(job.if).toContain("ZED_REGISTRY_UPDATE_ENABLED");
  expect(job.if).toContain("needs.publish.outputs.prerelease != 'true'");
  expect(
    requiredStep(
      job.steps,
      (step) => step.name === "Verify registry candidate without registry credentials",
      "registry verification",
    ).env.GH_TOKEN,
  ).toBe("${{ github.token }}");

  const update = requiredStep(
    job.steps,
    (step) => step.name === "Create or update Zed registry pull request",
    "registry pull request",
  );

  expect(update.env.CSSDOC_RELEASE_TAG).toBe("v${{ needs.publish.outputs.version }}");
  expect(update.run).toContain("bash scripts/editor/update-zed-registry.sh");
});

test("authorizes workflow-run source before candidate execution and isolates dispatch write permissions", () => {
  const { plan } = dispatcher.jobs;

  expect(plan.permissions).toEqual({ contents: "read", actions: "read" });

  const authorize = plan.steps.findIndex((step) => step.run === "vp run artifacts:authorize");
  const candidate = plan.steps.findIndex((step) => step.with?.ref !== undefined);

  expect(authorize).toBeGreaterThan(-1);
  expect(authorize).toBeLessThan(candidate);

  if (candidate === -1) throw new Error("Missing candidate checkout.");

  expect(plan.steps[candidate].with.ref).toBe("${{ github.event.workflow_run.head_sha }}");
  expect(requiredStep(plan.steps, (step) => step.id === "plan", "dispatch plan").run).toContain(
    "release:dispatch-plan",
  );

  const { dispatch } = dispatcher.jobs;

  expect(dispatch.permissions).toEqual({ contents: "read", actions: "write" });
  expect(dispatch.steps.every((step) => !step.uses)).toBe(true);

  const dispatchStep = firstStep(dispatch.steps, "workflow dispatch");

  expect(dispatchStep.run).toContain('"$current" != "$SOURCE_SHA"');
  expect(dispatchStep.run).toContain("release.yml");
  expect(dispatchStep.run).toContain('--ref "$SOURCE_BRANCH"');
  expect(dispatchStep.run).toContain("docs.yml");
  expect(dispatchStep.run).not.toContain("vp run");
});
