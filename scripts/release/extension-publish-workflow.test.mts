import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

const workflow = readFileSync(
  new URL("../../.github/workflows/release.yml", import.meta.url),
  "utf8",
);
const ciWorkflow = readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8");
const job = workflow.split("\n  publish-extension:\n")[1]?.split("\n  package-zed:\n")[0];
const packageStep =
  ciWorkflow.split("\n      - name: Package host-native VSIX\n")[1]?.split("\n      - name: ")[0] ??
  "";

function step(name: string): string {
  const section = job?.split(`      - name: ${name}\n`)[1]?.split("\n      - name: ")[0];
  if (!section) throw new Error(`Missing extension release step: ${name}`);
  return section;
}

test("packages prerelease VSIX candidates with prerelease metadata", () => {
  expect(packageStep).toContain("shell: bash");
  expect(packageStep).toContain("version.includes('-')");
  expect(packageStep).toContain("vp run ext:package:preview");
  expect(packageStep).toContain("vp run ext:package");
});

test("publishes stable and preview VSIX files with trusted identities", () => {
  expect(job).toContain("      id-token: write");
  expect(job).not.toMatch(/VSCE_PAT|OVSX_PAT/u);

  const stable = step("Publish to VS Code Marketplace (best-effort)");

  expect(stable).toContain("if: ${{ needs.publish.outputs.prerelease != 'true' }}");
  expect(stable).toContain("continue-on-error: true");
  expect(stable).toContain('--packagePath "${packages[@]}" --oidc');
  expect(stable).not.toContain("--target");

  const preview = step("Publish preview to VS Code Marketplace (best-effort)");

  expect(preview).toContain("if: ${{ needs.publish.outputs.prerelease == 'true' }}");
  expect(preview).toContain("continue-on-error: true");
  expect(preview).toContain('--pre-release --packagePath "${packages[@]}" --oidc');

  const openVsx = step("Publish to Open VSX");

  expect(openVsx).toContain("if: ${{ needs.publish.outputs.prerelease != 'true' }}");
  expect(openVsx).toContain("continue-on-error: true");
  expect(openVsx).toContain('--packagePath "${packages[@]}" --trusted-publishing');
  expect(openVsx).not.toContain("--target");

  const openVsxPreview = step("Publish preview to Open VSX");

  expect(openVsxPreview).toContain("if: ${{ needs.publish.outputs.prerelease == 'true' }}");
  expect(openVsxPreview).toContain(
    '--pre-release --packagePath "${packages[@]}" --trusted-publishing',
  );
  expect(openVsxPreview).not.toContain("--target");
  expect(step("Report Marketplace failure")).toContain("steps.ovsx-preview.outcome == 'failure'");
  expect(workflow).toContain(".release-artifacts/verified/cssdoc-*.vsix");
  expect(workflow).toContain(".release-artifacts/verified/cssdoc-zed-*.tar.gz");
});

test.each([
  "Publish to VS Code Marketplace (best-effort)",
  "Publish preview to VS Code Marketplace (best-effort)",
  "Publish to Open VSX",
  "Publish preview to Open VSX",
])("%s uses OIDC-based publisher calls for every target", (name) => {
  const section = step(name);

  expect(section).toContain("vp exec -F cssdoc-vscode");
  expect(section).toContain(name.includes("Open VSX") ? "--trusted-publishing" : "--oidc");
});

test("retries only a published preview using its exact CI assets and release proof", () => {
  const retry =
    workflow
      .split("\n  retry-extension-publication:\n")[1]
      ?.split("\n  update-zed-registry:\n")[0] ?? "";

  expect(workflow).toContain("retry-extension:");
  expect(workflow).toContain("publication-run-id:");
  expect(workflow).toContain("publication-run-attempt:");
  expect(retry).toContain("if: ${{ inputs.retry-extension == true }}");
  expect(retry).toContain("environment: release");
  expect(retry).toContain("id-token: write");
  expect(retry).toContain("retry-extension-assets.mts");
  expect(retry).toContain("release-work/.release-artifacts/verified/cssdoc-*.vsix");
  expect(retry).toContain(
    'vsce publish --no-dependencies --pre-release --packagePath "${packages[@]}" --oidc --skip-duplicate',
  );
  expect(retry).toContain(
    'ovsx publish --pre-release --packagePath "${packages[@]}" --trusted-publishing --skip-duplicate',
  );
  expect(retry).not.toContain("--target");
  expect(retry).toContain("steps.ovsx-preview.outcome == 'failure'");
});
