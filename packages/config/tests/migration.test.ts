import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { parseCssDocs } from "@cssdoc/core";
import { applyDirectives } from "@cssdoc/providers";
import { parse, type ParseError } from "jsonc-parser";
import { expect, test } from "vite-plus/test";

import packageMetadata from "../package.json" with { type: "json" };
import {
  migrateCssDocDirectivesText,
  migrateCssDocHostConfigText,
  migrateConfigText,
  parseCssDocConfigMigrationReport,
  recordCssDocConfigMigrationResolution,
} from "../src/migrate.ts";

const migrationOptions = { sourceVersion: "0.20.x", path: "cssdoc.json" } as const;

const legacyScopedRules = {
  "name-not-in-css": { rule: "surface-not-found", tags: ["modifier", "part"] },
  "undocumented-modifier": { rule: "undocumented-surface", tags: ["modifier"] },
  "undocumented-part": { rule: "undocumented-surface", tags: ["part"] },
  "undocumented-css-part": { rule: "undocumented-surface", tags: ["csspart"] },
  "member-of-unknown-component": { rule: "reference-not-found", tags: ["memberOf"] },
  "members-unknown-component": { rule: "reference-not-found", tags: ["member"] },
  "affects-unknown-component": { rule: "reference-not-found", tags: ["affects"] },
  "structure-unknown-record": { rule: "reference-not-found", tags: ["structure"] },
  "structure-ambiguous-record": { rule: "ambiguous-reference", tags: ["structure"] },
};

test("migrates an archived 0.18 layout guide scenario", () => {
  const path = fileURLToPath(
    new URL("../../../docs/archive/0.18/guide/layouts.md", import.meta.url),
  );
  const markdown = readFileSync(path, "utf8");
  const section = markdown.indexOf("## Co-located components");
  expect(section).toBeGreaterThanOrEqual(0);
  const opening = markdown.indexOf("```css\n", section);
  const closing = markdown.indexOf("\n```", opening + "```css\n".length);
  expect(opening).toBeGreaterThan(section);
  expect(closing).toBeGreaterThan(opening);
  const source = markdown.slice(opening + "```css\n".length, closing);
  const options = { sourceVersion: "0.18.x", path: "tabs-layout.css" } as const;
  const migrated = migrateCssDocDirectivesText(source, options);
  const entry = parseCssDocs(migrated.content)[0];
  expect(entry.name).toBe("tabs-layout");
  expect(entry.summary).toBe("A tabs layout.");
  expect(entry.structure).toBeDefined();
  expect(migrated.content).not.toContain("@summary");
  expect(
    migrated.report.files[0].issues.some((issue) => issue.reason.includes("changed record kind")),
  ).toBe(true);
  const resumed = migrateCssDocDirectivesText(migrated.content, {
    ...options,
    previousFile: migrated.report.files[0],
  });
  expect(resumed.content).toBe(migrated.content);
  expect(resumed.report).toEqual(migrated.report);
});

test("reports ambiguous legacy prose after structure and migrates a following stage", () => {
  const path = fileURLToPath(
    new URL("../../../docs/archive/0.18/guide/authoring.md", import.meta.url),
  );
  const markdown = readFileSync(path, "utf8");
  const section = markdown.indexOf("## A fuller example");
  const opening = markdown.indexOf("```css\n", section);
  const closing = markdown.indexOf("\n```", opening + "```css\n".length);
  expect(section).toBeGreaterThanOrEqual(0);
  expect(opening).toBeGreaterThan(section);
  expect(closing).toBeGreaterThan(opening);
  const source = markdown.slice(opening + "```css\n".length, closing);
  const options = { sourceVersion: "0.18.x", path: "tabs.css" } as const;
  const result = migrateCssDocDirectivesText(source, options);
  expect(result.content).toContain("@a11y Tabs use roving tabindex;");
  expect(result.content).toContain("@stage beta");
  expect(parseCssDocs(result.content)[0].releaseStage).toBe("beta");
  const issue = result.report.files[0].issues.find((item) =>
    item.reason.includes("legacy @a11y tag may be a CSS at-rule"),
  );
  if (issue?.range === undefined) throw new Error("Missing source-mapped legacy @a11y issue");
  expect(result.content.slice(issue.range.start, issue.range.end)).toBe("@a11y");
  const resumed = migrateCssDocDirectivesText(result.content, {
    ...options,
    previousFile: result.report.files[0],
  });
  expect(resumed.content).toBe(result.content);
  expect(resumed.report).toEqual(result.report);
});

test.each(["\n", "\r\n"])("does not rewrite ambiguous CSS at-rules in structure with %j", (eol) => {
  const source = [
    "/** @component box",
    " * @structure",
    " * .box {}",
    " * @a11y mode;",
    " */",
    ".box {}",
  ].join(eol);
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.18.x",
    path: "box.css",
  });
  expect(result.content).toContain("@a11y mode;");
  const issue = result.report.files[0].issues.find((item) => item.reason.includes("legacy @a11y"));
  if (issue?.range === undefined) throw new Error("Missing source-mapped legacy @a11y issue");
  expect(result.content.slice(issue.range.start, issue.range.end)).toBe("@a11y");
});

test.each(["without", "with"])("migrates a legacy remark %s a divider after structure", (form) => {
  const divider = form === "with" ? " - " : " ";
  const source = [
    "/** @component box",
    " * @structure",
    " * .box {}",
    ` * @a11y${divider}Keyboard guidance.`,
    " * @beta",
    " */",
    ".box {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.18.x",
    path: "box.css",
  });
  expect(result.content).toContain("@remarks a11y - Keyboard guidance.");
  expect(result.content).toContain("@stage beta");
  expect(result.report.files[0].issues).toEqual([]);
});

test("reports an empty legacy remark following structure", () => {
  const source = "/** @component box\n * @structure\n * .box {}\n * @a11y\n */\n.box {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.18.x",
    path: "box.css",
  });
  expect(
    result.report.files[0].issues.some((issue) => issue.reason.includes("empty legacy @a11y")),
  ).toBe(true);
});

test.each(["0.18.x", "0.19.x"] as const)(
  "migrates %s record, selector, stage, and visibility aliases",
  (sourceVersion) => {
    const source = [
      "/** @rule card",
      " * @class .card",
      " * @beta",
      " * @internal",
      " * @example -",
      " * ```css",
      " * @rule example",
      " * @internal",
      " * ```",
      " */",
      ".card {}",
      "/** @layout shell",
      " * @stable",
      " * @public",
      " */",
      ".shell {}",
    ].join("\r\n");
    const options = { sourceVersion, path: "old.css" };
    const result = migrateCssDocDirectivesText(source, options);
    expect(result.content).toContain("@component card {@private}");
    expect(result.content).toContain("@selector .card");
    expect(result.content).toContain("@stage beta");
    expect(result.content).toContain("@component shell");
    expect(result.content).toContain("@stage stable");
    expect(result.content).not.toContain(" * @public");
    expect(result.content).toContain(" * @rule example\r\n * @internal");
    const file = result.report.files[0];
    expect(file.status).toBe("needs-review");
    expect(file.issues.some((issue) => issue.reason.includes("changed record kind"))).toBe(true);
    expect(
      migrateCssDocDirectivesText(result.content, { ...options, previousFile: file }).report,
    ).toEqual(result.report);
    expect(parseCssDocConfigMigrationReport(JSON.stringify(result.report)).sourceVersion).toBe(
      sourceVersion,
    );
  },
);

test.each(["alpha", "beta", "experimental", "stable"])(
  "migrates the 0.18 @%s release stage",
  (stage) => {
    const source = `/** @rule card\n * @${stage}\n */ .card {}`;
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.18.x",
      path: "old.css",
    });
    expect(result.content).toContain(`@stage ${stage}`);
    expect(parseCssDocs(result.content)[0].releaseStage).toBe(stage);
    expect(result.report.files[0]?.issues).toEqual([]);
  },
);

test("reports legacy flags with attached prose instead of losing it", () => {
  const source = "/** @rule card\n * @beta\n * Needs review.\n */ .card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.18.x",
    path: "old.css",
  });
  expect(result.content).toContain("@beta\n * Needs review.");
  expect(
    result.report.files[0]?.issues.some((issue) => issue.reason.includes("additional content")),
  ).toBe(true);
});

test("leaves conflicting legacy metadata flags for review", () => {
  const source =
    "/** @rule card\n * @alpha\n * @beta\n * @internal\n * @visibility public\n */ .card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.19.x",
    path: "old.css",
  });
  expect(result.content).toContain("@alpha");
  expect(result.content).toContain("@beta");
  expect(result.content).toContain("@internal");
  expect(
    result.report.files[0]?.issues.filter((issue) => issue.reason.includes("conflicts")),
  ).toHaveLength(3);
});

test("rejects older source versions through untyped migration calls", () => {
  expect(() => {
    Reflect.apply(migrateCssDocDirectivesText, undefined, [
      "/** @rule card */ .card {}",
      { sourceVersion: "0.17.x", path: "old.css" },
    ]);
  }).toThrow("Supported migration source versions");
});

test("reports the removed legacy custom layout record kind", () => {
  const source =
    '{"customTags":[{"tagName":"@shell","syntaxKind":"record","recordKind":"layout"}]}';
  const result = migrateConfigText(source, { sourceVersion: "0.18.x", path: "cssdoc.json" });
  expect(result.content).toContain('"layout"');
  expect(
    result.report.files[0]?.issues.some((issue) => issue.code === "unsupported-config-setting"),
  ).toBe(true);
});

