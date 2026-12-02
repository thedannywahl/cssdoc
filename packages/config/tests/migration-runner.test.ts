import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { parseCssDocs } from "@cssdoc/core";
import { applyDirectives, lintModel, type Diagnostic } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import { renderEntry } from "../../../emitters/markdown/src/render.ts";
import { lintCssDocs, lintOptionsForFile } from "../../lint-core/src/index.ts";
import { CssDocConfigFile, loadProject } from "../src/index.ts";
import {
  MigrationStateError,
  migrateCssDocDirectiveFiles,
  migrateCssDocHostConfigFiles,
  migrateConfigFiles,
  migrateConfigText,
  parseCssDocConfigMigrationReport,
  recordCssDocConfigMigrationResolution,
  recordMigrationResolution,
} from "../src/migrate.ts";

function withProject(run: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-config-migration-"));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function resolvedProjectSnapshot(root: string, configFiles: readonly string[]) {
  return configFiles.map((configName) => {
    const project = loadProject(CssDocConfigFile.loadFile(join(root, configName)));
    return {
      config: configName,
      messages: project.messages,
      linkErrors: project.linkErrors.map(({ error, record }) => ({
        error,
        record: record.entry.name,
      })),
      sources: project.workspace.sources.map(({ sourceKey, index }) => ({
        sourceKey,
        modelSha256: createHash("sha256").update(JSON.stringify(index.entries)).digest("hex"),
        records: index.entries.map(
          ({
            name,
            kind,
            className,
            summary,
            modifiers,
            parts,
            states,
            elements,
            cssPropertiesConsumed,
            cssPropertiesDeclared,
            examples,
            structure,
          }) => ({
            name,
            kind,
            className,
            summary,
            modifiers,
            parts,
            states,
            elements,
            cssPropertiesConsumed,
            cssPropertiesDeclared,
            examples,
            structure,
          }),
        ),
        diagnostics: lintModel(index).map(({ rule, severity, tag, record, message }) => ({
          rule,
          severity,
          tag,
          record,
          message,
        })),
        markdown: index.entries.map((entry) =>
          renderEntry(entry, { lookupFor: project.lookupFor }),
        ),
      })),
    };
  });
}

test("reports invalid or missing migration state with stable codes without modifying files", () => {
  withProject((root) => {
    const config = join(root, "cssdoc.json");
    const report = join(root, ".cssdoc-migration-report.json");
    const journal = join(root, ".cssdoc-migration-journal.json");
    const source = '{ "rules": {} }\n';
    const options = { root, sourceVersion: "0.20.x" as const, resume: true };
    writeFileSync(config, source);
    const expectCode = (code: string, path: string) => {
      const run = () => migrateConfigFiles(options);
      expect(run).toThrow(MigrationStateError);
      expect(run).toThrow(expect.objectContaining({ code, path }));
      expect(readFileSync(config, "utf8")).toBe(source);
    };

    expectCode("report-missing", ".cssdoc-migration-report.json");
    writeFileSync(report, "{ invalid");
    expectCode("report-invalid", ".cssdoc-migration-report.json");
    writeFileSync(report, Buffer.from([0xff]));
    expectCode("report-invalid", ".cssdoc-migration-report.json");
    writeFileSync(report, JSON.stringify({ reportVersion: 2 }));
    expectCode("report-version-unsupported", ".cssdoc-migration-report.json");
    rmSync(report);
    writeFileSync(journal, "{}");
    expectCode("journal-invalid", ".cssdoc-migration-journal.json");
    expect(readFileSync(journal, "utf8")).toBe("{}");
  });
});

test("persists and resumes a 0.18 source migration without losing review issues", () => {
  withProject((root) => {
    writeFileSync(join(root, "legacy.css"), "/** @layout shell\n * @alpha\n */ .shell {}");
    const first = migrateCssDocDirectiveFiles({
      root,
      files: ["legacy.css"],
      sourceVersion: "0.18.x",
    });
    expect(first.report.sourceVersion).toBe("0.18.x");
    expect(first.report.files[0]?.status).toBe("needs-review");
    expect(readFileSync(join(root, "legacy.css"), "utf8")).toContain("@component shell");
    const resumed = migrateCssDocDirectiveFiles({ root, sourceVersion: "0.18.x", resume: true });
    expect(resumed.changedFiles).toEqual([]);
    expect(resumed.report).toEqual(first.report);
  });
});

