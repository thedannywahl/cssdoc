import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  migrateCssDocDirectiveFiles,
  recordMigrationResolution,
} from "../../src/migration-runner.ts";
import { withProject } from "./project.ts";

test("reports configured warnings against the planned project and preserves review state", () => {
  withProject((root) => {
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        sources: ["*.css"],
        rules: { "missing-summary": "warn", "unknown-release-stage": "off" },
      }),
    );
    writeFileSync(
      join(root, "child.css"),
      `/** @component child
 * @stage future
 * @extends base
 * @usage Use this component.
 */
.child {}`,
    );
    writeFileSync(
      join(root, "base.css"),
      "/** @component base - Base.\n * @usage Use the base.\n */\n.base {}",
    );
    const options = { root, files: ["child.css", "base.css"], sourceVersion: "0.20.x" as const };
    const result = migrateCssDocDirectiveFiles(options);
    const issues = result.report.files.find(({ path }) => path === "child.css")?.issues ?? [];
    expect(result.changedFiles).toContain("child.css");
    expect(result.changedFiles).toContain("base.css");
    expect(issues.some(({ reason }) => reason.includes("missing-summary"))).toBe(true);
    expect(issues.some(({ reason }) => reason.includes("unknown-release-stage"))).toBe(false);
    expect(issues.some(({ reason }) => reason.includes("reference-not-found"))).toBe(false);
    const report = readFileSync(join(root, ".cssdoc-source-migration-report.json"), "utf8");
    expect(
      migrateCssDocDirectiveFiles({ root, sourceVersion: "0.20.x", resume: true }).report,
    ).toEqual(result.report);
    expect(readFileSync(join(root, ".cssdoc-source-migration-report.json"), "utf8")).toBe(report);
    writeFileSync(
      join(root, "review.json"),
      JSON.stringify({
        path: "child.css",
        resolvedIssueIds: issues.map(({ id }) => id),
        issueRanges: {},
      }),
    );
    recordMigrationResolution({
      root,
      resolutionPath: "review.json",
      reportPath: ".cssdoc-source-migration-report.json",
      journalPath: ".cssdoc-source-migration-journal.json",
    });
    const reviewed = migrateCssDocDirectiveFiles({ root, sourceVersion: "0.20.x", resume: true });
    expect(reviewed.report.files.find(({ path }) => path === "child.css")?.issues).toEqual([]);
  });
});

test("reports incomplete project checks without guessing missing references", () => {
  withProject((root) => {
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1,"sources":["*.css"]}');
    writeFileSync(
      join(root, "child.css"),
      "/** @component child - Child.\n * @extends missing\n */\n.child {}",
    );
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["child.css", "missing.css"],
      sourceVersion: "0.20.x",
    });
    const issues = result.report.files.find(({ path }) => path === "child.css")?.issues ?? [];
    expect(issues.some(({ reason }) => reason.includes("couldn't be read"))).toBe(true);
    expect(issues.some(({ reason }) => reason.includes("reference-not-found"))).toBe(false);
    expect(result.report.files.find(({ path }) => path === "missing.css")?.issues[0]?.code).toBe(
      "file-missing",
    );
  });
});

test("reports unresolved project references but respects configured suppressions", () => {
  withProject((root) => {
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({ configVersion: 1, sources: ["*.css"] }),
    );
    const css = "/** @component child - Child.\n * @extends missing\n */\n.child {}";
    writeFileSync(join(root, "child.css"), css);
    writeFileSync(
      join(root, "suppressed.css"),
      "/* cssdoc-disable reference-not-found - reviewed */\n" +
        "/** @component other - Other.\n * @extends missing\n */\n.other {}",
    );
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["child.css", "suppressed.css"],
      sourceVersion: "0.20.x",
    });

    expect(
      result.report.files[0]?.issues.some(({ reason }) => reason.includes("reference-not-found")),
    ).toBe(true);
    expect(
      result.report.files[1]?.issues.some(({ reason }) => reason.includes("reference-not-found")),
    ).toBe(false);
  });
});