test.each(["@part .tab : A tab.", "@part .tab A tab."])(
  "reports legacy surface syntax rejected by 1.0: %s",
  (legacy) => {
    const source = `/** @component tab\n * ${legacy}\n */\n.tab {}`;
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.20.x",
      path: "tab.css",
    });
    const issue = result.report.files[0]?.issues.find((item) =>
      item.reason.includes("invalid-surface-subject"),
    );
    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(issue).toMatchObject({ code: "unsupported-legacy-syntax" });
    expect(result.content.slice(issue?.range?.start, issue?.range?.end)).toContain("@part");
  },
);

test("maps post-migration surface issues after earlier edits and keeps them on resume", () => {
  const source = [
    "/** @component tab",
    " * @summary A tab.",
    " * @part .tab : A tab.",
    " */",
    ".tab {}",
  ].join("\r\n");
  const options = { sourceVersion: "0.20.x", path: "tab.css" } as const;
  const result = migrateCssDocDirectivesText(source, options);
  const file = result.report.files[0];
  const issue = file.issues.find((item) => item.reason.includes("invalid-surface-subject"))!;
  expect(result.content).toContain("@component tab - A tab.");
  expect(result.content.slice(issue.range?.start, issue.range?.end)).toContain("@part .tab");
  expect(
    migrateCssDocDirectivesText(result.content, { ...options, previousFile: file }).report,
  ).toEqual(result.report);
});

test("reports source-local 1.0 grammar errors without treating unresolved references as missing", () => {
  const source = [
    "/** @component tab",
    " * @summary A tab.",
    " * @since 1.0",
    " * @since 2.0",
    " * @see {@link other-file}",
    " */",
    ".tab {}",
  ].join("\r\n");
  const options = { sourceVersion: "0.20.x", path: "tab.css" } as const;
  const result = migrateCssDocDirectivesText(source, options);
  const file = result.report.files[0];
  expect(file.issues).toHaveLength(1);
  expect(file.issues[0].code).toBe("unsupported-legacy-syntax");
  expect(file.issues[0].reason).toContain("duplicate-singleton-tag");
  expect(result.content.slice(file.issues[0].range?.start, file.issues[0].range?.end)).toContain(
    "@since 2.0",
  );
  expect(
    migrateCssDocDirectivesText(result.content, { ...options, previousFile: file }).report,
  ).toEqual(result.report);
});