test.each([
  ["button", "cssdoc.json", "button.css"],
  ["tabs-bem", "cssdoc.json", "tabs.css"],
  ["tabs-bare", "cssdoc.jsonc", "tabs.css"],
  ["tabs-rscss", "cssdoc.json", "tabs.css"],
  ["x-banner", "cssdoc.jsonc", "banner.css"],
] as const)("the live %s example no longer needs legacy migration", (scenario, config, css) => {
  withProject((root) => {
    const corpus = fileURLToPath(new URL(`../../../examples/${scenario}/`, import.meta.url));
    for (const name of [config, css]) {
      writeFileSync(join(root, name), readFileSync(join(corpus, name), "utf8"));
    }

    const sourceResult = migrateCssDocDirectiveFiles({
      root,
      files: [css],
      sourceVersion: "0.20.x",
    });
    expect(sourceResult.changedFiles).toEqual([]);
    expect(sourceResult.report.files).toHaveLength(1);
    expect(
      sourceResult.report.files.every(
        (file) => file.status === "unchanged" && file.issues.length === 0,
      ),
    ).toBe(true);

    const configResult = migrateConfigFiles({
      root,
      files: [config],
      sourceVersion: "0.20.x",
    });
    expect(configResult.changedFiles).toEqual([]);
    expect(configResult.report.files).toHaveLength(1);
    expect(configResult.report.files.every((file) => file.status === "unchanged")).toBe(true);
    expect(configResult.report.files.every((file) => file.issues.length === 0)).toBe(true);

    const sourceRerun = migrateCssDocDirectiveFiles({
      root,
      sourceVersion: "0.20.x",
      resume: true,
    });
    expect(sourceRerun.changedFiles).toEqual([]);
    expect(sourceRerun.report).toEqual(sourceResult.report);
  });
});

test("the authoring example loads as a project and documents its CSS surface", () => {
  const corpus = fileURLToPath(new URL("../../../examples/button/", import.meta.url));
  const project = loadProject(CssDocConfigFile.loadFile(join(corpus, "cssdoc.json")));
  expect(project.messages).toEqual([]);
  expect(project.workspace.sources).toHaveLength(1);
  const [{ index }] = project.workspace.sources;
  expect(lintModel(index)).toEqual([]);
  expect(index.entries[0]?.modifiers.map((item) => item.name)).toContain("button--quiet");
  expect(index.entries[0]?.cssPropertiesConsumed.map((item) => item.name)).toContain(
    "--button-radius",
  );
});

test.each([
  ["tabs-bem", "cssdoc.json", "tabs--boxed", "tabs--vertical"],
  ["tabs-bare", "cssdoc.jsonc", "boxed", "vertical"],
  ["tabs-rscss", "cssdoc.json", "-variant-boxed", "-orientation-vertical"],
] as const)(
  "the %s playground preset uses its configured 1.0 grammar",
  (scenario, config, old, replacement) => {
    const corpus = fileURLToPath(new URL(`../../../examples/${scenario}/`, import.meta.url));
    const project = loadProject(CssDocConfigFile.loadFile(join(corpus, config)));
    expect(project.messages).toEqual([]);
    expect(project.workspace.sources).toHaveLength(1);
    const [{ index }] = project.workspace.sources;
    expect(lintModel(index)).toEqual([]);
    expect(
      index.entries[0]?.modifiers.find((modifier) => modifier.name === old)?.deprecated,
    ).toMatchObject({
      canonical: replacement,
    });
  },
);

test("the banner example documents CSS-backed parts and consumed tokens", () => {
  const corpus = fileURLToPath(new URL("../../../examples/x-banner/", import.meta.url));
  const project = loadProject(CssDocConfigFile.loadFile(join(corpus, "cssdoc.jsonc")));
  expect(project.messages).toEqual([]);
  expect(project.workspace.sources).toHaveLength(1);
  const [{ index }] = project.workspace.sources;
  expect(lintModel(index)).toEqual([]);
  expect(index.entries[0]?.parts.map((part) => part.name)).toEqual(["action", "body", "close"]);
  expect(index.entries[0]?.cssPropertiesConsumed.map((token) => token.name)).toEqual([
    "--banner-bg",
    "--banner-fg",
    "--banner-radius",
  ]);
});

test.each([
  ["0.18.x", "../../../docs/archive/0.18/examples/"],
  ["0.20.x", "../../../docs/releases/0.20.1/examples/"],
] as const)("migrates and resumes the frozen %s example corpus", (sourceVersion, location) => {
  withProject((root) => {
    const corpus = fileURLToPath(new URL(location, import.meta.url));
    const files = readdirSync(corpus).toSorted();
    const cssFiles = files.filter((name) => name.endsWith(".css"));
    const configFiles = files.filter((name) => name.endsWith(".json") || name.endsWith(".jsonc"));
    expect(cssFiles).toHaveLength(4);
    expect(configFiles).toHaveLength(4);
    for (const name of files) {
      writeFileSync(join(root, name), readFileSync(join(corpus, name)));
    }

    const config = migrateConfigFiles({ root, files: configFiles, sourceVersion });
    const source = migrateCssDocDirectiveFiles({ root, files: cssFiles, sourceVersion });
    expect({ config: config.report, source: source.report }).toMatchSnapshot("migration report");
    for (const name of cssFiles.filter((file) => file.startsWith("tabs"))) {
      const migrated = readFileSync(join(root, name), "utf8");
      expect(migrated).not.toContain("@summary");
      expect(parseCssDocs(migrated)[0]?.summary).toBe(
        "A tabbed interface — a labelled list of tabs, each revealing a panel.",
      );
    }
    const configResume = migrateConfigFiles({ root, sourceVersion, resume: true });
    const sourceResume = migrateCssDocDirectiveFiles({ root, sourceVersion, resume: true });
    expect(configResume.changedFiles).toEqual([]);
    expect(sourceResume.changedFiles).toEqual([]);
    expect(configResume.report).toEqual(config.report);
    expect(sourceResume.report).toEqual(source.report);
  });
});

