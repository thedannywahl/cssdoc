import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

const require = createRequire(import.meta.url);
const cli = join(require.resolve("@changesets/cli/package.json"), "../bin.js");
const config = readFileSync(new URL("../.changeset/config.json", import.meta.url), "utf8");

test("Changesets versions the fixed public group without bumping private editor or docs packages", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-changesets-"));
  const packages = [
    { name: "@cssdoc/core", version: "1.0.0-beta.2" },
    { name: "@cssdoc/html", version: "1.0.0-beta.2" },
    { name: "@cssdoc/docs", version: "1.0.0-beta.2", private: true },
    { name: "cssdoc-vscode", version: "0.20.1001", private: true },
  ];
  try {
    mkdirSync(join(root, ".changeset"));
    writeFileSync(join(root, ".changeset/config.json"), config);
    writeFileSync(
      join(root, ".changeset/fixed-group.md"),
      '---\n"@cssdoc/core": patch\n---\n\nFix parser behavior.\n',
    );
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify({ name: "fixture", private: true, workspaces: ["packages/*"] }),
    );
    writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n");
    for (const [index, pkg] of packages.entries()) {
      const directory = join(root, "packages", String(index));
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, "package.json"), JSON.stringify(pkg));
    }
    execFileSync(process.execPath, [cli, "version"], {
      cwd: root,
      env: { ...process.env, NODE_ENV: "test" },
      encoding: "utf8",
      stdio: "inherit",
    });
    const versions = packages.map((_, index) =>
      JSON.parse(readFileSync(join(root, "packages", String(index), "package.json"), "utf8")),
    );

    expect(versions.map((pkg) => pkg.version)).toEqual([
      "1.0.0",
      "1.0.0",
      "1.0.0-beta.2",
      "0.20.1001",
    ]);
    expect(readFileSync(join(root, "packages/0/CHANGELOG.md"), "utf8")).toContain(
      "Fix parser behavior.",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