test("does not report a valid migrated surface subject", () => {
  const source = `/** @component tab
 * @part .tab__icon icon - Icon.
 */ .tab {}
.tab__icon {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "tab.css",
  });
  expect(result.content).toContain("@part .tab__icon {@as icon}");
  expect(
    result.report.files[0]?.issues.some((issue) =>
      issue.reason.includes("invalid-surface-subject"),
    ),
  ).toBe(false);
});

test("keeps legacy rule migration and directive scopes aligned with the catalog", () => {
  for (const [legacy, target] of Object.entries(legacyScopedRules)) {
    const config = migrateConfigText(
      JSON.stringify({ rules: { [legacy]: "error" } }),
      migrationOptions,
    );
    const directive = migrateCssDocDirectivesText(
      `/* cssdoc-disable-next-line ${legacy} */\n.x {}`,
      { sourceVersion: "0.20.x", path: "style.css" },
    );
    expect(directive.content).toContain(`${target.rule}(${target.tags.join(", ")})`);
    expect(directive.report.files[0]?.issues).toEqual([]);
    for (const tag of target.tags) {
      expect(parse(config.content)).toMatchObject({
        ruleSeveritiesByTag: { [tag]: { [target.rule]: "error" } },
      });
      const diagnostic = {
        aspect: "test",
        rule: target.rule,
        message: "test",
        severity: "warning" as const,
        tag,
        span: { start: { line: 2, column: 1 }, end: { line: 2, column: 2 } },
      };
      expect(applyDirectives([diagnostic], directive.content)).toEqual([]);
      expect(
        applyDirectives([{ ...diagnostic, tag: "unrelated" }], directive.content),
      ).toHaveLength(1);
    }
  }
  for (const [legacy, target] of Object.entries({
    "private-member-orphaned": "restricted-member-outside-structure",
  })) {
    const config = migrateConfigText(
      JSON.stringify({ rules: { [legacy]: "error" } }),
      migrationOptions,
    );
    expect(parse(config.content)).toMatchObject({ rules: { [target]: "error" } });
    const directive = migrateCssDocDirectivesText(`/* cssdoc-disable ${legacy} */`, {
      sourceVersion: "0.20.x",
      path: "style.css",
    });
    expect(directive.content).toBe(`/* cssdoc-disable ${target} */`);
  }
});

test("migrates CSS-backed positional part names and preserves ambiguous descendants for review", () => {
  const source = `/** @component card
 * @part .content body - Body.
 * @wrapper #dismiss close - Dismiss.
 * @modifier [data-mode] busy - Busy.
 * @part .card span - Label.
 */
.card {}
.content {}
#dismiss {}
[data-mode] {}
.card span {}`;
  const options = { sourceVersion: "0.20.x", path: "card.css" } as const;
  const result = migrateCssDocDirectivesText(source, options);
  expect(result.content).toContain("@part .content {@as body} - Body.");
  expect(result.content).toContain("@wrapper #dismiss {@as close} - Dismiss.");
  expect(result.content).toContain("@modifier [data-mode] {@as busy} - Busy.");
  expect(result.content).toContain("@part .card span - Label.");
  expect(
    result.report.files[0]?.issues.some(
      (issue) =>
        issue.code === "ambiguous-legacy-syntax" && issue.reason.includes("descendant selector"),
    ),
  ).toBe(true);
  const rerun = migrateCssDocDirectivesText(result.content, {
    ...options,
    previousFile: result.report.files[0],
  });
  expect(rerun.content).toBe(result.content);
  expect(rerun.report).toEqual(result.report);
});

test("migrates positional aliases from the frozen 0.20 banner", () => {
  const source = readFileSync(
    new URL("../../../docs/releases/0.20.1/examples/x-banner.css", import.meta.url),
    "utf8",
  );
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "x-banner.css",
  });
  expect(result.content).toContain("@part .content {@as body} —");
  expect(result.content).toContain('@part [data-slot="action"] {@as action} —');
  expect(result.content).toContain("@part #dismiss {@as close} —");
});

test("migrates positional aliases alongside existing header metadata", () => {
  const source = `/** @component card
 * @modifier .card--busy busy {@interaction} - Busy.
 * @part .content body {@private} - Body.
 * @part .card span {@profile compact} - Label.
 * @part .content name {@private} extra - Review.
 */
.card {}
.card--busy {}
.content {}
.card span {}`;
  const options = { sourceVersion: "0.20.x", path: "card.css" } as const;
  const result = migrateCssDocDirectivesText(source, options);
  expect(result.content).toContain("@modifier .card--busy {@as busy} {@interaction} - Busy.");
  expect(result.content).toContain("@part .content {@as body} {@private} - Body.");
  expect(result.content).toContain("@part .card span {@profile compact} - Label.");
  expect(result.content).toContain("@part .content name {@private} extra - Review.");
  expect(result.report.files[0]?.issues.some((issue) => issue.reason.includes("interleaved"))).toBe(
    true,
  );
  const rerun = migrateCssDocDirectivesText(result.content, {
    ...options,
    previousFile: result.report.files[0],
  });
  expect(rerun.content).toBe(result.content);
  expect(rerun.report).toEqual(result.report);
});

test("migrates source-directive renames and reports unknown rule names", () => {
  const source = [
    '.x { content: "/* cssdoc-disable private-member-orphaned */"; }',
    "/* cssdoc-disable-next-line private-member-orphaned, undocumented-modifier, typo - generated */",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/components.css",
  });

  expect(result.content).toBe(
    [
      '.x { content: "/* cssdoc-disable private-member-orphaned */"; }',
      "/* cssdoc-disable-next-line restricted-member-outside-structure, undocumented-surface(modifier), typo - generated */",
    ].join("\n"),
  );
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "unsupported-legacy-syntax" })],
  });
  for (const issue of result.report.files[0]?.issues ?? []) {
    expect(result.content.slice(issue.range?.start, issue.range?.end)).toBe("typo");
  }

  const rerun = migrateCssDocDirectivesText(result.content, {
    sourceVersion: "0.20.x",
    path: "src/components.css",
    previousFile: result.report.files[0],
  });
  expect(rerun.content).toBe(result.content);
  expect(rerun.report).toEqual(result.report);
});

test("reports unparsable CSS for review while preserving safe directive edits", () => {
  const source = "/* cssdoc-disable private-member-orphaned */\n.x {";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/components.css",
  });

  expect(result.content).toContain("restricted-member-outside-structure");
  const file = result.report.files[0];
  expect(file?.status).toBe("needs-review");
  expect(file?.issues.map(({ code }) => code)).toContain("unsupported-legacy-syntax");
});

test("migrates legacy member lists to the canonical parent-side tag", () => {
  const source = ["/**", " * @component tabs", " * @members tab, panel", " */", ".tabs {}"].join(
    "\r\n",
  );
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/tabs.css",
  });
  expect(result.content).toContain(" * @member tab, panel\r\n");
  expect(parseCssDocs(result.content)[0]).toMatchObject({
    members: ["tab", "panel"],
    memberDeclarations: [
      { name: "tab", private: false },
      { name: "panel", private: false },
    ],
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("reports malformed legacy member lists without changing their source", () => {
  const source = ["/**", " * @component tabs", " * @members tab,,panel", " */", ".tabs {}"].join(
    "\n",
  );
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/tabs.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.issues[0]?.reason).toContain('legacy "@members" list');
});

test("migrates positional membership restrictions to explicit metadata", () => {
  const source = [
    "/**",
    " * @component tabs",
    " * @member panel private",
    " */",
    ".tabs {}",
    "/**",
    " * @component panel",
    " * @memberOf tabs private",
    " */",
    ".panel {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/tabs.css",
  });
  const membership = (content: string) =>
    parseCssDocs(content).map(({ memberOf, memberDeclarations }) => ({
      memberOf,
      memberDeclarations,
    }));

  expect(result.content).toBe(
    [
      "/**",
      " * @component tabs",
      " * @member panel {@restricted}",
      " */",
      ".tabs {}",
      "/**",
      " * @component panel",
      " * @memberOf tabs {@restricted}",
      " */",
      ".panel {}",
    ].join("\n"),
  );
  expect(membership(result.content)).toEqual([
    {
      memberOf: undefined,
      memberDeclarations: [{ name: "panel", private: true }],
    },
    {
      memberOf: { component: "tabs", private: true },
      memberDeclarations: undefined,
    },
  ]);
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("migrates nested @structure restrictions with source-preserving offsets", () => {
  const source = [
    "/**",
    " * @component tabs",
    " * @structure",
    " * .tabs {",
    " *   @member tab:more:max-4 private {}",
    " * }",
    " */",
    ".tabs {}",
  ].join("\r\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/tabs.css",
  });

  expect(result.content).toContain(" *   @member tab:more:max-4 restricted {}");
  expect(result.content).not.toContain(" @member tab:more:max-4 private");
  expect(parseCssDocs(result.content)[0]).toMatchObject({
    structure: [
      {
        selector: ".tabs",
        children: [
          {
            selector: "@component tabs.tab restricted",
            cardinality: "one-or-more-max-4",
            children: [],
          },
        ],
      },
    ],
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("reports unsupported nested @structure restriction syntax without rewriting it", () => {
  const source = [
    "/**",
    " * @component tabs",
    " * @structure",
    " * .tabs {",
    " *   @member tab, panel private {}",
    " * }",
    " */",
    ".tabs {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/tabs.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "unsupported-legacy-syntax" })],
  });
});

test("reports prose that could be mistaken for positional membership metadata", () => {
  const source = [
    "/**",
    " * @component tabs",
    " * @member panel - description private",
    " */",
    ".tabs {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/tabs.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.issues[0]?.reason).toContain(
    "trailing `private` in membership prose is ambiguous",
  );
});

test("migrates recognized legacy example labels without changing their meaning or body", () => {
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
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toContain(" * @example docs, demo -");
  expect(result.content).toContain(" * labels=[literal] remains example body text.");
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  const migratedEntry = parseCssDocs(result.content)[0];
  expect(migratedEntry?.examples[0].labels).toEqual(["docs", "demo"]);
  expect(migratedEntry?.examples.map((example) => example.text)).toEqual([
    "labels=[literal] remains example body text.\n```html\n<button>Save</button>\n```",
  ]);

  const rerun = migrateCssDocDirectivesText(result.content, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
    previousFile: result.report.files[0],
  });
  expect(rerun.content).toBe(result.content);
  expect(rerun.report).toEqual(result.report);
});

test.each([
  {
    line: "@example",
    expected: "@example -",
    body: "",
  },
  {
    line: "@example Keep this prose as the example body.",
    expected: "@example - Keep this prose as the example body.",
    body: "Keep this prose as the example body.",
  },
])("adds the required divider to a legacy example tag: $line", ({ line, expected, body }) => {
  const source = ["/**", " * @component card", ` * ${line}`, " */", ".card {}"].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toContain(` * ${expected}`);
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(parseCssDocs(result.content)[0]?.examples.map((example) => example.text)).toEqual([body]);
});

test("reports a divider-bearing legacy-looking example header for review", () => {
  const source = "/**\n * @component card\n * @example labels=[docs, demo] - Body.\n */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);
  const file = result.report.files[0];
  expect(file?.status).toBe("needs-review");
  expect(file?.issues[0]?.code).toBe("unsupported-legacy-syntax");
  expect(file?.issues[0]?.reason.includes("not recognized as legacy label metadata")).toBe(true);
});

test("reports invalid legacy example labels and removed inline label tags", () => {
  const invalidHeader = migrateCssDocDirectivesText(
    "/**\n * @component card\n * @example labels=[not valid]\n */\n.card {}",
    { sourceVersion: "0.20.x", path: "src/card.css" },
  );
  expect(invalidHeader.content).toContain("@example labels=[not valid]");
  expect(invalidHeader.report.files[0]?.status).toBe("needs-review");
  expect(invalidHeader.report.files[0]?.issues).toContainEqual(
    expect.objectContaining({ code: "unsupported-legacy-syntax" }),
  );

  const inlineLabel = migrateCssDocDirectivesText(
    "/**\n * @component card\n * @summary - See {@label demo} for this example.\n */\n.card {}",
    { sourceVersion: "0.20.x", path: "src/card.css" },
  );
  expect(inlineLabel.report.files[0]?.status).toBe("needs-review");
  const issue = inlineLabel.report.files[0]?.issues[0];
  expect(issue?.code).toBe("unsupported-legacy-syntax");
  expect(issue?.reason.includes('"{@label}"')).toBe(true);
});

test("reports standalone interaction and alias tags for CSS-backed migration", () => {
  const source = [
    "/**",
    " * @component button",
    " * @interaction Script toggles the busy state.",
    " * @alias .button--subtle maps to .button--quiet.",
    " */",
    ".button {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  const issues = result.report.files[0]?.issues ?? [];
  expect(issues).toHaveLength(2);
  expect(issues.map(({ code }) => code)).toEqual([
    "ambiguous-legacy-syntax",
    "ambiguous-legacy-syntax",
  ]);
  expect(issues[0]?.reason.includes('"{@interaction}"')).toBe(true);
  expect(issues[1]?.reason.includes('"{@alias target}"')).toBe(true);
});

test.each(["interaction", "global"])(
  "migrates a legacy modifier %s marker to header metadata",
  (marker) => {
    const source = [
      "/**",
      " * @component button - Button.",
      ` * @modifier .button--busy - @${marker} Toggled by JavaScript.`,
      " */",
      ".button {}",
      ".button--busy {}",
    ].join("\n");
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.20.x",
      path: "src/button.css",
    });

    expect(result.content).toContain(
      `@modifier .button--busy {@${marker}} - Toggled by JavaScript.`,
    );
    expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
    const after = parseCssDocs(result.content)[0]?.modifiers.find(
      ({ name }) => name === "button--busy",
    );
    expect(after).toMatchObject({ [marker]: true, description: "Toggled by JavaScript." });
    const rerun = migrateCssDocDirectivesText(result.content, {
      sourceVersion: "0.20.x",
      path: "src/button.css",
    });
    expect(rerun.content).toBe(result.content);
  },
);

test("migrates a modifier flag with no prose without leaving an empty divider", () => {
  const source =
    "/** @component button - Button.\n * @modifier .button--busy - @interaction\n */\n.button--busy {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toContain("@modifier .button--busy {@interaction}\n");
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(parseCssDocs(result.content)[0]?.modifiers[0]).toMatchObject({ interaction: true });
});

test("migrates an inline effect only when both CSS-backed endpoints are unique", () => {
  const source = [
    "/**",
    " * @component table - Table.",
    " * @modifier .table--stacked - @affects cell.before - Adds a label.",
    " */",
    ".table {}",
    ".table--stacked {}",
    "/** @component cell - Cell. */",
    ".cell::before {}",
  ].join("\n");
  const options = { sourceVersion: "0.20.x" as const, path: "table.css" };
  const result = migrateCssDocDirectivesText(source, options);
  expect(result.content).toContain(
    "@modifier .table--stacked\n * @affects modifier(.table--stacked) -> cell#pseudo-element(::before) - Adds a label.",
  );
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(parseCssDocs(result.content)[0].modifiers[0].affects).toEqual([
    { target: "cell#pseudo-element(::before)", description: "Adds a label." },
  ]);
  expect(migrateCssDocDirectivesText(result.content, options).content).toBe(result.content);
});

test("reports an unresolvable legacy inline effect without changing it", () => {
  const source = `/** @component table - Table.
 * @modifier .table--stacked - @affects cell.before - Adds a label.
 */
.table--stacked {}
/** @component cell - Cell. */
.cell {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "table.css",
  });
  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "ambiguous-legacy-syntax" })],
  });
});