test("resolves the migrated frozen 0.20 corpus", () => {
  withProject((root) => {
    const corpus = fileURLToPath(
      new URL("../../../docs/releases/0.20.1/examples/", import.meta.url),
    );
    const files = readdirSync(corpus).toSorted();
    const cssFiles = files.filter((name) => name.endsWith(".css"));
    const configFiles = files.filter((name) => name.endsWith(".json") || name.endsWith(".jsonc"));
    for (const name of files) {
      writeFileSync(join(root, name), readFileSync(join(corpus, name)));
    }

    migrateConfigFiles({ root, files: configFiles, sourceVersion: "0.20.x" });
    migrateCssDocDirectiveFiles({ root, files: cssFiles, sourceVersion: "0.20.x" });
    expect(resolvedProjectSnapshot(root, configFiles)).toMatchSnapshot(
      "resolved models, lint diagnostics, and markdown",
    );
  });
});

test.each([
  ["0.18.x", "../../../docs/archive/0.18/examples/"],
  ["0.20.x", "../../../docs/releases/0.20.1/examples/"],
] as const)(
  "records reviews of the frozen %s corpus against live scenarios",
  (version, location) => {
    withProject((root) => {
      const corpus = fileURLToPath(new URL(location, import.meta.url));
      const files = readdirSync(corpus).toSorted();
      const cssFiles = files.filter((name) => name.endsWith(".css"));
      const configFiles = files.filter((name) => name.endsWith(".json") || name.endsWith(".jsonc"));
      for (const file of files) writeFileSync(join(root, file), readFileSync(join(corpus, file)));
      const config = migrateConfigFiles({ root, files: configFiles, sourceVersion: version });
      const source = migrateCssDocDirectiveFiles({ root, files: cssFiles, sourceVersion: version });
      expect(config.report.files.flatMap(({ issues }) => issues)).toEqual([]);
      let reviewedReport = source.report;
      for (const [file, scenario, liveFile, configFile] of [
        ["tabs.css", "tabs-bem", "tabs.css", "cssdoc.json"],
        ["tabs.bare.css", "tabs-bare", "tabs.css", "cssdoc.bare.jsonc"],
        ["tabs.rscss.css", "tabs-rscss", "tabs.css", "cssdoc.rscss.json"],
        ["x-banner.css", "x-banner", "banner.css", "cssdoc.web-component.jsonc"],
      ]) {
        const reportFile = source.report.files.find(({ path }) => path === file);
        if (!reportFile || reportFile.issues.length === 0) {
          throw new Error(`Missing review: ${file}`);
        }
        expect(reportFile.issues.map(({ code }) => code)).toEqual(
          scenario === "x-banner"
            ? [
                "unsupported-legacy-syntax",
                "unsupported-legacy-syntax",
                "unsupported-legacy-syntax",
              ]
            : ["ambiguous-legacy-syntax", "unsupported-legacy-syntax"],
        );
        expect(reportFile.issues.map(({ reason }) => reason)).toEqual(
          scenario === "x-banner"
            ? Array.from(
                { length: 3 },
                () =>
                  "Review the positional property syntax and migrate it to explicit header metadata.",
              )
            : [
                'The 1.0 parser doesn\'t recognize remark kind "Roving"; verify it is configured as a custom kind or rewrite the legacy prose explicitly.',
                'The migrated source fails the 1.0 missing-prose-divider rule: Prose on "@remarks" must be preceded by "-" or "—".',
              ],
        );
        const reviewed = reviewFrozenExample(readFileSync(join(root, file), "utf8"), scenario);
        const liveRoot = fileURLToPath(new URL(`../../../examples/${scenario}/`, import.meta.url));
        expect(reviewed).toBe(readFileSync(join(liveRoot, liveFile), "utf8"));
        writeFileSync(join(root, file), reviewed);
        writeFileSync(
          join(root, "resolution.json"),
          JSON.stringify({
            path: file,
            resolvedIssueIds: reportFile.issues.map(({ id }) => id),
            issueRanges: {},
          }),
        );
        reviewedReport = recordMigrationResolution({
          root,
          resolutionPath: "resolution.json",
          reportPath: ".cssdoc-source-migration-report.json",
          journalPath: ".cssdoc-source-migration-journal.json",
        });
        assertReviewedProject(root, scenario, liveFile, configFile, reviewed, liveRoot);
      }
      const rerun = migrateCssDocDirectiveFiles({ root, sourceVersion: version, resume: true });
      expect(rerun.changedFiles).toEqual([]);
      expect(rerun.report.files.flatMap(({ issues }) => issues)).toEqual([]);
      expect(rerun.report).toEqual(reviewedReport);
      const configRerun = migrateConfigFiles({ root, sourceVersion: version, resume: true });
      expect(configRerun.changedFiles).toEqual([]);
      expect(configRerun.report).toEqual(config.report);
    });
  },
);