test.each([
  ['{"configVersion":1,"sources":["other/*.css"]}', "isn't included"],
  ['{"configVersion":1,"rules":{"missing-summary":"invalid"}}', "configuration"],
])("reports when a project check cannot be completed", (configuration, message) => {
  withProject((root) => {
    writeFileSync(join(root, "cssdoc.json"), configuration);
    writeFileSync(join(root, "card.css"), "/** @component card - Card. */\n.card {}");
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css"],
      sourceVersion: "0.20.x",
    });

    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(result.report.files[0]?.issues.some(({ reason }) => reason.includes(message))).toBe(
      true,
    );
  });
});

test("reports an incomplete provider instead of guessing project references", () => {
  withProject((root) => {
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        sources: ["*.css"],
        providers: [{ path: "./missing.json" }],
      }),
    );
    writeFileSync(
      join(root, "card.css"),
      "/** @component card - Card.\n * @extends missing\n */\n.card {}",
    );
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css"],
      sourceVersion: "0.20.x",
    });
    const issues = result.report.files[0]?.issues ?? [];
    expect(issues.some(({ reason }) => reason.includes("Cannot check migrated project"))).toBe(
      true,
    );
    expect(issues.some(({ reason }) => reason.includes("reference-not-found"))).toBe(false);
  });
});

test("reviews files with their nearest project configuration", () => {
  withProject((root) => {
    mkdirSync(join(root, "nested"));
    writeFileSync(
      join(root, "cssdoc.json"),
      '{"configVersion":1,"sources":["*.css"],"rules":{"missing-summary":"off"}}',
    );
    writeFileSync(
      join(root, "nested", "cssdoc.json"),
      '{"configVersion":1,"sources":["*.css"],"rules":{"missing-summary":"warn"}}',
    );
    for (const path of ["card.css", "nested/card.css"]) {
      writeFileSync(join(root, path), "/** @component card */\n.card {}");
    }
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css", "nested/card.css"],
      sourceVersion: "0.20.x",
    });
    expect(
      result.report.files[0]?.issues.some(({ reason }) => reason.includes("missing-summary")),
    ).toBe(false);
    expect(
      result.report.files[1]?.issues.some(({ reason }) => reason.includes("missing-summary")),
    ).toBe(true);
  });
});

test("recovers planned project warnings from an interrupted source journal", () => {
  withProject((root) => {
    const config = join(root, "cssdoc.json");
    const sourcePath = join(root, "card.css");
    const source = "/** @component card\n * @usage Use it.\n */\n.card {}";
    writeFileSync(
      config,
      '{"configVersion":1,"sources":["*.css"],"rules":{"missing-summary":"warn"}}',
    );
    writeFileSync(sourcePath, source);
    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css"],
      sourceVersion: "0.20.x",
    });
    const planned = result.report.files[0];
    expect(planned.issues.some(({ reason }) => reason.includes("missing-summary"))).toBe(true);
    writeFileSync(sourcePath, source);
    writeFileSync(config, '{"configVersion":1,"sources":["*.css"]}');
    unlinkSync(join(root, ".cssdoc-source-migration-report.json"));
    writeFileSync(
      join(root, ".cssdoc-source-migration-journal.json"),
      JSON.stringify({
        journalVersion: 1,
        sourceVersion: "0.20.x",
        targetVersion: "1.0",
        files: [{ file: planned, state: "pending" }],
      }),
    );
    const resumed = migrateCssDocDirectiveFiles({ root, sourceVersion: "0.20.x", resume: true });
    expect(resumed.report.files[0]).toEqual(planned);
  });
});

test.each([
  ["card.scss", "/** @component card */\n.card { // comment\n color: red; }"],
  ["card.less", "/** @component card */\n.card { .mixin(); }"],
  [
    "card.vue",
    '<template><div /></template>\n<style lang="less">/** @component card */ .card { .mixin(); }</style>',
  ],
])("checks configured warnings in %s with its project parser", (filename, source) => {
  withProject((root) => {
    writeFileSync(
      join(root, "cssdoc.json"),
      JSON.stringify({
        configVersion: 1,
        sources: [filename],
        rules: { "missing-summary": "warn" },
      }),
    );
    writeFileSync(join(root, filename), source);
    const result = migrateCssDocDirectiveFiles({
      root,
      files: [filename],
      sourceVersion: "0.20.x",
    });
    expect(
      result.report.files[0]?.issues.some(({ reason }) => reason.includes("missing-summary")),
    ).toBe(true);
  });
});