test("does not interpret modifier prose as legacy metadata when the header has metadata", () => {
  const source =
    "/** @component button - Button.\n * @modifier .button--busy {@global} - @interaction is prose.\n */\n.button--busy {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("migrates a modifier flag whose description starts on the next line", () => {
  const source = [
    "/**",
    " * @component button - Button.",
    " * @modifier .button--busy - @interaction",
    " *   Toggled by JavaScript.",
    " */",
    ".button--busy {}",
  ].join("\r\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toContain(
    "@modifier .button--busy {@interaction} - \r\n *   Toggled by JavaScript.",
  );
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  const after = parseCssDocs(result.content)[0]?.modifiers.find(
    ({ name }) => name === "button--busy",
  );
  expect(after).toMatchObject({ interaction: true, description: "Toggled by JavaScript." });
});

test("migrates a legacy modifier flag followed directly by punctuation", () => {
  const source =
    "/** @component button - Button.\n * @modifier .button--busy - @interaction: toggled.\n */\n.button--busy {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toContain("@modifier .button--busy {@interaction} - : toggled.");
  expect(parseCssDocs(result.content)[0]?.modifiers[0]).toMatchObject({
    interaction: true,
    description: ": toggled.",
  });
});

test("migrates a bare legacy modifier deprecation marker without guessing guidance", () => {
  const source = [
    "/** @component button - Button.",
    " * @modifier .button--old - @deprecated",
    " */",
    ".button {}",
    ".button--old {}",
  ].join("\r\n");
  const options = { sourceVersion: "0.20.x" as const, path: "src/button.css" };
  const result = migrateCssDocDirectivesText(source, options);
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(result.content).toContain("@modifier .button--old {@deprecated}\r\n");
  expect(parseCssDocs(result.content)[0].modifiers[0]).toMatchObject({ deprecated: {} });
  expect(migrateCssDocDirectivesText(result.content, options).content).toBe(result.content);
});

test.each([
  "summary",
  "@visibility",
  "defaultValue",
  "privateRemarks",
  "usage",
  "compat",
  "a11y",
  "accessibility",
  "see",
  "todo",
  "interaction",
  "alias",
  "annotations",
])("reports removed %s tag settings without discarding them", (tag) => {
  const source = `{"ruleSeveritiesByTag": {"${tag}": {"empty-prose": "error"}}}`;
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content).toContain(`"${tag}"`);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "ambiguous-rule-mapping" })],
  });
});

test("reports removed summary-conflict rule settings in global and override scopes", () => {
  const source = JSON.stringify({
    rules: { "record-summary-conflict": "error" },
    overrides: [
      {
        files: ["*.css"],
        ruleSeveritiesByTag: { component: { "record-summary-conflict": "off" } },
      },
    ],
  });
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content).toContain('"record-summary-conflict"');
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(
    result.report.files[0]?.issues.filter((issue) =>
      issue.reason.includes('"record-summary-conflict"'),
    ),
  ).toHaveLength(2);
});

test("reports removed summary-conflict directives without changing their scope", () => {
  const source = "/* cssdoc-disable record-summary-conflict */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });
  expect(result.content).toBe(source);
  expect(
    result.report.files[0]?.issues.some(
      (issue) =>
        issue.code === "unsupported-legacy-syntax" &&
        issue.reason.includes("record-summary-conflict"),
    ),
  ).toBe(true);
});

test("reports removed tags in scoped directives without broadening the suppression", () => {
  const source = "/* cssdoc-disable empty-prose(@summary, modifier) */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });
  expect(result.content).toBe(source);
  const issue = result.report.files[0]?.issues.find((item) =>
    item.reason.includes('Directive tag "@summary"'),
  );
  expect(issue?.code).toBe("unsupported-legacy-syntax");
  expect(source.slice(issue?.range?.start, issue?.range?.end)).toBe("@summary");
});

test.each([
  "summary",
  "privateRemarks",
  "usage",
  "compat",
  "a11y",
  "accessibility",
  "see",
  "todo",
  "interaction",
  "alias",
  "annotations",
])("reports removed %s configuration without changing its settings", (tag) => {
  const source = `{
    "supportForTags": { "@${tag}": false },
    "prose": { "tags": { "@${tag}": "plain" } }
  }`;
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content).toContain(`"@${tag}": false`);
  expect(result.content).toContain(`"@${tag}": "plain"`);
  expect(result.report.files[0]?.issues).toEqual([
    expect.objectContaining({ code: "ambiguous-rule-mapping" }),
    expect.objectContaining({ code: "ambiguous-rule-mapping" }),
  ]);
});

test.each([
  ["deprecated", "{@deprecated} {@replacement .button--new}", "deprecated"],
  ["alias", "{@alias .button--new}", "alias"],
] as const)(
  "migrates a legacy %s relationship with only an unlabelled target link",
  (marker, metadata, field) => {
    const source = [
      "/** @component button - Button.",
      ` * @modifier .button--old - @${marker} {@link .button--new}`,
      " */",
      ".button {}",
      ".button--old {}",
      ".button--new {}",
    ].join("\n");
    const options = { sourceVersion: "0.20.x" as const, path: "src/button.css" };
    const result = migrateCssDocDirectivesText(source, options);
    expect(result.report.files[0]?.status).toBe(marker === "alias" ? "needs-review" : "migrated");
    expect(result.report.files[0]?.issues.map(({ reason }) => reason)).toEqual(
      marker === "alias"
        ? [
            "The migrated alias is an authored relationship, not CSS-proven equivalence. Review its endpoints and published output.",
          ]
        : [],
    );
    expect(result.content).toContain(`@modifier .button--old ${metadata}\n`);
    const modifier = parseCssDocs(result.content)[0].modifiers.find(
      ({ name }) => name === "button--old",
    );
    expect(modifier?.[field]).toEqual({
      canonical: "button--new",
      target: ".button--new",
      canonicalSource: "authored",
    });
    expect(migrateCssDocDirectivesText(result.content, options).content).toBe(result.content);
  },
);

test("reports legacy annotation legends without treating fenced examples as legends", () => {
  const source = [
    "/** @component card - Card.",
    " * @annotations",
    " * 1. First explanation.",
    " * @ref 1",
    " * @example -",
    " * ```css",
    " * @annotations",
    " * ```",
    " */",
    ".card {}",
    "/* @annotations",
    " * 2. Inline explanation.",
    " */",
    ".card--active {}",
    "/* @annotations-extra is not a legend. */",
  ].join("\r\n");
  const options = { sourceVersion: "0.20.x" as const, path: "src/card.css" };
  const result = migrateCssDocDirectivesText(source, options);
  const issues = result.report.files[0]?.issues.filter((issue) =>
    issue.reason.includes('legacy "@annotations" legend'),
  );
  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(issues).toHaveLength(2);
  expect(issues?.map((issue) => source.slice(issue.range!.start, issue.range!.end))).toEqual([
    "@annotations\r\n * 1. First explanation.",
    "/* @annotations\r\n * 2. Inline explanation.\r\n */",
  ]);
  expect(migrateCssDocDirectivesText(result.content, options).report.files[0]?.issues).toEqual(
    result.report.files[0]?.issues,
  );
});

test("review ranges cover migrated alias metadata after a replacement", () => {
  const source = [
    "/** @component button - Button.",
    " * @modifier .button--old - @alias {@link .button--new}",
    " */",
    ".button {}",
    ".button--old {}",
    ".button--new {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });
  const range = result.report.files[0]?.issues[0]?.range;
  expect(range).toBeDefined();
  expect(result.content.slice(range?.start, range?.end).trim()).toBe(
    "@modifier .button--old {@alias .button--new}",
  );
});

test("reports legacy modifier relationship prose for review", () => {
  const source = [
    "/**",
    " * @component button - Button.",
    " * @modifier .button--old - @deprecated {@link .button--new} Use the new variant.",
    " * @modifier .button--alt - @alias {@link .button--new} Alternative spelling.",
    " */",
    ".button--old {}",
    ".button--alt {}",
    ".button--new {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues).toHaveLength(2);
  expect(result.report.files[0]?.issues.map(({ code }) => code)).toEqual([
    "ambiguous-legacy-syntax",
    "ambiguous-legacy-syntax",
  ]);
});

test.each([
  [".button--old {}", "missing replacement"],
  [".button--new {}", "missing source"],
  ["", "missing both endpoints"],
])("preserves a legacy relationship with %s", (rules) => {
  const source = `/** @component button - Button.
 * @modifier .button--old - @deprecated {@link .button--new}
 */
.button {}
${rules}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues.map(({ code }) => code)).toContain(
    "ambiguous-legacy-syntax",
  );
});

test("reports doc-only legacy modifiers that disappear from the 1.0 CSS surface", () => {
  const source = `/** @component button - Button.
 * @modifier .button--busy - @interaction Toggled by JavaScript.
 */
.button {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });
  const issue = result.report.files[0]?.issues.find((item) =>
    item.reason.includes("no matching CSS selector"),
  );
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(issue?.range && source.slice(issue.range.start, issue.range.end)).toContain(
    "@modifier .button--busy",
  );
});

test("reports removed inheritDoc references without rewriting protected examples", () => {
  const source = `/** @component button - Use {@inheritDoc base}.
 * @remarks - Literal \`{@inheritDoc sample}\`.
 */
.button {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });
  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  const issues = result.report.files[0]?.issues.filter(({ reason }) =>
    reason.includes("{@inheritDoc}"),
  );
  expect(issues).toHaveLength(1);
  expect(issues?.[0]?.reason).toContain("@extends");
});

test("preserves a legacy replacement when the CSS names a different canonical modifier", () => {
  const source = `/** @component button - Button.
 * @modifier .button--old - @deprecated {@link .button--alternative}
 */
.button {}
.button--new {}
.button--alternative {}
/* @deprecated use .button--new */
.button--old {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });
  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues.map(({ code }) => code)).toContain(
    "ambiguous-legacy-syntax",
  );
});

