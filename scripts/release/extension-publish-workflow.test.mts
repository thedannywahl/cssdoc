import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

const workflow = readFileSync(
  new URL("../../.github/workflows/release.yml", import.meta.url),
  "utf8",
);
const job = workflow.split("\n  publish-extension:\n")[1]?.split("\n  package-zed:\n")[0];

function step(name: string): string {
  const section = job?.split(`      - name: ${name}\n`)[1]?.split("\n      - name: ")[0];
  if (!section) throw new Error(`Missing extension release step: ${name}`);
  return section;
}

test("publishes stable and preview VSIX files with trusted identities", () => {
  expect(job).toContain("      id-token: write");
  expect(job).not.toMatch(/VSCE_PAT|OVSX_PAT/u);

  const stable = step("Publish to VS Code Marketplace (best-effort)");

  expect(stable).toContain("if: ${{ needs.publish.outputs.prerelease != 'true' }}");
  expect(stable).toContain("continue-on-error: true");
  expect(stable).toContain("targets=(darwin-arm64 darwin-x64 linux-arm64 linux-x64 win32-x64)");
  expect(stable).toContain('--target "${targets[@]}" --packagePath "${packages[@]}" --oidc');

  const preview = step("Publish preview to VS Code Marketplace (best-effort)");

  expect(preview).toContain("if: ${{ needs.publish.outputs.prerelease == 'true' }}");
  expect(preview).toContain("continue-on-error: true");
  expect(preview).toContain(
    '--pre-release --target "${targets[@]}" --packagePath "${packages[@]}" --oidc',
  );

  const openVsx = step("Publish to Open VSX");

  expect(openVsx).not.toContain("if:");
  expect(openVsx).toContain("continue-on-error: true");
  expect(openVsx).toContain(
    '--target "${targets[@]}" --packagePath "${packages[@]}" --trusted-publishing',
  );
  expect(step("Report Marketplace failure")).toContain("steps.ovsx.outcome == 'failure'");
  expect(workflow).toContain(".release-artifacts/verified/cssdoc-*.vsix");
  expect(workflow).toContain(".release-artifacts/verified/cssdoc-zed-*.tar.gz");
});

test.each([
  "Publish to VS Code Marketplace (best-effort)",
  "Publish preview to VS Code Marketplace (best-effort)",
  "Publish to Open VSX",
])("%s uses OIDC-based publisher calls for every target", (name) => {
  const section = step(name);

  expect(section).toContain("vp exec -F cssdoc-vscode");
  expect(section).toContain(name === "Publish to Open VSX" ? "--trusted-publishing" : "--oidc");
});