function assertReviewedProject(
  root: string,
  scenario: string,
  liveFile: string,
  configFile: string,
  reviewed: string,
  liveRoot: string,
): void {
  const scenarioRoot = join(root, scenario);
  mkdirSync(scenarioRoot);
  writeFileSync(join(scenarioRoot, liveFile), reviewed);
  const migratedConfig = readFileSync(join(root, configFile), "utf8").replace(
    "{",
    `{\n  "sources": [${JSON.stringify(liveFile)}],`,
  );
  writeFileSync(join(scenarioRoot, "cssdoc.jsonc"), migratedConfig);
  const migrated = resolvedProjectSnapshot(scenarioRoot, ["cssdoc.jsonc"])[0];
  const liveConfig =
    scenario === "tabs-bare" || scenario === "x-banner" ? "cssdoc.jsonc" : "cssdoc.json";
  const live = resolvedProjectSnapshot(liveRoot, [liveConfig])[0];
  expect(migrated.messages).toEqual([]);
  expect(migrated.linkErrors).toEqual(live.linkErrors);
  expect(migrated.sources).toEqual(live.sources);
  const migratedPolicy = CssDocConfigFile.loadFile(join(scenarioRoot, "cssdoc.jsonc"));
  const livePolicy = CssDocConfigFile.loadFile(join(liveRoot, liveConfig));
  expect(
    lintCssDocs(reviewed, lintOptionsForFile(migratedPolicy, join(scenarioRoot, liveFile))),
  ).toEqual(lintCssDocs(reviewed, lintOptionsForFile(livePolicy, join(liveRoot, liveFile))));
}

function reviewFrozenExample(source: string, scenario: string): string {
  let reviewed = source;
  const tabsEdits = [
    [
      "@remarks Roving focus: only the selected tab is in the tab order.",
      '@remarks a11y - Only the selected tab is in the tab order. The list is `role="tablist"`; each `.tab` is `role="tab"` and each `.panel` `role="tabpanel"`.',
    ],
    [
      "@property --tabs-gap — Space between the tabs.",
      "@property --tabs-gap — Space between the tabs.\n * @property --tabs-active-color - Foreground colour for the selected tab.",
    ],
    [
      '@remarks a11y - The list is `role="tablist"`; each `.tab` is `role="tab"` and each `.panel` `role="tabpanel"`.',
      "@cssstate disabled - Prevents interaction with a tab.",
    ],
    [
      "/* No @cssproperty tag: cssdoc still registers this from the @property at-rule, syntax and all. */",
      "/* cssdoc reads property metadata from the @property at-rule. */",
    ],
  ];
  const bannerEdits = [
    [
      "@property --banner-bg <color> — Background colour.",
      "@token --banner-bg — Background colour (`<color>`).",
    ],
    [
      "@property --banner-fg <color> — Foreground (text) colour.",
      "@token --banner-fg — Foreground (text) colour (`<color>`).",
    ],
    [
      "@property --banner-radius <length> — Corner radius.",
      "@token --banner-radius — Corner radius (`<length>`).",
    ],
  ];
  for (const [before, after] of scenario === "x-banner" ? bannerEdits : tabsEdits) {
    expect(reviewed.split(before)).toHaveLength(2);
    reviewed = reviewed.replace(before, after);
  }
  return reviewed;
}

test("migrates selected files and persists a report after writing", () => {
  withProject((root) => {
    const source = '{ "rules": { "missing-summary": "error" } }\n';
    writeFileSync(join(root, "cssdoc.json"), source);

    const result = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
    });

    expect(result.changedFiles).toEqual(["cssdoc.json"]);
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toContain('"configVersion": 1');
    expect(result.report.files[0]).toMatchObject({ path: "cssdoc.json", status: "migrated" });
    expect(
      parseCssDocConfigMigrationReport(
        readFileSync(join(root, ".cssdoc-migration-report.json"), "utf8"),
      ),
    ).toEqual(result.report);
    expect(existsSync(join(root, ".cssdoc-migration-journal.json"))).toBe(false);
  });
});

test.each([
  ["config", migrateConfigFiles, "cssdoc.json"],
  ["source", migrateCssDocDirectiveFiles, "component.css"],
])("reports invalid UTF-8 without changing %s input", (_kind, migrate, name) => {
  withProject((root) => {
    const bytes = Buffer.from([0x2f, 0x2a, 0xff, 0x2a, 0x2f]);
    writeFileSync(join(root, name), bytes);
    const result = migrate({ root, files: [name], sourceVersion: "0.20.x" });
    expect(result.changedFiles).toEqual([]);
    expect(result.report.files[0]).toMatchObject({
      status: "needs-review",
      issues: [expect.objectContaining({ code: "file-read-failed" })],
    });
    expect(readFileSync(join(root, name))).toEqual(bytes);
    const resumed = migrate({ root, sourceVersion: "0.20.x", resume: true });
    expect(resumed.changedFiles).toEqual([]);
    expect(readFileSync(join(root, name))).toEqual(bytes);
  });
});