test("leaves already-positional example headers unchanged", () => {
  const source = [
    "/**",
    " * @component card",
    " * @example docs, demo {@private} - Example body.",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test.each([
  {
    tag: "@usage",
    body: "- Use arrow keys to navigate.",
    expected: "@remarks usage - Use arrow keys to navigate.",
  },
  {
    tag: "@usage",
    body: "Use arrow keys to navigate.",
    expected: "@remarks usage - Use arrow keys to navigate.",
  },
  {
    tag: "@a11y",
    body: "Announce the selected tab.",
    expected: "@remarks a11y - Announce the selected tab.",
  },
  {
    tag: "@accessibility",
    body: "Announce the selected tab.",
    expected: "@remarks a11y - Announce the selected tab.",
  },
  {
    tag: "@compat",
    body: "- Supports vertical orientation.",
    expected: "@remarks compat - Supports vertical orientation.",
  },
  {
    tag: "@see",
    body: "- See the related navigation guide.",
    expected: "@remarks see - See the related navigation guide.",
  },
  {
    tag: "@todo",
    body: "- Verify keyboard behavior.",
    expected: "@remarks todo - Verify keyboard behavior.",
  },
  {
    tag: "@deprecated",
    body: "Avoid this selector.",
    expected: "@deprecated - Avoid this selector.",
  },
  {
    tag: "@privateRemarks",
    body: "This detail is for maintainers.",
    expected: "@remarks {@private} - This detail is for maintainers.",
  },
])("migrates legacy prose tag $tag without changing its body", ({ tag, body, expected }) => {
  const source = `/**\n * @component card\n * ${tag} ${body}\n */\n.card {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toContain(expected);
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("migrated to-do remarks retain private provenance", () => {
  const source = "/** @component card\n * @todo Internal work.\n */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });
  expect(parseCssDocs(result.content)[0].prose).toContainEqual(
    expect.objectContaining({ remarkKind: "todo", text: "Internal work.", private: true }),
  );
});

test.each([
  ["@category controls", "@group controls"],
  ["@noextend", "@preventExtensions"],
  ["@cssproperty --color - Color.", "@property --color - Color."],
  ["@tokens --color - Color.", "@token --color - Color."],
  ["@animation pulse - Pulse.", "@keyframes pulse - Pulse."],
  ["@responsive screen - Screen.", "@media screen - Screen."],
])("renames legacy tag %s without changing its body", (legacy, expected) => {
  const source = `/**\r\n * @component card\r\n * ${legacy}\r\n */\r\n.card {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });
  expect(result.content).toBe(source.replace(legacy, expected));
  const repeated = migrateCssDocDirectivesText(result.content, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });
  expect(repeated.content).toBe(result.content);
});

test("does not rename legacy tag examples inside fenced prose", () => {
  const source = [
    "/**",
    " * @component card",
    " * @remarks -",
    " * ```css",
    " * @cssproperty --example - An example.",
    " * ```",
    " * @category controls",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });
  expect(result.content).toBe(source.replace("@category", "@group"));
});

test.each(["Tabs switch between panels.", "- Tabs switch between panels."])(
  "moves a single-line legacy summary into the record header: %s",
  (body) => {
    const source = ["/**", " * @component card", ` * @summary ${body}`, " */", ".card {}"].join(
      "\n",
    );
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.20.x",
      path: "src/card.css",
    });

    expect(result.content).toContain("@component card - Tabs switch between panels.");
    expect(result.content).not.toContain("@summary");
    expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
    expect(parseCssDocs(result.content)[0]?.summary).toBe("Tabs switch between panels.");
  },
);

test.each(["\n", "\r\n"])(
  "preserves the full legacy summary around a prose-like divider with %j line endings",
  (newline) => {
    const source = [
      "/**",
      " * @component tabs",
      " * @summary A tabbed interface — a labelled list of panels.",
      " */",
      ".tabs {}",
    ].join(newline);
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.20.x",
      path: "tabs.css",
    });

    expect(result.content).toContain(
      "@component tabs - A tabbed interface — a labelled list of panels.",
    );
    expect(parseCssDocs(result.content)[0]?.summary).toBe(
      "A tabbed interface — a labelled list of panels.",
    );
    expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  },
);

test("preserves links and text on both sides of a legacy summary divider", () => {
  const source = [
    "/**",
    " * @component tabs",
    " * @summary 😀 See {@link panel} - now.",
    " */",
    ".tabs {}",
  ].join("\r\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "tabs.css",
  });

  expect(result.content).toBe(
    source
      .replace("@component tabs", "@component tabs - 😀 See {@link panel} - now.")
      .replace(" * @summary 😀 See {@link panel} - now.\r\n", ""),
  );
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(parseCssDocs(result.content)[0]?.summary).toBe("😀 See {@link panel} - now.");
});

test("reports legacy element profile prefixes for review", () => {
  const source =
    "/** @component card\n * @element compact: span, button - Controls.\n */\n.card {}";
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });
  const issue = result.report.files[0]?.issues.find((item) =>
    item.reason.includes("legacy element profile"),
  );
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(issue?.code).toBe("unsupported-legacy-syntax");
  expect(result.content.slice(issue?.range?.start, issue?.range?.end)).toContain(
    "@element compact: span, button",
  );
  expect(result.content).toContain("@element compact: span, button - Controls.");
  const modern = source.replace("compact: span, button", "span, button {@profile compact}");
  const modernResult = migrateCssDocDirectivesText(modern, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });
  expect(modernResult.report.files[0]?.issues.map(({ reason }) => reason)).not.toContain(
    expect.stringContaining("legacy element profile"),
  );
});

test("reports a legacy summary when the record already has a summary", () => {
  const source = [
    "/**",
    " * @component card - Existing header summary.",
    " * @summary Additional legacy summary.",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0].status).toBe("needs-review");
  expect(
    result.report.files[0].issues.some((issue) => issue.code === "ambiguous-legacy-syntax"),
  ).toBe(true);
});

test("reports legacy property syntax and defaults without conflating registered initial values", () => {
  const source = [
    "/**",
    " * @component card",
    " * @cssproperty --size <length> - Size.",
    " * @defaultValue 2rem",
    " */",
    "@property --size { syntax: '<length>'; inherits: false; initial-value: 1rem; }",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toBe(source.replace("@cssproperty", "@property"));
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues.map((issue) => issue.reason)).toEqual(
    expect.arrayContaining([
      expect.stringContaining("positional property syntax"),
      expect.stringContaining("@defaultValue"),
    ]),
  );
});

test("reports multiline legacy summaries without moving or dropping their prose", () => {
  const source = [
    "/**",
    " * @component card",
    " * @summary Tabs switch between panels.",
    " *   The active panel follows the selected tab.",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0].status).toBe("needs-review");
  expect(
    result.report.files[0].issues.some((issue) => issue.code === "ambiguous-legacy-syntax"),
  ).toBe(true);
  expect(result.report.files[0]?.issues[0]?.reason).toContain("spans multiple lines");
});

test("reports private summary metadata instead of changing it into record visibility", () => {
  const source = [
    "/**",
    " * @component card",
    " * @summary Internal detail {@private}",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.issues[0]?.reason).toContain("contains a private marker");
});

test("migrates private remarks with an existing divider and preserves continuation text", () => {
  const source = [
    "/**",
    " * @component card",
    " * @privateRemarks - Keep this implementation detail internal.",
    " *   It applies to the legacy renderer.",
    " */",
    ".card {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/card.css",
  });

  expect(result.content).toContain(
    "@remarks {@private} - Keep this implementation detail internal.\n *   It applies to the legacy renderer.",
  );
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  const [entry] = parseCssDocs(result.content);
  expect(
    entry?.prose?.filter(({ tag }) => tag === "remarks").map(({ private: isPrivate }) => isPrivate),
  ).toEqual([true]);
});

test.each(["internal", "public"] as const)(
  "migrates explicit %s record visibility",
  (visibility) => {
    const source = [
      "/**",
      " * @component button - Button summary.",
      ` * @visibility ${visibility}`,
      " */",
      ".button {}",
    ].join("\n");
    const result = migrateCssDocDirectivesText(source, {
      sourceVersion: "0.20.x",
      path: "src/button.css",
    });

    expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
    expect(result.content).not.toContain("@visibility");
    expect(result.content).toContain(
      visibility === "internal"
        ? "@component button {@private} - Button summary."
        : "@component button - Button summary.",
    );
    const [entry] = parseCssDocs(result.content);
    expect(entry?.visibility).toBe(visibility === "internal" ? "internal" : undefined);
  },
);

test("reports visibility explanations without discarding them", () => {
  const source = [
    "/**",
    " * @component button",
    " * @visibility internal - Only for internal use.",
    " */",
    ".button {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "ambiguous-legacy-syntax" })],
  });
  expect(result.report.files[0]?.issues[0]?.reason).toContain("has an explanation");
});

