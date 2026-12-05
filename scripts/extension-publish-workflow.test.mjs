import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const workflow = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");
const job = workflow.split("\n  publish-extension:\n")[1]?.split("\n  package-zed:\n")[0];

function step(name) {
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
  expect(stable).toContain("vsce publish --no-dependencies --packagePath cssdoc.vsix --oidc");

  const preview = step("Publish preview to VS Code Marketplace (best-effort)");

  expect(preview).toContain("if: ${{ needs.publish.outputs.prerelease == 'true' }}");
  expect(preview).toContain("continue-on-error: true");
  expect(preview).toContain(
    "vsce publish --no-dependencies --pre-release --packagePath cssdoc.vsix --oidc",
  );

  const openVsx = step("Publish to Open VSX");

  expect(openVsx).toContain("if: ${{ needs.publish.outputs.prerelease != 'true' }}");
  expect(openVsx).toContain("ovsx publish cssdoc.vsix --trusted-publishing");
  expect(step("Report Marketplace failure")).toContain(
    "always() && (steps.vsce.outcome == 'failure' || steps.vsce-preview.outcome == 'failure')",
  );
  expect(step("Attach .vsix to the release")).toContain("files: servers/vscode/cssdoc.vsix");
  expect(workflow).toContain("files: dist/cssdoc-zed-*.tar.gz");
});

test.each([
  "Publish to VS Code Marketplace (best-effort)",
  "Publish preview to VS Code Marketplace (best-effort)",
  "Publish to Open VSX",
])("%s forwards OIDC variables to the publisher", (name) => {
  const command = step(name).match(/^ {8}run: (.+)$/mu)?.[1];
  if (!command) throw new Error(`Missing publish command: ${name}`);
  const [runner, exec, filter, pkg, publisher, ...args] = command.split(" ");

  expect([runner, exec, filter, pkg]).toEqual(["vp", "exec", "-F", "cssdoc-vscode"]);

  const env = {
    ...process.env,
    ACTIONS_ID_TOKEN_REQUEST_URL: "https://example.invalid/oidc",
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: "test-token",
  };
  delete env.VSCE_PAT;
  delete env.OVSX_PAT;
  const result = spawnSync(
    runner,
    [
      exec,
      filter,
      pkg,
      "node",
      "-e",
      "console.log(JSON.stringify({args: process.argv.slice(1), url: process.env.ACTIONS_ID_TOKEN_REQUEST_URL, token: process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, cwd: process.cwd()}))",
      "--",
      publisher,
      ...args,
    ],
    { cwd: fileURLToPath(new URL("..", import.meta.url)), env, encoding: "utf8" },
  );
  if (result.status !== 0) throw new Error(result.stderr);

  expect(JSON.parse(result.stdout)).toEqual({
    args: [publisher, ...args],
    url: "https://example.invalid/oidc",
    token: "test-token",
    cwd: fileURLToPath(new URL("../servers/vscode", import.meta.url)),
  });
});
