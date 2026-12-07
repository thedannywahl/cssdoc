import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";
import { parse } from "yaml";

const release = parse(
  readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8"),
);
const docs = parse(readFileSync(new URL("../.github/workflows/docs.yml", import.meta.url), "utf8"));
const dispatcher = parse(
  readFileSync(new URL("../.github/workflows/release-dispatch.yml", import.meta.url), "utf8"),
);
const ci = parse(readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8"));

test("requires exact-source read-only validation before OIDC publication without rebuild fallbacks", () => {
  expect(Object.keys(release.on)).toEqual(["workflow_dispatch"]);

  const verify = release.jobs["verify-assets"];

  expect(verify.permissions).toEqual({ contents: "read", actions: "read" });
  expect(verify.steps[0].run).toContain('"$GITHUB_SHA" != "$CSSDOC_RELEASE_SHA"');
  expect(verify.steps[0].run).toContain("refs/heads/release/*");
  expect(release.env.CSSDOC_CI_BRANCH).toBe("${{ github.ref_name }}");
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

  const attachment = release.jobs.publish.steps.find((step) => step.name === "GitHub Release");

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
    expect(parse(step.with["run-install"]).args).toEqual(["--ignore-scripts"]);
  }
  const publishers = release.jobs["publish-extension"];

  expect(publishers.needs).toBe("publish");
  expect(publishers.environment).toBe("release");

  const ovsx = publishers.steps.find((step) => step.id === "ovsx");

  expect(ovsx.if).toBeUndefined();
  expect(ovsx["continue-on-error"]).toBe(true);
  expect(ovsx.run).toBe("vp exec -F cssdoc-vscode ovsx publish cssdoc.vsix --trusted-publishing");

  const preview = ci.jobs.verify.steps.find(
    (step) => step.name === "Package preview VSIX candidate",
  );

  expect(preview.if).toBe("steps.candidate.outputs.prerelease == 'true'");
  expect(preview.run).toBe("vp run ext:package:preview");

  const report = publishers.steps.find((step) => step.name === "Report Marketplace failure");

  expect(report.if).toContain("steps.ovsx.outcome");
  expect(report.run).toContain("exit 1");
});

test("authorizes source before executing candidate docs code and deploys already-tested bytes with separate permissions", () => {
  expect(docs.jobs.authorize.permissions).toEqual({ contents: "read", actions: "read" });
  expect(
    docs.jobs.authorize.steps.find((step) => step.uses?.startsWith("actions/checkout@")).with.ref,
  ).toBeUndefined();
  expect(docs.jobs.consume.needs).toBe("authorize");
  expect(docs.jobs.consume.permissions).toEqual({ contents: "read", actions: "read" });
  expect(
    docs.jobs.consume.steps.find((step) => step.uses?.startsWith("actions/checkout@")).with.ref,
  ).toBe("${{ inputs.source-sha }}");

  const command = docs.jobs.consume.steps.find(
    (step) => step.name === "Consume exact search-verified documentation",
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
  expect(docs.jobs.deploy.steps[0].run).toContain('"$current" != "$DOCS_SOURCE_SHA"');
  expect(docs.jobs.deploy.steps[0].run).toContain("exit 1");
});

test("retains opt-in stable Zed registry PRs without rebuilding or exposing credentials to validation", () => {
  const job = release.jobs["update-zed-registry"];

  expect(job.needs).toBe("publish");
  expect(job.if).toContain("ZED_REGISTRY_UPDATE_ENABLED");
  expect(job.if).toContain("needs.publish.outputs.prerelease != 'true'");
  expect(
    job.steps.find((step) => step.name === "Verify registry candidate without registry credentials")
      .env.GH_TOKEN,
  ).toBe("${{ github.token }}");

  const update = job.steps.find(
    (step) => step.name === "Create or update Zed registry pull request",
  );

  expect(update.env.CSSDOC_RELEASE_TAG).toBe("v${{ needs.publish.outputs.version }}");
  expect(update.run).toContain("bash scripts/update-zed-registry.sh");
});

test("authorizes workflow-run source before candidate execution and isolates dispatch write permissions", () => {
  const { plan } = dispatcher.jobs;

  expect(plan.permissions).toEqual({ contents: "read", actions: "read" });

  const authorize = plan.steps.findIndex((step) => step.run === "vp run artifacts:authorize");
  const candidate = plan.steps.findIndex((step) => step.with?.ref);

  expect(authorize).toBeGreaterThan(-1);
  expect(authorize).toBeLessThan(candidate);
  expect(plan.steps[candidate].with.ref).toBe("${{ github.event.workflow_run.head_sha }}");
  expect(plan.steps.find((step) => step.id === "plan").run).toContain("release:dispatch-plan");

  const { dispatch } = dispatcher.jobs;

  expect(dispatch.permissions).toEqual({ contents: "read", actions: "write" });
  expect(dispatch.steps.every((step) => !step.uses)).toBe(true);
  expect(dispatch.steps[0].run).toContain('"$current" != "$SOURCE_SHA"');
  expect(dispatch.steps[0].run).toContain("release.yml");
  expect(dispatch.steps[0].run).toContain('--ref "$SOURCE_BRANCH"');
  expect(dispatch.steps[0].run).toContain("docs.yml");
  expect(dispatch.steps[0].run).not.toContain("vp run");
});