test("migrates visibility tags with an empty prose divider", () => {
  const source = [
    "/**",
    " * @component button",
    " * @visibility internal -",
    " */",
    ".button {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).not.toContain("@visibility");
  expect(result.content).toContain("@component button {@private}");
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("reports conflicting public visibility and a private record marker", () => {
  const source = [
    "/**",
    " * @component button {@private}",
    " * @visibility public",
    " */",
    ".button {}",
  ].join("\n");
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "src/button.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "conflicting-declarations" })],
  });
});

test.each(["eslint", "stylelint"] as const)(
  "migrates static %s rule options and reports unknown settings",
  (host) => {
    const config =
      host === "eslint"
        ? `[
  {
    "files": ["**/*.css"],
    "rules": {
      "cssdoc/valid-doc-comments": ["warn", {
        "rules": {
          "private-member-orphaned": "error",
          "undocumented-modifier": "warn",
          "unknown-modifier": "off"
        }
      }]
    }
  }
]`
        : `{
  "rules": {
    "cssdoc/valid-doc-comments": [true, {
      "rules": {
        "private-member-orphaned": "error",
        "undocumented-modifier": "warn",
        "unknown-modifier": "off"
      }
    }]
  }
}`;
    const result = migrateCssDocHostConfigText(config, {
      host,
      sourceVersion: "0.20.x",
      path: host === "eslint" ? "eslint.config.jsonc" : ".stylelintrc.json",
    });

    expect(result.content).toContain('"restricted-member-outside-structure": "error"');
    expect(result.content).toContain('"undocumented-surface": "warn"');
    expect(result.content).not.toContain('"private-member-orphaned"');
    expect(result.content).not.toContain('"undocumented-modifier"');
    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(result.report.files[0]?.issues[0]?.code).toBe("unsupported-config-setting");
    expect(result.report.files[0]?.issues.slice(1).map((issue) => issue.code)).toEqual(
      host === "eslint" ? ["manual-integration-update"] : [],
    );
    const issue = result.report.files[0]?.issues[0];
    expect(result.content.slice(issue?.range?.start, issue?.range?.end)).toBe('"unknown-modifier"');
  },
);

test.each(["eslint", "stylelint"] as const)(
  "reports removed summary settings in %s tag-scoped host options",
  (host) => {
    const source = JSON.stringify({
      rules: {
        "cssdoc/valid-doc-comments": [
          host === "eslint" ? "warn" : true,
          {
            ruleSeveritiesByTag: {
              summary: { "empty-prose": "error" },
              component: { "record-summary-conflict": "off" },
            },
          },
        ],
      },
    });
    const result = migrateCssDocHostConfigText(source, {
      host,
      sourceVersion: "0.20.x",
      path: host === "eslint" ? "eslint.config.json" : ".stylelintrc.json",
    });
    expect(result.content).toBe(source);
    const issues = result.report.files[0]?.issues ?? [];
    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(issues.some((issue) => issue.reason.includes('"summary"'))).toBe(true);
    expect(issues.some((issue) => issue.reason.includes('"record-summary-conflict"'))).toBe(true);
  },
);

test("reports a removed summary-conflict host rule once", () => {
  const source = JSON.stringify({
    rules: {
      "cssdoc/valid-doc-comments": [true, { rules: { "record-summary-conflict": "error" } }],
    },
  });
  const result = migrateCssDocHostConfigText(source, {
    host: "stylelint",
    sourceVersion: "0.20.x",
    path: ".stylelintrc.json",
  });
  expect(result.content).toBe(source);
  expect(
    result.report.files[0]?.issues.filter((issue) =>
      issue.reason.includes('"record-summary-conflict"'),
    ),
  ).toHaveLength(1);
});

test("reports dynamic host configs without changing their source", () => {
  const source = "export default { rules: buildCssDocRules() };";
  const result = migrateCssDocHostConfigText(source, {
    host: "eslint",
    sourceVersion: "0.20.x",
    path: "eslint.config.js",
  });
  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "dynamic-host-config" })],
  });
});

test.each([
  {
    host: "eslint",
    path: "eslint.config.json",
    source: `[
  {
    "files": ["src/**/*.css"],
    "rules": {
      "cssdoc/valid-doc-comments": ["error", {
        "rules": { "undocumented-modifier": "warn" }
      }]
    }
  }
]`,
    expected: {
      ruleSeveritiesByTag: {
        modifier: { "undocumented-surface": "warn" },
      },
    },
  },
  {
    host: "stylelint",
    path: ".stylelintrc.json",
    source: `{
  "overrides": [{
    "files": ["src/**/*.css"],
    "rules": {
      "cssdoc/valid-doc-comments": [true, {
        "rules": { "undocumented-part": "error" }
      }]
    }
  }]
}`,
    expected: {
      ruleSeveritiesByTag: {
        part: { "undocumented-surface": "error" },
      },
    },
  },
] as const)(
  "migrates $host host-rule options inside file-scoped config blocks",
  ({ host, path, source, expected }) => {
    const result = migrateCssDocHostConfigText(source, {
      host,
      sourceVersion: "0.20.x",
      path,
    });

    expect(result.report.files[0]?.status).toBe(host === "eslint" ? "needs-review" : "migrated");
    expect(result.report.files[0]?.issues.map((issue) => issue.code)).toEqual(
      host === "eslint" ? ["manual-integration-update"] : [],
    );
    expect(result.content).not.toContain('"undocumented-modifier"');
    expect(result.content).not.toContain('"undocumented-part"');
    expect(parse(result.content)).toMatchObject(
      host === "eslint"
        ? [{ files: ["src/**/*.css"], rules: { "cssdoc/valid-doc-comments": ["error", expected] } }]
        : {
            overrides: [
              {
                files: ["src/**/*.css"],
                rules: { "cssdoc/valid-doc-comments": [true, expected] },
              },
            ],
          },
    );
  },
);

test("reports removed ESLint presets and wrapper references in static configs", () => {
  const source = JSON.stringify({
    extends: ["plugin:cssdoc/strict", "plugin:cssdoc/relaxed"],
    rules: { "cssdoc/valid-doc-comments": "warn" },
  });
  const result = migrateCssDocHostConfigText(source, {
    host: "eslint",
    sourceVersion: "0.20.x",
    path: "eslint.config.json",
  });
  expect(result.report.files[0]?.issues.map((issue) => issue.code)).toEqual([
    "manual-integration-update",
    "manual-integration-update",
    "manual-integration-update",
  ]);
  expect(result.content).toBe(source);
});

test("migrates deterministic legacy settings while preserving JSONC comments", () => {
  const source = `{
  // Keep the existing project settings.
  "render": {
    "exampleFilters": { "markdown": null },
    "sectionOrder": ["examples", "parts"]
  },
  "rules": { "missing-summary": "error" }
}`;

  const result = migrateConfigText(source, migrationOptions);
  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: {
      exampleFilters: { markdown: "all" },
      sectionOrder: ["examples", "parts"],
    },
    rules: { "missing-summary": "error" },
  });
  expect(result.content).toContain("// Keep the existing project settings.");
  expect(result.report.files[0]).toMatchObject({
    path: "cssdoc.json",
    status: "migrated",
    issues: [],
  });
  expect(result.report.files[0].beforeSha256).not.toBe(result.report.files[0].afterSha256);
});

test("migrates tag-scoped legacy keys in configs and overrides without losing comments", () => {
  const source = `{
  "ruleSeveritiesByTag": {
    // Keep this policy.
    "@category": { "empty-prose": "error" },
    "cssproperty": { "empty-prose": "warn" },
    "tokens": { "empty-prose": "off" }
  },
  "overrides": [{
    "files": "*.css",
    "ruleSeveritiesByTag": { "responsive": { "empty-prose": "off" } }
  }]
}`;
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content).toContain("// Keep this policy.");
  expect(parse(result.content)).toMatchObject({
    ruleSeveritiesByTag: {
      "@group": { "empty-prose": "error" },
      property: { "empty-prose": "warn" },
      token: { "empty-prose": "off" },
    },
    overrides: [{ ruleSeveritiesByTag: { media: { "empty-prose": "off" } } }],
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  expect(migrateConfigText(result.content, migrationOptions).content).toBe(result.content);
});

test.each([
  ['"category"', '"@group"'],
  ['"category"', '"@category"'],
])("reports colliding legacy tag keys %s and %s", (legacy, other) => {
  const source = `{"ruleSeveritiesByTag": {${legacy}: {}, ${other}: {}}}`;
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content).toContain(legacy);
  expect(result.content).toContain(other);
  expect(result.report.files[0].issues).toContainEqual(
    expect.objectContaining({ code: "conflicting-declarations" }),
  );
});

test.each([
  "https://cssdoc.dev/cssdoc.schema.json",
  "https://cssdoc.dev/schemas/0.20.1/cssdoc.schema.json",
  "https://cssdoc.dev/schemas/next/cssdoc.schema.json",
])("pins cssdoc-owned schema %s to the migrating package release", (schema) => {
  const source = `{
  // Schema for editor validation.
  "$schema": "${schema}",
  "rules": {}
}`;
  const result = migrateConfigText(source, migrationOptions);
  const parsed: unknown = parse(result.content);
  if (parsed === null || typeof parsed !== "object" || !("$schema" in parsed)) {
    throw new TypeError("Expected a migrated config with a schema URL");
  }
  expect(Object.keys(parsed)[0]).toBe("configVersion");
  expect(parsed.$schema).toBe(
    `https://cssdoc.dev/schemas/${packageMetadata.version}/cssdoc.schema.json`,
  );
  expect(result.content).toContain("// Schema for editor validation.");
  expect(migrateConfigText(result.content, migrationOptions).content).toBe(result.content);
});

