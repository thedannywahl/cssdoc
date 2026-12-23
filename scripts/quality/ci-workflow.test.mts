import { readFileSync } from "node:fs";

import { type } from "arktype";
import { expect, test } from "vite-plus/test";
import { parse } from "yaml";

const Step = type({
  "name?": "string",
  "if?": "string",
  "run?": "string",
  "with?": "Record<string, unknown>",
});
const Workflow = type({
  permissions: "unknown",
  jobs: {
    "[string]": {
      steps: Step.array(),
      "needs?": "string[]",
      "if?": "string",
      "permissions?": "unknown",
    },
  },
});
const workflow = Workflow.assert(
  parse(readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8")),
);

function index(steps: Array<{ name?: string }>, name: string) {
  const found = steps.findIndex((step) => step.name === name);
  if (found === -1) throw new Error(`Missing CI step: ${name}`);
  return found;
}

test("retains editor and docs outputs only after installed and search verification", () => {
  const { steps } = workflow.jobs.verify;
  const upload = index(steps, "Retain verified editor and documentation candidates");

  expect(index(steps, "Verify installed VSIX candidate")).toBeLessThan(upload);
  expect(index(steps, "Verify versioned search")).toBeLessThan(upload);
  expect(index(steps, "Build deployable documentation")).toBeLessThan(
    index(steps, "Verify versioned search"),
  );
  expect(steps[upload].if).toBeUndefined();
  expect(steps[upload].with?.name).toBe("editor-docs-candidates-${{ github.run_attempt }}");
  expect(steps[upload].with?.path).toContain("servers/vscode/cssdoc-*.vsix");
  expect(steps[upload].with?.path).toContain(".release-artifacts/docs-candidate/docs.tar.gz");

  const pack = index(steps, "Pack verified documentation without rebuilding");

  expect(index(steps, "Verify versioned search")).toBeLessThan(pack);
  expect(pack).toBeLessThan(upload);
  expect(steps[upload].with?.path).not.toContain("vscode-test/");
  expect(steps[index(steps, "Verify installed VSIX candidate")].run).toBe(
    "dbus-run-session -- xvfb-run -a vp run ext:test:vsix",
  );
});

test("requires a sealed branch-produced inventory without rebuilding or granting write access", () => {
  const job = workflow.jobs["release-assets"];

  expect(job.needs).toEqual(["verify", "vsix-platforms", "zed-candidate"]);
  expect(job.if).toBe("github.event_name != 'pull_request'");
  expect(job.permissions).toEqual({ contents: "read", actions: "read" });

  const seal = index(job.steps, "Seal exact verified assets from this run attempt");
  const upload = index(job.steps, "Retain sealed release assets");

  expect(seal).toBeLessThan(upload);
  expect(job.steps[seal].run).toBe("vp run artifacts:seal");
  expect(job.steps[upload].with?.name).toBe("release-assets-${{ github.run_attempt }}");
  expect(workflow.jobs["ci-gate"].needs).toContain("release-assets");
  expect(workflow.jobs["ci-gate"].steps[0].if).toContain(
    "(github.event_name != 'pull_request' && needs.release-assets.result != 'success')",
  );
});

test("makes Zed verification required without granting producer write credentials", () => {
  expect(workflow.permissions).toEqual({ contents: "read" });
  expect(workflow.jobs.verify.permissions).toBeUndefined();
  expect(workflow.jobs["zed-candidate"].permissions).toBeUndefined();
  expect(workflow.jobs["ci-gate"].needs).toContain("vsix-platforms");
  expect(workflow.jobs["ci-gate"].steps[0].if).toContain(
    "needs.vsix-platforms.result != 'success'",
  );
  expect(workflow.jobs["ci-gate"].needs).toContain("zed-candidate");
  expect(workflow.jobs["ci-gate"].steps[0].if).toContain("needs.zed-candidate.result != 'success'");

  const { steps } = workflow.jobs["zed-candidate"];
  const upload = index(steps, "Retain verified Zed candidate");

  expect(index(steps, "Test Zed extension")).toBeLessThan(index(steps, "Package Zed candidate"));
  expect(index(steps, "Package Zed candidate")).toBeLessThan(upload);
  expect(steps[upload].if).toBeUndefined();
  expect(steps[upload].with?.name).toBe("zed-candidates-${{ github.run_attempt }}");
});
