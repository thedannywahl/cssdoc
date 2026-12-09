import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { checkChangesets } from "./check-changesets.mts";
import { versionWithChangesets } from "./version-changesets.mts";

const require = createRequire(import.meta.url);
const cli = join(require.resolve("@changesets/cli/package.json"), "../bin.js");
const config = readFileSync(new URL("../../.changeset/config.json", import.meta.url), "utf8");

/** Read the version from a fixture package manifest with a runtime shape check. */
function packageVersion(file: string): string {
  const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!isRecord(parsed) || typeof parsed.version !== "string") {
    throw new TypeError(`Invalid package manifest: ${file}`);
  }
  return parsed.version;
}

/** Narrow unknown JSON to a non-array object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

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
    symlinkSync(
      fileURLToPath(new URL("../../node_modules", import.meta.url)),
      join(root, "node_modules"),
      "dir",
    );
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
      packageVersion(join(root, "packages", String(index), "package.json")),
    );

    expect(versions).toEqual(["1.0.0", "1.0.0", "1.0.0-beta.2", "0.20.1001"]);
    expect(readFileSync(join(root, "packages/0/CHANGELOG.md"), "utf8")).toContain(
      "Fix parser behavior.",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("requires new nonempty notes for shipped changes, not old notes or spoofed version branches", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-changeset-gate-"));
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const commit = () => {
    git("add", ".");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "-qm",
      "test",
    );
  };
  const note = '---\n"@cssdoc/core": patch\n---\n\nFix parser behavior.\n';
  try {
    git("init", "-q", "-b", "main");
    mkdirSync(join(root, ".changeset"));
    mkdirSync(join(root, "packages/core/src"), { recursive: true });
    mkdirSync(join(root, "docs"));
    mkdirSync(join(root, "syntaxes/fixture/grammar"), { recursive: true });
    writeFileSync(join(root, "package.json"), '{"name":"fixture","private":true}');
    writeFileSync(
      join(root, "pnpm-workspace.yaml"),
      "packages:\n  - packages/*\n  - docs\n  - syntaxes/*/*\n",
    );
    writeFileSync(
      join(root, "syntaxes/fixture/grammar/package.json"),
      '{"name":"fixture-syntax","version":"1.0.0","private":true}',
    );
    writeFileSync(
      join(root, "packages/core/package.json"),
      '{"name":"@cssdoc/core","version":"1.0.0-beta.2"}',
    );
    writeFileSync(
      join(root, "docs/package.json"),
      '{"name":"@cssdoc/docs","version":"1.0.0-beta.2","private":true}',
    );
    writeFileSync(
      join(root, "pnpm-lock.yaml"),
      "importers:\n  packages/core: {}\npackages: {}\nsnapshots: {}\n",
    );
    writeFileSync(join(root, ".changeset/config.json"), config);
    writeFileSync(join(root, ".changeset/old.md"), note);
    writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "before";');
    commit();
    const base = git("rev-parse", "HEAD");
    git("switch", "-qc", "changeset-release/main");
    git("branch", "-D", "main");
    writeFileSync(join(root, "packages/core/src/index.ts"), 'export const value = "after";');
    commit();

    expect(() => checkChangesets(root, base)).toThrow("Add a nonempty Changeset for: @cssdoc/core");

    writeFileSync(join(root, ".changeset/empty.md"), "---\n---\n");
    commit();

    expect(() => checkChangesets(root, base)).toThrow("Add a nonempty Changeset for: @cssdoc/core");

    writeFileSync(join(root, ".changeset/new.md"), note);
    commit();

    expect(() => checkChangesets(root, base)).not.toThrow();
    expect(() => checkChangesets(root, "HEAD")).not.toThrow();

    const script = fileURLToPath(new URL("./check-changesets.mts", import.meta.url));
    const valid = spawnSync(process.execPath, [script, "--base", base], {
      cwd: root,
      encoding: "utf8",
    });

    expect(valid.status).toBe(0);

    const missingBase = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf8" });

    expect(missingBase.status).toBe(1);
    expect(missingBase.stderr).toContain("Pass --base");
    expect(() => checkChangesets(root, "missing-ref")).toThrow("Command failed");

    writeFileSync(join(root, ".changeset/new.md"), note + "Uncommitted changes.");

    expect(() => checkChangesets(root, base)).toThrow("Command failed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("adopts beta.2 as rc.1, advances rc.2, and promotes 1.0 without rewriting beta history", async () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-rc-adoption-"));
  const manifests = [
    { name: "@cssdoc/core", version: "1.0.0-beta.2" },
    { name: "@cssdoc/html", version: "1.0.0-beta.2" },
    { name: "@cssdoc/docs", version: "1.0.0-beta.2", private: true },
    { name: "cssdoc-vscode", version: "0.20.1001", private: true },
  ];
  const history = "# @cssdoc/core\n\n## 1.0.0-beta.2\n\nPublished beta notes.\n";
  const writeNote = (name: string, summary: string) =>
    writeFileSync(
      join(root, `.changeset/${name}.md`),
      `---\n"@cssdoc/core": patch\n---\n\n${summary}\n`,
    );
  try {
    mkdirSync(join(root, ".changeset"));
    writeFileSync(join(root, ".changeset/config.json"), config);
    writeFileSync(
      join(root, "package.json"),
      '{"name":"fixture","version":"1.0.0-beta.2","private":true}',
    );
    writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n");
    for (const [index, pkg] of manifests.entries()) {
      mkdirSync(join(root, "packages", String(index)), { recursive: true });
      writeFileSync(join(root, "packages", String(index), "package.json"), JSON.stringify(pkg));
    }
    writeFileSync(join(root, "packages/0/CHANGELOG.md"), history);
    symlinkSync(
      fileURLToPath(new URL("../../node_modules", import.meta.url)),
      join(root, "node_modules"),
      "dir",
    );
    writeNote("first", "First rc improvement.");
    execFileSync(process.execPath, [cli, "pre", "enter", "beta"], { cwd: root });

    await expect(
      versionWithChangesets(root, "rc", (plan, proposed) => {
        expect(proposed).toBe("1.0.0-rc.1");
        expect(plan.changesets[0].summary).toBe("First rc improvement.");
        expect(packageVersion(join(root, "packages/0/package.json"))).toBe("1.0.0-beta.2");

        plan.releases[0].newVersion = "9.9.9";
      }),
    ).resolves.toBe("1.0.0-rc.1");
    expect(readFileSync(join(root, "packages/0/CHANGELOG.md"), "utf8")).toContain(
      history.slice(history.indexOf("##")),
    );

    writeNote("second", "Second rc improvement.");

    await expect(versionWithChangesets(root, "rc")).resolves.toBe("1.0.0-rc.2");
    await expect(
      versionWithChangesets(root, "stable", (plan) => {
        expect(plan.changesets.map((note) => note.summary).sort()).toEqual([
          "First rc improvement.",
          "Second rc improvement.",
        ]);
      }),
    ).resolves.toBe("1.0.0");

    const changelog = readFileSync(join(root, "packages/0/CHANGELOG.md"), "utf8");

    expect(changelog).toContain("## 1.0.0\n");
    expect(changelog).toContain("First rc improvement.");
    expect(changelog).toContain("Second rc improvement.");
    expect(changelog).toContain("Published beta notes.");
    expect(
      manifests.map((_, index) =>
        packageVersion(join(root, "packages", String(index), "package.json")),
      ),
    ).toEqual(["1.0.0", "1.0.0", "1.0.0-beta.2", "0.20.1001"]);
    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("No pending Changesets");
    await expect(versionWithChangesets(root, "stable")).rejects.toThrow("No pending Changesets");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects unsynchronized, invalid, or incomplete public release plans before applying versions", async () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-invalid-release-plan-"));
  const writePackage = (name: string, value: unknown) => {
    mkdirSync(join(root, "packages", name), { recursive: true });
    writeFileSync(join(root, "packages", name, "package.json"), JSON.stringify(value));
  };
  try {
    mkdirSync(join(root, ".changeset"));
    writeFileSync(
      join(root, "package.json"),
      '{"name":"fixture","version":"1.0.0-beta.2","private":true}',
    );
    writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n");
    writeFileSync(join(root, ".changeset/config.json"), config);
    writePackage("docs", { name: "@cssdoc/docs", version: "1.0.0-beta.2", private: true });

    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("synchronized nonempty");

    writePackage("core", { name: "@cssdoc/core" });

    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("version is missing");

    writePackage("core", { name: "@cssdoc/core", version: "1.0.0-beta.2" });
    writePackage("html", { name: "@cssdoc/html", version: "1.0.0-beta.1" });

    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("synchronized nonempty");

    writePackage("html", { name: "@cssdoc/html", version: "1.0.0-beta.2" });
    writeFileSync(
      join(root, ".changeset/config.json"),
      JSON.stringify({ ...JSON.parse(config), access: "private" }),
    );

    await expect(versionWithChangesets(root, "rc")).rejects.toThrow(
      "Invalid Changesets configuration",
    );

    writeFileSync(
      join(root, ".changeset/config.json"),
      JSON.stringify({ ...JSON.parse(config), fixed: [] }),
    );
    writeFileSync(
      join(root, ".changeset/first.md"),
      '---\n"@cssdoc/core": patch\n---\n\nFix the parser.\n',
    );

    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("exactly one fixed public");
    expect(packageVersion(join(root, "packages/core/package.json"))).toBe("1.0.0-beta.2");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