test("leaves a custom config schema URL untouched", () => {
  const schema = "https://example.test/cssdoc.schema.json";
  const result = migrateConfigText(JSON.stringify({ $schema: schema }), migrationOptions);
  expect(parse(result.content)).toMatchObject({ configVersion: 1, $schema: schema });
});

test("migrates the legacy restriction rule in global and file-scoped settings", () => {
  const result = migrateConfigText(
    `{
  "rules": { "private-member-orphaned": "warn" },
  "overrides": [
    { "files": "*.css", "rules": { "private-member-orphaned": "off" } }
  ]
}`,
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    rules: { "restricted-member-outside-structure": "warn" },
    overrides: [{ rules: { "restricted-member-outside-structure": "off" } }],
  });
  expect(result.content).not.toContain('"private-member-orphaned"');
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("reports conflicting legacy and current restriction severities without choosing one", () => {
  const result = migrateConfigText(
    '{ "rules": { "private-member-orphaned": "warn", "restricted-member-outside-structure": "error" } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    rules: {
      "private-member-orphaned": "warn",
      "restricted-member-outside-structure": "error",
    },
  });
  const file = result.report.files[0];
  expect(file?.status).toBe("needs-review");
  const conflict = file?.issues.find((issue) => issue.code === "conflicting-declarations");
  expect(conflict?.reason).toContain("different severities");
  const unsupportedSetting = file?.issues.find(
    (issue) => issue.code === "unsupported-config-setting",
  );
  expect(unsupportedSetting?.reason).toContain("rules.private-member-orphaned");
});

test("migrates legacy surface and reference rules to tag-scoped settings", () => {
  const result = migrateConfigText(
    `{
  "rules": {
    "name-not-in-css": "warn",
    "undocumented-modifier": "error",
    "member-of-unknown-component": "warn",
    "structure-unknown-record": "off",
    "structure-ambiguous-record": "error"
  },
  "overrides": [
    {
      "files": "*.css",
      "rules": {
        "undocumented-part": "off",
        "undocumented-css-part": "warn",
        "members-unknown-component": "error",
        "affects-unknown-component": "off"
      }
    }
  ]
}`,
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    ruleSeveritiesByTag: {
      modifier: {
        "surface-not-found": "warn",
        "undocumented-surface": "error",
      },
      part: {
        "surface-not-found": "warn",
      },
      memberOf: { "reference-not-found": "warn" },
      structure: {
        "reference-not-found": "off",
        "ambiguous-reference": "error",
      },
    },
    overrides: [
      {
        ruleSeveritiesByTag: {
          part: { "undocumented-surface": "off" },
          csspart: { "undocumented-surface": "warn" },
          member: { "reference-not-found": "error" },
          affects: { "reference-not-found": "off" },
        },
      },
    ],
  });
  expect(result.content).not.toMatch(
    /"(?:name-not-in-css|undocumented-modifier|undocumented-part|undocumented-css-part|member-of-unknown-component|members-unknown-component|affects-unknown-component|structure-unknown-record|structure-ambiguous-record)"/u,
  );
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("keeps commented JSONC valid when migrating its only trailing-comma rule", () => {
  const source = `{
  "$schema": "https://cssdoc.dev/cssdoc.schema.json",
  // Components target third-party or immutable HTML via selectors, not convention-based classes.
  "modifierConvention": "bare",
  "rules": {
    // @selector / @part declare selectors explicitly; CSS-drift detection is off.
    "name-not-in-css": "off",
  },
}`;
  const first = migrateConfigText(source, migrationOptions);
  const errors: ParseError[] = [];
  expect(parse(first.content, errors, { allowTrailingComma: true })).toMatchObject({
    configVersion: 1,
    modifierConvention: "bare",
    ruleSeveritiesByTag: {
      modifier: { "surface-not-found": "off" },
      part: { "surface-not-found": "off" },
    },
  });
  expect(errors).toEqual([]);
  expect(first.content).toContain(
    "// @selector / @part declare selectors explicitly; CSS-drift detection is off.",
  );
  expect(parse(first.content)).not.toHaveProperty("rules");
  expect(first.report.files[0]).toMatchObject({ status: "migrated", issues: [] });

  const second = migrateConfigText(first.content, migrationOptions);
  expect(second.content).toBe(first.content);
  expect(second.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("preserves repeated comments while deleting legacy rules without copying string contents", () => {
  const source = `{
  "rules": {
    // shared explanation
    "undocumented-modifier": "off",
    // shared explanation
    "undocumented-part": "off",
    "missing-summary": "warn"
  },
  "$schema": "https://example.test/not-a-comment.jsonc"
}`;
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content.match(/\/\/ shared explanation/gu)).toHaveLength(2);
  expect(parse(result.content)).toMatchObject({
    rules: { "missing-summary": "warn" },
    ruleSeveritiesByTag: {
      modifier: { "undocumented-surface": "off" },
      part: { "undocumented-surface": "off" },
    },
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
  const second = migrateConfigText(result.content, migrationOptions);
  expect(second.content).toBe(result.content);
  expect(second.report.files[0]).toMatchObject({ status: "unchanged", issues: [] });
});

test("preserves inline block comments and CRLF when removing an emptied rules map", () => {
  const source = [
    "{",
    '  "rules": { /* scope explanation */ "undocumented-part": "off" },',
    '  "$schema": "https://example.test/a//b"',
    "}",
  ].join("\r\n");
  const result = migrateConfigText(source, migrationOptions);
  const errors: ParseError[] = [];
  expect(parse(result.content, errors, { allowTrailingComma: true })).toMatchObject({
    $schema: "https://example.test/a//b",
    ruleSeveritiesByTag: { part: { "undocumented-surface": "off" } },
  });
  expect(errors).toEqual([]);
  expect(result.content).toContain("/* scope explanation */");
  expect(result.content.replaceAll("\r\n", "")).not.toContain("\n");
  expect(parse(result.content)).not.toHaveProperty("rules");
});

test("reports conflicting scoped legacy rule settings without choosing a severity", () => {
  const result = migrateConfigText(
    `{
  "rules": { "undocumented-part": "warn" },
  "ruleSeveritiesByTag": {
    "part": { "undocumented-surface": "error" }
  }
}`,
    migrationOptions,
  );
  expect(parse(result.content)).toMatchObject({
    rules: { "undocumented-part": "warn" },
    ruleSeveritiesByTag: { part: { "undocumented-surface": "error" } },
  });
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues).toContainEqual(
    expect.objectContaining({ code: "conflicting-declarations" }),
  );
});

test("reports ambiguous alias rule mappings in global and file-scoped settings", () => {
  const source = `{
  "rules": { "alias-requires-canonical": "error" },
  "overrides": [
    { "files": "*.css", "rules": { "alias-requires-canonical": "warn" } }
  ]
}`;
  const result = migrateConfigText(source, migrationOptions);
  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    rules: { "alias-requires-canonical": "error" },
    overrides: [{ rules: { "alias-requires-canonical": "warn" } }],
  });
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues).toHaveLength(2);
  expect(
    result.report.files[0]?.issues.every((issue) => issue.code === "ambiguous-rule-mapping"),
  ).toBe(true);
  expect(result.report.files[0]?.issues.every((issue) => issue.range !== undefined)).toBe(true);
});

test("reports a demo-only section for review without silently enabling all examples", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage"] } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: { sectionOrder: ["demo", "remarks:usage"] },
  });
  const issues = result.report.files[0]?.issues ?? [];
  const demoIssue = issues.find((issue) => issue.code === "ambiguous-legacy-syntax");
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(demoIssue?.reason).toContain("without `examples`");
  expect(demoIssue?.range?.start).toBeTypeOf("number");
  expect(demoIssue?.range?.end).toBeTypeOf("number");
  expect(issues.some((issue) => issue.code === "unsupported-config-setting")).toBe(true);
});

test("merges demo and example sections once and reports changed relative placement", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage", "examples"] } }',
    migrationOptions,
  );

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: { sectionOrder: ["remarks:usage", "examples"] },
  });
  expect(
    result.report.files[0]?.issues.some((issue) =>
      issue.reason.includes("relative section placement"),
    ),
  ).toBe(true);
});

test("migrates legacy remark section keys without changing their order", () => {
  const result = migrateConfigText(
    '{ "render": { "sectionOrder": ["usage", "compat", "accessibility", "see", "parts"] } }',
    migrationOptions,
  );
  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    render: {
      sectionOrder: ["remarks:usage", "remarks:compat", "remarks:a11y", "remarks:see", "parts"],
    },
  });
  expect(result.report.files[0]).toMatchObject({ status: "migrated", issues: [] });
});

test("reports invalid target settings and malformed input without dropping content", () => {
  const source = '{ "unknownSetting": true }';
  const invalid = migrateConfigText(source, migrationOptions);
  expect(parse(invalid.content)).toMatchObject({ configVersion: 1, unknownSetting: true });
  expect(invalid.report.files[0].issues).toContainEqual(
    expect.objectContaining({ code: "unsupported-config-setting" }),
  );

  const malformedSource = '{ "rules":';
  const malformed = migrateConfigText(malformedSource, migrationOptions);
  expect(malformed.content).toBe(malformedSource);
  expect(malformed.report.files[0]).toMatchObject({
    status: "needs-review",
    beforeSha256: malformed.report.files[0].afterSha256,
    issues: [expect.objectContaining({ code: "unsupported-config-setting" })],
  });
});

