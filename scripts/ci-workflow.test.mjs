import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";
import { parse } from "yaml";

const workflow = parse(
  readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8"),
);

function index(steps, name) {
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
  expect(steps[upload].with.name).toBe("editor-docs-candidates-${{ github.run_attempt }}");
  expect(steps[upload].with.path).toContain("servers/vscode/cssdoc.vsix");
  expect(steps[upload].with.path).toContain("docs/.vitepress/dist/");
  expect(steps[upload].with.path).not.toContain("vscode-test/");
  expect(steps[index(steps, "Verify installed VSIX candidate")].run).toBe(
    "dbus-run-session -- xvfb-run -a vp run ext:test:vsix",
  );
});

test("makes Zed verification required without granting producer write credentials", () => {
  expect(workflow.permissions).toEqual({ contents: "read" });
  expect(workflow.jobs.verify.permissions).toBeUndefined();
  expect(workflow.jobs["zed-candidate"].permissions).toBeUndefined();
  expect(workflow.jobs["ci-gate"].needs).toContain("zed-candidate");
  expect(workflow.jobs["ci-gate"].steps[0].if).toContain("needs.zed-candidate.result != 'success'");

  const { steps } = workflow.jobs["zed-candidate"];
  const upload = index(steps, "Retain verified Zed candidate");

  expect(index(steps, "Test Zed extension")).toBeLessThan(index(steps, "Package Zed candidate"));
  expect(index(steps, "Package Zed candidate")).toBeLessThan(upload);
  expect(steps[upload].if).toBeUndefined();
  expect(steps[upload].with.name).toBe("zed-candidates-${{ github.run_attempt }}");
});