test("migrates inherited and file-scoped rule settings with equivalent effective severities", () => {
  withProject((root) => {
    writeFileSync(
      join(root, "base.json"),
      `{
  "rules": {
    "name-not-in-css": "warn",
    "private-member-orphaned": "error"
  }
}`,
    );
    writeFileSync(
      join(root, "cssdoc.json"),
      `{
  "extends": ["./base.json"],
  "overrides": [{
    "files": "src/**/*.css",
    "rules": { "undocumented-modifier": "error" }
  }]
}`,
    );

    const result = migrateConfigFiles({
      root,
      files: ["base.json", "cssdoc.json"],
      sourceVersion: "0.20.x",
    });
    const config = CssDocConfigFile.loadFile(join(root, "cssdoc.json"));

    expect(result.report.files).toEqual([
      expect.objectContaining({ path: "base.json", status: "migrated", issues: [] }),
      expect.objectContaining({ path: "cssdoc.json", status: "migrated", issues: [] }),
    ]);
    expect(config.hasErrors).toBe(false);
    expect(config.ruleSeverities["restricted-member-outside-structure"]).toBe("error");
    expect(config.ruleSeveritiesByTagForFile(join(root, "src/card.css"))).toMatchObject({
      modifier: {
        "surface-not-found": "warn",
        "undocumented-surface": "error",
      },
      part: { "surface-not-found": "warn" },
    });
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

test("migrates CSS directives atomically and preserves the report on rerun", () => {
  withProject((root) => {
    const source = [
      "/* cssdoc-disable private-member-orphaned, undocumented-modifier - generated */",
      ".card {}",
    ].join("\n");
    writeFileSync(join(root, "card.css"), source);

    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css"],
      sourceVersion: "0.20.x",
    });

    expect(result.changedFiles).toEqual(["card.css"]);
    expect(readFileSync(join(root, "card.css"), "utf8")).toContain(
      "restricted-member-outside-structure, undocumented-surface(modifier) - generated",
    );
    expect(result.report.files[0]).toMatchObject({
      path: "card.css",
      status: "migrated",
      issues: [],
    });
    const reportBeforeRerun = readFileSync(
      join(root, ".cssdoc-source-migration-report.json"),
      "utf8",
    );
    const rerun = migrateCssDocDirectiveFiles({
      root,
      sourceVersion: "0.20.x",
      resume: true,
    });
    expect(rerun.changedFiles).toEqual([]);
    expect(rerun.report).toEqual(result.report);
    expect(readFileSync(join(root, ".cssdoc-source-migration-report.json"), "utf8")).toBe(
      reportBeforeRerun,
    );
    expect(existsSync(join(root, ".cssdoc-source-migration-journal.json"))).toBe(false);
  });
});

test("migrates legacy example labels and preserves the source migration report on rerun", () => {
  withProject((root) => {
    const source = [
      "/**",
      " * @component card",
      " * @example labels=[docs, demo]",
      " * labels=[literal] remains example body text.",
      " * ```html",
      " * <button>Save</button>",
      " * ```",
      " */",
      ".card {}",
    ].join("\n");
    writeFileSync(join(root, "card.css"), source);

    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["card.css"],
      sourceVersion: "0.20.x",
    });

    expect(result.changedFiles).toEqual(["card.css"]);
    expect(readFileSync(join(root, "card.css"), "utf8")).toContain(
      "@example docs, demo -\n * labels=[literal] remains example body text.",
    );
    expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
    const persistedReport = readFileSync(
      join(root, ".cssdoc-source-migration-report.json"),
      "utf8",
    );
    expect(parseCssDocConfigMigrationReport(persistedReport)).toEqual(result.report);

    const rerun = migrateCssDocDirectiveFiles({
      root,
      sourceVersion: "0.20.x",
      resume: true,
    });
    expect(rerun.changedFiles).toEqual([]);
    expect(rerun.report).toEqual(result.report);
    expect(readFileSync(join(root, ".cssdoc-source-migration-report.json"), "utf8")).toBe(
      persistedReport,
    );
  });
});