test("preserves unsupported legacy example filters and removed rules for review", () => {
  const source = `{
  "exampleFilters": {
    "markdown": ["Basic"],
    "html": ["*"],
    "json": ["Basic"]
  },
  "rules": {
    "incomplete-example": "warn"
  }
}`;
  const result = migrateConfigText(source, {
    ...migrationOptions,
    path: "servers/vscode/examples/cssdoc.jsonc",
  });
  const issues = result.report.files[0]?.issues ?? [];
  const filterIssue = issues.find((issue) => issue.reason.includes("exampleFilters"));
  const ruleIssue = issues.find((issue) => issue.reason.includes("rules.incomplete-example"));

  expect(parse(result.content)).toMatchObject({
    configVersion: 1,
    exampleFilters: {
      markdown: ["Basic"],
      html: ["*"],
      json: ["Basic"],
    },
    rules: { "incomplete-example": "warn" },
  });
  expect(result.report.files[0]).toMatchObject({ status: "needs-review" });
  expect(issues).toHaveLength(2);
  expect(filterIssue?.code).toBe("unsupported-config-setting");
  expect(result.content.slice(filterIssue?.range?.start, filterIssue?.range?.end)).toBe(
    '"exampleFilters"',
  );
  expect(ruleIssue?.code).toBe("unsupported-config-setting");
  expect(result.content.slice(ruleIssue?.range?.start, ruleIssue?.range?.end)).toBe(
    '"incomplete-example"',
  );
});

test("treats a versioned config as an unchanged no-op", () => {
  const source = '{ "configVersion": 1, "rules": { "missing-summary": "warn" } }';
  const result = migrateConfigText(source, migrationOptions);
  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "unchanged",
    beforeSha256: result.report.files[0].afterSha256,
    issues: [],
  });

  const invalid = '{ "configVersion": 1, "unknownSetting": true }';
  const invalidResult = migrateConfigText(invalid, migrationOptions);
  expect(invalidResult.content).toBe(invalid);
  expect(invalidResult.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "unsupported-config-setting" })],
  });
});

test("validates persisted report versions, issue codes, and file status invariants", () => {
  const migrated = migrateConfigText(
    '{ "rules": { "missing-summary": "warn" } }',
    migrationOptions,
  );
  expect(parseCssDocConfigMigrationReport(JSON.stringify(migrated.report))).toEqual(
    migrated.report,
  );

  expect(() =>
    parseCssDocConfigMigrationReport(JSON.stringify({ ...migrated.report, reportVersion: 2 })),
  ).toThrow("Unsupported migration report version");
  expect(() =>
    parseCssDocConfigMigrationReport(
      JSON.stringify({
        sourceVersion: migrated.report.sourceVersion,
        targetVersion: migrated.report.targetVersion,
        files: migrated.report.files,
      }),
    ),
  ).toThrow("Unsupported migration report version");

  const unchanged = migrateConfigText(
    '{ "configVersion": 1, "rules": { "missing-summary": "warn" } }',
    migrationOptions,
  );
  const inconsistentStatus = {
    ...unchanged.report,
    files: unchanged.report.files.map((file) => ({ ...file, status: "migrated" })),
  };
  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(inconsistentStatus))).toThrow(
    "Inconsistent migration status",
  );

  const review = migrateConfigText('{ "unknownSetting": true }', migrationOptions);
  const invalidIssueCode = {
    ...review.report,
    files: review.report.files.map((file) => ({
      ...file,
      issues: file.issues.map((issue) => ({ ...issue, code: "unknown-report-code" })),
    })),
  };
  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(invalidIssueCode))).toThrow(
    "Invalid migration issue fields",
  );

  const fileFailure = {
    ...review.report,
    files: review.report.files.map((file) => ({
      ...file,
      issues: file.issues.map((issue) => ({ ...issue, code: "file-missing" })),
    })),
  };
  expect(
    parseCssDocConfigMigrationReport(JSON.stringify(fileFailure)).files[0]?.issues[0]?.code,
  ).toBe("file-missing");
});

test("rejects malformed or non-project-relative persisted report data", () => {
  expect(() => parseCssDocConfigMigrationReport("{")).toThrow(SyntaxError);

  const result = migrateConfigText(
    '{ "configVersion": 1, "rules": { "missing-summary": "warn" } }',
    migrationOptions,
  );
  const outsideProject = {
    ...result.report,
    files: result.report.files.map((file) => ({ ...file, path: "../outside.json" })),
  };
  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(outsideProject))).toThrow(
    "Invalid migration file fields",
  );
  const absolutePath = {
    ...result.report,
    files: result.report.files.map((file) => ({ ...file, path: "C:/outside.json" })),
  };
  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(absolutePath))).toThrow(
    "Invalid migration file fields",
  );

  const extendedReport = { ...result.report, extraField: true };
  expect(() => parseCssDocConfigMigrationReport(JSON.stringify(extendedReport))).toThrow(
    "Invalid migration report root",
  );
});

test("preserves unresolved report state on no-op reruns and resumes unchanged legacy input", () => {
  const source = '{ "render": { "sectionOrder": ["demo"] } }';
  const first = migrateConfigText(source, migrationOptions);
  const previousFile = first.report.files[0];
  expect(previousFile?.status).toBe("needs-review");

  const noOp = migrateConfigText(first.content, { ...migrationOptions, previousFile });
  expect(noOp.content).toBe(first.content);
  expect(JSON.stringify(noOp.report)).toBe(JSON.stringify(first.report));
  expect(noOp.report.files[0]?.issues).toEqual(previousFile?.issues);

  const resumed = migrateConfigText(source, { ...migrationOptions, previousFile });
  expect(resumed.content).toBe(first.content);
  expect(resumed.report.files[0]?.issues).toEqual(previousFile?.issues);
});

test("doesn't overwrite content changed since the prior migration report", () => {
  const first = migrateConfigText('{ "render": { "sectionOrder": ["demo"] } }', migrationOptions);
  const previousFile = first.report.files[0];
  const changedSource = `${first.content}\n// Author edit\n`;
  const rerun = migrateConfigText(changedSource, { ...migrationOptions, previousFile });

  expect(rerun.content).toBe(changedSource);
  expect(rerun.report.files[0]).toMatchObject({
    status: "needs-review",
    beforeSha256: rerun.report.files[0]?.afterSha256,
    issues: [...(previousFile?.issues ?? []), expect.objectContaining({ code: "file-changed" })],
  });
  expect(() =>
    migrateConfigText(changedSource, {
      ...migrationOptions,
      path: "other.json",
      previousFile,
    }),
  ).toThrow("Previous migration report path doesn't match");
});

test("records author resolutions, refreshes remaining ranges, and retains other issues", () => {
  const first = migrateConfigText(
    '{ "render": { "sectionOrder": ["demo", "usage"] }, "unknownSetting": true }',
    migrationOptions,
  );
  const file = first.report.files[0];
  const demoIssue = file?.issues.find((issue) => issue.reason.includes("without `examples`"));
  const demoSettingIssues =
    file?.issues.filter((issue) => issue.reason.includes("render.sectionOrder.0")) ?? [];
  const settingIssue = file?.issues.find((issue) => issue.reason.includes("unknownSetting"));
  expect(demoIssue).toBeDefined();
  expect(demoSettingIssues.length).toBeGreaterThan(0);
  expect(settingIssue).toBeDefined();
  if (file === undefined || demoIssue === undefined || settingIssue === undefined) {
    throw new Error("Missing migration fixture issues.");
  }

  const reviewedContent = first.content.replace('"demo"', '"examples"');
  const settingStart = reviewedContent.indexOf('"unknownSetting"');
  const resolvedIssueIds = [demoIssue.id, ...demoSettingIssues.map((issue) => issue.id)];
  const issueRanges = Object.fromEntries(
    file.issues
      .filter((issue) => !resolvedIssueIds.includes(issue.id))
      .map((issue) => [
        issue.id,
        issue.id === settingIssue.id
          ? { start: settingStart, end: settingStart + '"unknownSetting"'.length }
          : null,
      ]),
  );
  const resolved = recordCssDocConfigMigrationResolution(first.report, {
    path: file.path,
    content: reviewedContent,
    resolvedIssueIds,
    issueRanges,
  });

  const updatedFile = resolved.files[0];
  expect(updatedFile?.status).toBe("needs-review");
  expect(updatedFile?.beforeSha256).toBe(updatedFile?.afterSha256);
  expect(updatedFile?.beforeSha256).not.toBe(file.beforeSha256);
  expect(updatedFile?.issues).toEqual([
    {
      ...settingIssue,
      range: { start: settingStart, end: settingStart + '"unknownSetting"'.length },
    },
  ]);
  expect(() =>
    recordCssDocConfigMigrationResolution(first.report, {
      path: file.path,
      content: reviewedContent,
      resolvedIssueIds: [demoIssue.id],
      issueRanges: {},
    }),
  ).toThrow("every unresolved issue");
  expect(() =>
    recordCssDocConfigMigrationResolution(first.report, {
      path: file.path,
      content: reviewedContent,
      resolvedIssueIds: ["unknown-issue"],
      issueRanges: {},
    }),
  ).toThrow("isn't present");
});
