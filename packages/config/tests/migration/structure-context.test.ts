import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { CssDocConfigFile } from "../../src/index.ts";
import {
  migrateConfigFiles,
  migrateConfigText,
  recordCssDocConfigMigrationResolution,
} from "../../src/migrate.ts";
import {
  inheritedConfigRefs,
  parseInheritedConfig,
} from "../../src/migration/structure-context.ts";
import { withProject } from "./project.ts";

test("rejects malformed inherited configurations and non-string extends entries", () => {
  for (const source of ["null", "[]", "{"]) {
    expect(() => parseInheritedConfig(source, "base.json")).toThrow(
      "Cannot parse config base.json",
    );
  }

  expect(() => inheritedConfigRefs({ extends: ["./base.json", 1] }, "child.json")).toThrow(
    "Invalid extends in child.json",
  );
  expect(inheritedConfigRefs({}, "child.json")).toEqual([]);
});

test("reports an unmigrated parent and clears the issue after that parent is migrated", () => {
  withProject((root) => {
    writeFileSync(join(root, "base.json"), "{}");
    writeFileSync(join(root, "cssdoc.json"), '{"extends":["./base.json"]}');
    const first = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
    });
    const child = first.report.files[0];

    expect(child).toMatchObject({
      status: "needs-review",
      issues: [expect.objectContaining({ code: "unsupported-config-setting" })],
    });
    expect(child?.issues[0]?.reason).toContain("base.json");

    const resumed = migrateConfigFiles({
      root,
      files: ["base.json"],
      sourceVersion: "0.20.x",
      resume: true,
    });

    expect(resumed.report.files.find(({ path }) => path === "cssdoc.json")).toMatchObject({
      status: "migrated",
      issues: [],
    });
  });
});

test.each([
  ["base.json", "cssdoc.json"],
  ["cssdoc.json", "base.json"],
])("reports a selected parent that couldn't migrate regardless of write order", (...files) => {
  withProject((root) => {
    writeFileSync(join(root, "base.json"), '{"structureIgnore":"invalid"}');
    writeFileSync(join(root, "cssdoc.json"), '{"extends":["./base.json"]}');
    const result = migrateConfigFiles({ root, files, sourceVersion: "0.20.x" });
    const child = result.report.files.find(({ path }) => path === "cssdoc.json");

    expect(child?.status).toBe("needs-review");
    expect(child?.issues.some(({ reason }) => reason.includes("base.json"))).toBe(true);
  });
});

test("rechecks parent versions when recovering a pending child journal", () => {
  withProject((root) => {
    const childPath = join(root, "cssdoc.json");
    const source = '{"extends":["./base.json"]}';
    writeFileSync(join(root, "base.json"), "{}");
    writeFileSync(childPath, source);
    const planned = migrateConfigText(source, {
      path: "cssdoc.json",
      sourceVersion: "0.20.x",
    }).report.files[0];
    writeFileSync(
      join(root, ".cssdoc-migration-journal.json"),
      JSON.stringify({
        journalVersion: 1,
        sourceVersion: "0.20.x",
        targetVersion: "1.0",
        files: [{ file: planned, state: "pending" }],
      }),
    );
    const result = migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true });

    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(result.report.files[0]?.issues[0]?.reason).toContain("base.json");
    expect(readFileSync(childPath, "utf8")).toContain('"configVersion": 1');
  });
});

test.each([
  ["base.json", "cssdoc.json"],
  ["cssdoc.json", "base.json"],
])("preserves additive structure-ignore lists regardless of migration order", (...files) => {
  withProject((root) => {
    writeFileSync(
      join(root, "base.json"),
      JSON.stringify({ structureIgnore: ["vendor-*", "shared"] }),
    );
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({
        extends: ["./base.json"],
        structureIgnore: ["shared", "utility"],
      }),
    );
    const result = migrateConfigFiles({ root, files, sourceVersion: "0.20.x" });
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleOptions.structureIgnore).toEqual(["vendor-*", "shared", "utility"]);
    expect(result.report.files.find(({ path }) => path === "cssdoc.json")?.changes).toEqual([
      "Moved structureIgnore to ruleOptions.structureIgnore and preserved inherited patterns.",
    ]);
    expect(result.report.files.every(({ issues }) => issues.length === 0)).toBe(true);
    expect(
      migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true }).changedFiles,
    ).toEqual([]);
  });
});

test("reports an unresolved inherited list instead of dropping legacy patterns", () => {
  withProject((root) => {
    const source = JSON.stringify({ extends: ["./missing.json"], structureIgnore: ["utility"] });
    writeFileSync(join(root, "cssdoc.json"), source);
    const result = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
    });
    const issue = result.report.files[0]?.issues.find((item) =>
      item.reason.includes("Cannot preserve structureIgnore"),
    );

    expect(issue?.code).toBe("unsupported-config-setting");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toContain('"structureIgnore"');
  });
});

test.each([
  ["first.json", "second.json", "cssdoc.json"],
  ["cssdoc.json", "second.json", "first.json"],
])("preserves inherited structure-ignore patterns from multiple parents", (...files) => {
  withProject((root) => {
    writeFileSync(join(root, "first.json"), JSON.stringify({ structureIgnore: ["first"] }));
    writeFileSync(join(root, "second.json"), JSON.stringify({ structureIgnore: ["second"] }));
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({ extends: ["./first.json", "./second.json"] }),
    );
    const result = migrateConfigFiles({
      root,
      files,
      sourceVersion: "0.20.x",
    });

    expect(result.report.files.every(({ issues }) => issues.length === 0)).toBe(true);

    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleOptions.structureIgnore).toEqual(["first", "second"]);
  });
});

