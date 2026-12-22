import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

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

function fixtureRoot(name: string): string {
  const root = resolve(".test-tmp", `${name}-${randomUUID()}`);
  mkdirSync(root, { recursive: true });
  return root;
}

test("Changesets versions the fixed group including docs without bumping the editor", () => {
  const root = fixtureRoot("cssdoc-changesets");
  const packages = [
    { name: "@cssdoc/core", version: "1.0.0-beta.2" },
    { name: "@cssdoc/html", version: "1.0.0-beta.2" },
    {
      name: "@cssdoc/docs",
      version: "1.0.0-beta.2",
      private: true,
      dependencies: { "@cssdoc/core": "workspace:*" },
    },
    {
      name: "cssdoc-vscode",
      version: "0.20.1001",
      private: true,
      dependencies: { "@cssdoc/core": "workspace:*" },
    },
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

    expect(versions).toEqual(["1.0.0", "1.0.0", "1.0.0", "0.20.1001"]);
    expect(readFileSync(join(root, "packages/0/CHANGELOG.md"), "utf8")).toContain(
      "Fix parser behavior.",
    );
    expect(readFileSync(join(root, "packages/2/CHANGELOG.md"), "utf8")).toContain("@cssdoc/core");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("adopts beta.2 as rc.1, advances rc.2, and promotes 1.0 without rewriting beta history", async () => {
  const root = fixtureRoot("cssdoc-rc-adoption");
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
    expect(packageVersion(join(root, "packages/2/package.json"))).toBe("1.0.0-rc.1");
    expect(packageVersion(join(root, "package.json"))).toBe("1.0.0-rc.1");
    expect(readFileSync(join(root, "packages/0/CHANGELOG.md"), "utf8")).toContain(
      history.slice(history.indexOf("##")),
    );

    writeNote("second", "Second rc improvement.");

    await expect(versionWithChangesets(root, "rc")).resolves.toBe("1.0.0-rc.2");
    expect(packageVersion(join(root, "packages/2/package.json"))).toBe("1.0.0-rc.2");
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
    ).toEqual(["1.0.0", "1.0.0", "1.0.0", "0.20.1001"]);
    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("No pending Changesets");
    await expect(versionWithChangesets(root, "stable")).rejects.toThrow("No pending Changesets");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("starts a new beta channel at beta.1 and advances it with the native counter", async () => {
  const root = fixtureRoot("cssdoc-beta-start");
  const manifests = [
    { name: "@cssdoc/core", version: "1.0.0" },
    { name: "@cssdoc/html", version: "1.0.0" },
    { name: "@cssdoc/docs", version: "1.0.0", private: true },
    { name: "cssdoc-vscode", version: "0.20.1001", private: true },
  ];
  const writeNote = (name: string, type: "minor" | "patch", summary: string) =>
    writeFileSync(
      join(root, `.changeset/${name}.md`),
      `---\n"@cssdoc/core": ${type}\n---\n\n${summary}\n`,
    );
  try {
    mkdirSync(join(root, ".changeset"));
    writeFileSync(join(root, ".changeset/config.json"), config);
    writeFileSync(
      join(root, "package.json"),
      '{"name":"fixture","version":"1.0.0","private":true}',
    );
    writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n");
    for (const [index, pkg] of manifests.entries()) {
      mkdirSync(join(root, "packages", String(index)), { recursive: true });
      writeFileSync(join(root, "packages", String(index), "package.json"), JSON.stringify(pkg));
    }
    symlinkSync(
      fileURLToPath(new URL("../../node_modules", import.meta.url)),
      join(root, "node_modules"),
      "dir",
    );
    writeNote("first", "minor", "First beta improvement.");

    await expect(versionWithChangesets(root, "beta")).resolves.toBe("1.1.0-beta.1");
    expect(JSON.parse(readFileSync(join(root, ".changeset/pre.json"), "utf8"))).toEqual({
      mode: "pre",
      tag: "beta",
    });

    writeNote("second", "patch", "Second beta improvement.");

    await expect(versionWithChangesets(root, "beta")).resolves.toBe("1.1.0-beta.2");
    expect(
      manifests.map((_, index) =>
        packageVersion(join(root, "packages", String(index), "package.json")),
      ),
    ).toEqual(["1.1.0-beta.2", "1.1.0-beta.2", "1.1.0-beta.2", "0.20.1001"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects unsynchronized, invalid, or incomplete release plans before applying versions", async () => {
  const root = fixtureRoot("cssdoc-invalid-release-plan");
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
    writePackage("docs", { name: "@cssdoc/docs", version: "1.0.0-beta.1", private: true });

    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("synchronized nonempty");

    writePackage("docs", { name: "@cssdoc/docs", version: "1.0.0-beta.2", private: true });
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

    await expect(versionWithChangesets(root, "rc")).rejects.toThrow("exactly one fixed workspace");
    expect(packageVersion(join(root, "packages/core/package.json"))).toBe("1.0.0-beta.2");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