test("reports ambiguous legacy remarks while applying safe source and config migrations", () => {
  withProject((root) => {
    const css = [
      "/* cssdoc-disable private-member-orphaned */",
      "/**",
      " * @component Tabs",
      " * @remarks usage",
      " * Use the arrow keys to move between tabs.",
      " * @remarks Roving focus keeps tab navigation efficient.",
      " * @remarks troubleshooting - Keep this custom kind if it is configured.",
      " * @summary Tabs for switching between panels.",
      " * @a11y Ensure the active tab is announced.",
      " * @compat - Supports horizontal and vertical orientation.",
      " * @demo - Render this record in the legacy preview.",
      " */",
      ".tabs {}",
    ].join("\n");
    writeFileSync(join(root, "cssdoc.json"), '{ "rules": { "missing-summary": "error" } }\n');
    writeFileSync(join(root, "tabs.css"), css);

    const configResult = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
    });
    const sourceResult = migrateCssDocDirectiveFiles({
      root,
      files: ["tabs.css"],
      sourceVersion: "0.20.x",
    });

    expect(configResult.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toContain('"configVersion": 1');
    expect(sourceResult.changedFiles).toEqual(["tabs.css"]);
    expect(readFileSync(join(root, "tabs.css"), "utf8")).toContain(
      "cssdoc-disable restricted-member-outside-structure",
    );
    const migratedCss = readFileSync(join(root, "tabs.css"), "utf8");
    expect(migratedCss).toContain("@component Tabs - Tabs for switching between panels.");
    expect(migratedCss).not.toContain("@summary");
    expect(migratedCss).toContain("@remarks a11y - Ensure the active tab is announced.");
    expect(migratedCss).toContain(
      "@remarks compat - Supports horizontal and vertical orientation.",
    );
    expect(migratedCss).not.toContain("@a11y");
    expect(migratedCss).not.toContain("@compat");
    const sourceFile = sourceResult.report.files[0];
    expect(sourceFile?.status).toBe("needs-review");
    const issueCodes = sourceFile?.issues.map(({ code }) => code);
    expect(issueCodes).toContain("ambiguous-legacy-syntax");
    expect(issueCodes).toContain("manual-integration-update");
    expect(sourceFile?.issues.some(({ reason }) => reason.includes("missing-prose-divider"))).toBe(
      true,
    );
    expect(
      sourceFile?.issues.some(({ reason }) => reason.includes('remark kind "troubleshooting"')),
    ).toBe(true);
    const issue = sourceFile?.issues.find(({ code }) => code === "ambiguous-legacy-syntax");
    expect(
      readFileSync(join(root, "tabs.css"), "utf8").slice(issue?.range?.start, issue?.range?.end),
    ).toContain("@remarks usage");
    const reportBeforeRerun = readFileSync(
      join(root, ".cssdoc-source-migration-report.json"),
      "utf8",
    );
    const sourceRerun = migrateCssDocDirectiveFiles({
      root,
      sourceVersion: "0.20.x",
      resume: true,
    });
    expect(sourceRerun.changedFiles).toEqual([]);
    expect(sourceRerun.report).toEqual(sourceResult.report);
    expect(readFileSync(join(root, ".cssdoc-source-migration-report.json"), "utf8")).toBe(
      reportBeforeRerun,
    );
  });
});

test("migrated directives preserve suppression scope and reasons", () => {
  withProject((root) => {
    const source = [
      "/* cssdoc-disable-next-line private-member-orphaned - generated legacy fixture */",
      ".tabs {}",
    ].join("\n");
    writeFileSync(join(root, "tabs.css"), source);

    const result = migrateCssDocDirectiveFiles({
      root,
      files: ["tabs.css"],
      sourceVersion: "0.20.x",
    });
    const migratedSource = readFileSync(join(root, "tabs.css"), "utf8");
    const restrictedDiagnostic: Diagnostic = {
      aspect: "test",
      rule: "restricted-member-outside-structure",
      message: "Restricted member is missing from its parent structure.",
      severity: "warning",
      span: { start: { line: 2, column: 1 }, end: { line: 2, column: 6 } },
    };
    const unrelatedDiagnostic: Diagnostic = {
      aspect: "test",
      rule: "missing-summary",
      message: "Missing summary.",
      severity: "warning",
      span: { start: { line: 2, column: 1 }, end: { line: 2, column: 6 } },
    };

    expect(result.report.files[0]?.status).toBe("migrated");
    expect(migratedSource).toContain(
      "cssdoc-disable-next-line restricted-member-outside-structure - generated legacy fixture",
    );
    expect(applyDirectives([restrictedDiagnostic, unrelatedDiagnostic], migratedSource)).toEqual([
      unrelatedDiagnostic,
    ]);
  });
});

test("migrates static host configs and reports dynamic configs in a host-specific journal", () => {
  withProject((root) => {
    writeFileSync(
      join(root, "eslint.config.json"),
      `[{ "rules": { "cssdoc/valid-doc-comments": ["warn", { "rules": { "private-member-orphaned": "error" } }] } }]`,
    );
    writeFileSync(join(root, "eslint.config.js"), "export default buildConfig();");

    const result = migrateCssDocHostConfigFiles({
      root,
      files: ["eslint.config.json", "eslint.config.js"],
      host: "eslint",
      sourceVersion: "0.20.x",
    });

    expect(result.changedFiles).toEqual(["eslint.config.json"]);
    expect(readFileSync(join(root, "eslint.config.json"), "utf8")).toContain(
      '"restricted-member-outside-structure"',
    );
    expect(result.report.files).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "eslint.config.json", status: "needs-review" }),
        expect.objectContaining({
          path: "eslint.config.js",
          status: "needs-review",
          issues: [expect.objectContaining({ code: "dynamic-host-config" })],
        }),
      ]),
    );
    expect(existsSync(join(root, ".cssdoc-eslint-migration-report.json"))).toBe(true);
    expect(existsSync(join(root, ".cssdoc-eslint-migration-journal.json"))).toBe(false);
  });
});