test("a resumed migration refuses changed inherited configuration", () => {
  withProject((root) => {
    const basePath = join(root, "base.json");
    const base = JSON.stringify({ structureIgnore: ["vendor-*"] });
    const source = JSON.stringify({ extends: ["./base.json"], structureIgnore: ["local"] });
    writeFileSync(basePath, base);
    writeFileSync(join(root, "cssdoc.json"), source);
    const planned = migrateConfigText(source, {
      path: "cssdoc.json",
      sourceVersion: "0.20.x",
      inheritedStructureIgnore: ["vendor-*"],
    }).report.files[0];
    const digest = (value: string): string => createHash("sha256").update(value).digest("hex");
    writeFileSync(
      join(root, ".cssdoc-migration-journal.json"),
      JSON.stringify({
        journalVersion: 1,
        sourceVersion: "0.20.x",
        targetVersion: "1.0",
        files: [
          {
            state: "pending",
            file: {
              ...planned,
              structureIgnoreContext: {
                inherited: ["vendor-*"],
                dependencies: [{ id: digest(basePath), sha256: digest(base) }],
              },
            },
          },
        ],
      }),
    );
    writeFileSync(basePath, JSON.stringify({ structureIgnore: ["changed-*"] }));
    const result = migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true });

    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(result.report.files[0]?.issues.map(({ code }) => code)).toContain("file-changed");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(source);
  });
});

test("resuming with a newly selected child preserves the parents' original additive semantics", () => {
  withProject((root) => {
    writeFileSync(join(root, "first.json"), JSON.stringify({ structureIgnore: ["first"] }));
    writeFileSync(join(root, "second.json"), JSON.stringify({ structureIgnore: ["second"] }));
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({ extends: ["./first.json", "./second.json"], structureIgnore: ["local"] }),
    );
    migrateConfigFiles({ root, files: ["first.json", "second.json"], sourceVersion: "0.20.x" });
    const result = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
      resume: true,
    });

    expect(result.report.files.every(({ issues }) => issues.length === 0)).toBe(true);

    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleOptions.structureIgnore).toEqual(["first", "second", "local"]);
  });
});

test("refuses a child migration when a migrated parent's legacy operation is unavailable", () => {
  withProject((root) => {
    writeFileSync(
      join(root, "base.json"),
      JSON.stringify({ configVersion: 1, ruleOptions: { structureIgnore: ["vendor-*"] } }),
    );
    const source = JSON.stringify({ extends: ["./base.json"], structureIgnore: ["local"] });
    writeFileSync(join(root, "cssdoc.json"), source);
    const result = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
    });

    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(result.report.files[0]?.issues[0]?.reason).toContain("Missing legacy structureIgnore");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(source);
  });
});

test("does not rewrite a rule-options reset that would erase inherited structure patterns", () => {
  withProject((root) => {
    writeFileSync(join(root, "base.json"), JSON.stringify({ structureIgnore: ["vendor-*"] }));
    const source = JSON.stringify({ extends: ["./base.json"], ruleOptions: null });
    writeFileSync(join(root, "cssdoc.json"), source);
    const result = migrateConfigFiles({
      root,
      files: ["base.json", "cssdoc.json"],
      sourceVersion: "0.20.x",
    });

    expect(result.report.files.find(({ path }) => path === "cssdoc.json")?.status).toBe(
      "needs-review",
    );
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(source);
  });
});

test("manual edits invalidate saved legacy operations before migrating a dependent", () => {
  withProject((root) => {
    writeFileSync(
      join(root, "base.json"),
      JSON.stringify({ structureIgnore: ["old"], unsupported: true }),
    );
    const first = migrateConfigFiles({ root, files: ["base.json"], sourceVersion: "0.20.x" });
    const file = first.report.files[0];

    expect(file?.legacyStructureIgnore).toEqual({ kind: "add", patterns: ["old"] });

    const edited = JSON.stringify({ configVersion: 1, ruleOptions: { structureIgnore: ["new"] } });
    writeFileSync(join(root, "base.json"), edited);
    const reviewed = recordCssDocConfigMigrationResolution(first.report, {
      path: "base.json",
      content: edited,
      resolvedIssueIds: (file?.issues ?? []).map(({ id }) => id),
      issueRanges: {},
    });

    expect(reviewed.files[0]?.legacyStructureIgnore).toBeUndefined();

    writeFileSync(join(root, ".cssdoc-migration-report.json"), JSON.stringify(reviewed));
    const child = JSON.stringify({ extends: ["./base.json"], structureIgnore: ["local"] });
    writeFileSync(join(root, "cssdoc.json"), child);
    const resumed = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
      resume: true,
    });

    expect(resumed.report.files.find(({ path }) => path === "cssdoc.json")?.status).toBe(
      "needs-review",
    );
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(child);
  });
});

test.each([
  [[], ["vendor-*"]],
  [null, undefined],
])("preserves legacy empty and null structure-ignore behavior", (local, expected) => {
  withProject((root) => {
    writeFileSync(join(root, "base.json"), JSON.stringify({ structureIgnore: ["vendor-*"] }));
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({ extends: ["./base.json"], structureIgnore: local }),
    );
    const result = migrateConfigFiles({
      root,
      files: ["base.json", "cssdoc.json"],
      sourceVersion: "0.20.x",
    });

    expect(result.report.files.every(({ issues }) => issues.length === 0)).toBe(true);

    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(config.getErrorSummary()).toBe("");
    expect(config.ruleOptions.structureIgnore).toEqual(expected);
  });
});