test("resumes host-config migration without losing unresolved settings", () => {
  withProject((root) => {
    const source = `{
  "rules": {
    "cssdoc/valid-doc-comments": [true, {
      "rules": {
        "alias-requires-canonical": "warn",
        "unknown-author-rule": "error"
      }
    }]
  }
}`;
    writeFileSync(join(root, ".stylelintrc.json"), source);

    const first = migrateCssDocHostConfigFiles({
      root,
      files: [".stylelintrc.json"],
      host: "stylelint",
      sourceVersion: "0.20.x",
    });
    const contentAfterMigration = readFileSync(join(root, ".stylelintrc.json"), "utf8");
    const reportBeforeRerun = readFileSync(
      join(root, ".cssdoc-stylelint-migration-report.json"),
      "utf8",
    );

    expect(first.report.files[0]?.issues).toEqual([
      expect.objectContaining({ code: "ambiguous-rule-mapping" }),
      expect.objectContaining({ code: "unsupported-config-setting" }),
    ]);

    const rerun = migrateCssDocHostConfigFiles({
      root,
      host: "stylelint",
      sourceVersion: "0.20.x",
      resume: true,
    });

    expect(rerun.changedFiles).toEqual([]);
    expect(rerun.report).toEqual(first.report);
    expect(readFileSync(join(root, ".stylelintrc.json"), "utf8")).toBe(contentAfterMigration);
    expect(readFileSync(join(root, ".cssdoc-stylelint-migration-report.json"), "utf8")).toBe(
      reportBeforeRerun,
    );
  });
});

test.each(["0.18.x", "0.19.x", "0.20.x"] as const)(
  "resumes a pending %s journal and preserves unresolved cases on a no-op rerun",
  (sourceVersion) => {
    withProject((root) => {
      const source = '{ "render": { "sectionOrder": ["demo"] } }\n';
      const planned = migrateConfigText(source, {
        sourceVersion,
        path: "cssdoc.json",
      });
      writeFileSync(join(root, "cssdoc.json"), source);
      writeFileSync(
        join(root, ".cssdoc-migration-journal.json"),
        JSON.stringify({
          journalVersion: 1,
          sourceVersion,
          targetVersion: "1.0",
          files: [{ file: planned.report.files[0], state: "pending" }],
        }),
      );

      const resumed = migrateConfigFiles({ root, sourceVersion, resume: true });
      expect(resumed.report.sourceVersion).toBe(sourceVersion);
      expect(resumed.changedFiles).toEqual(["cssdoc.json"]);
      expect(resumed.report.files[0]?.issues[0]?.code).toBe("ambiguous-legacy-syntax");

      const reportBeforeRerun = readFileSync(join(root, ".cssdoc-migration-report.json"), "utf8");
      const rerun = migrateConfigFiles({ root, sourceVersion, resume: true });
      expect(rerun.changedFiles).toEqual([]);
      expect(rerun.report).toEqual(resumed.report);
      expect(readFileSync(join(root, ".cssdoc-migration-report.json"), "utf8")).toBe(
        reportBeforeRerun,
      );
      expect(rerun.report.files[0]?.issues).toEqual(resumed.report.files[0]?.issues);
    });
  },
);

test("resuming a pending journal also migrates newly selected files", () => {
  withProject((root) => {
    const source = '{ "rules": {} }\n';
    const planned = migrateConfigText(source, { sourceVersion: "0.20.x", path: "first.json" });
    writeFileSync(join(root, "first.json"), source);
    writeFileSync(join(root, "second.json"), source);
    writeFileSync(
      join(root, ".cssdoc-migration-journal.json"),
      JSON.stringify({
        journalVersion: 1,
        sourceVersion: "0.20.x",
        targetVersion: "1.0",
        files: [{ file: planned.report.files[0], state: "pending" }],
      }),
    );
    const result = migrateConfigFiles({
      root,
      files: ["first.json", "second.json"],
      sourceVersion: "0.20.x",
      resume: true,
    });
    expect(result.changedFiles).toEqual(["first.json", "second.json"]);
    expect(result.report.files.map(({ path }) => path)).toEqual(["first.json", "second.json"]);
    expect(readFileSync(join(root, "second.json"), "utf8")).toContain('"configVersion": 1');
  });
});

test("reports edits made after migration without overwriting them", () => {
  withProject((root) => {
    writeFileSync(join(root, "cssdoc.json"), '{ "rules": {} }\n');
    migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
    });
    const authorEdit = `${readFileSync(join(root, "cssdoc.json"), "utf8")}// keep this edit\n`;
    writeFileSync(join(root, "cssdoc.json"), authorEdit);

    const resumed = migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true });
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(authorEdit);
    expect(resumed.report.files[0]).toMatchObject({
      status: "needs-review",
      issues: [expect.objectContaining({ code: "file-changed" })],
    });
  });
});

test("resumes author-reviewed content without losing unresolved report entries", () => {
  withProject((root) => {
    const source =
      '{ "render": { "sectionOrder": ["demo", "usage", "examples"] }, "unknownSetting": true }\n';
    writeFileSync(join(root, "cssdoc.json"), source);
    const first = migrateConfigFiles({
      root,
      files: ["cssdoc.json"],
      sourceVersion: "0.20.x",
    });
    const file = first.report.files[0];
    const demoIssue = file?.issues.find((issue) =>
      issue.reason.includes("relative section placement"),
    );
    const settingIssue = file?.issues.find((issue) => issue.reason.includes("unknownSetting"));
    if (file === undefined || demoIssue === undefined || settingIssue === undefined) {
      throw new Error("Missing migration fixture issues.");
    }

    const reviewedContent = readFileSync(join(root, "cssdoc.json"), "utf8");
    writeFileSync(join(root, "cssdoc.json"), reviewedContent);
    const reviewedReport = recordCssDocConfigMigrationResolution(first.report, {
      path: file.path,
      content: reviewedContent,
      resolvedIssueIds: [demoIssue.id],
      issueRanges: {
        [settingIssue.id]: {
          start: reviewedContent.indexOf('"unknownSetting"'),
          end: reviewedContent.indexOf('"unknownSetting"') + '"unknownSetting"'.length,
        },
      },
    });
    writeFileSync(
      join(root, ".cssdoc-migration-report.json"),
      `${JSON.stringify(reviewedReport, null, 2)}\n`,
    );

    const resumed = migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true });
    expect(resumed.changedFiles).toEqual([]);
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(reviewedContent);
    expect(resumed.report.files[0]?.issues).toEqual([
      expect.objectContaining({ id: settingIssue.id, code: "unsupported-config-setting" }),
    ]);
  });
});

test("records reviewed issues in a saved report and resumes the edited file", () => {
  withProject((root) => {
    const source = '{ "render": { "sectionOrder": ["demo"] }, "unknownSetting": true }\n';
    writeFileSync(join(root, "cssdoc.json"), source);
    const first = migrateConfigFiles({ root, files: ["cssdoc.json"], sourceVersion: "0.20.x" });
    const issues = first.report.files[0]?.issues ?? [];
    expect(issues.length).toBeGreaterThan(1);
    const content = `${readFileSync(join(root, "cssdoc.json"), "utf8")}// reviewed\n`;
    writeFileSync(join(root, "cssdoc.json"), content);
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "cssdoc.json",
        resolvedIssueIds: [issues[0]?.id],
        issueRanges: Object.fromEntries(issues.slice(1).map(({ id }) => [id, null])),
      }),
    );
    const options = {
      root,
      resolutionPath: "resolution.json",
      reportPath: ".cssdoc-migration-report.json",
      journalPath: ".cssdoc-migration-journal.json",
    };
    writeFileSync(join(root, options.journalPath), "{}");
    expect(() => recordMigrationResolution(options)).toThrow("pending migration journal");
    rmSync(join(root, options.journalPath));
    const updated = recordMigrationResolution(options);
    expect(updated.files[0]?.issues.map(({ id }) => id)).toEqual(
      issues.slice(1).map(({ id }) => id),
    );
    const resumed = migrateConfigFiles({ root, sourceVersion: "0.20.x", resume: true });
    expect(resumed.report).toEqual(updated);
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(content);
  });
});

test("rejects malformed or unsafe migration resolutions without changing the report", () => {
  withProject((root) => {
    writeFileSync(join(root, "cssdoc.json"), '{ "unknownSetting": true }\n');
    migrateConfigFiles({ root, files: ["cssdoc.json"], sourceVersion: "0.20.x" });
    const options = {
      root,
      resolutionPath: "review.json",
      reportPath: ".cssdoc-migration-report.json",
      journalPath: ".cssdoc-migration-journal.json",
    };
    const original = readFileSync(join(root, options.reportPath), "utf8");
    for (const resolution of [
      { path: "../outside", resolvedIssueIds: [], issueRanges: {} },
      { path: options.reportPath, resolvedIssueIds: [], issueRanges: {} },
      { path: "cssdoc.json", resolvedIssueIds: ["unknown"], issueRanges: {} },
      { path: "cssdoc.json", resolvedIssueIds: [], issueRanges: { bad: { start: -1, end: 0 } } },
    ]) {
      writeFileSync(join(root, options.resolutionPath), JSON.stringify(resolution));
      expect(() => recordMigrationResolution(options)).toThrow(/.+/u);
      expect(readFileSync(join(root, options.reportPath), "utf8")).toBe(original);
    }
  });
});

test("rejects paths outside the project before creating migration state", () => {
  withProject((root) => {
    expect(() =>
      migrateConfigFiles({
        root,
        files: ["../outside.json"],
        sourceVersion: "0.20.x",
      }),
    ).toThrow("project-relative");
    expect(existsSync(join(root, ".cssdoc-migration-report.json"))).toBe(false);
    expect(existsSync(join(root, ".cssdoc-migration-journal.json"))).toBe(false);
  });
});
