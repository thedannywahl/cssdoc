import { parseCssDocs } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectivesText } from "../../src/migrate.ts";
import {
  inspectLegacyMembers,
  inspectLegacyNames,
  inspectLegacyStructureRestrictions,
} from "../../src/migration/members.ts";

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

test.each([
  {
    name: "reports malformed legacy member lists without changing their source",
    source: "/**\n * @component tabs\n * @members tab,,panel\n */\n.tabs {}",
    path: "src/tabs.css",
    reason: 'legacy "@members" list',
  },
  {
    name: "refuses member list edits without an isolated source line",
    source: "/** @component tabs\n * @members tab, panel */\n.tabs {}",
    path: "tabs.css",
    reason: "isn't an isolated single-line block",
  },
  {
    name: "reports prose that could be mistaken for positional membership metadata",
    source: "/**\n * @component tabs\n * @member panel - description private\n */\n.tabs {}",
    path: "src/tabs.css",
    reason: "trailing `private` in membership prose is ambiguous",
  },
  {
    name: "reports positional membership restrictions combined with prose",
    source: "/** @component tabs\n * @member panel private - Explanation.\n */\n.tabs {}",
    path: "tabs.css",
    reason: "combined with unsupported syntax",
  },
])("$name", ({ source, path, reason }) => {
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path,
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.issues[0]?.reason).toContain(reason);
});

test("ignores member-list spans that no longer map to the source", () => {
  const source = "/** @component tabs\n * @members tab, panel\n */\n.tabs {}";
  const result = inspectLegacyMembers("", createIndex(source));

  expect(result).toEqual({ edits: [], issues: [] });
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

test("refuses nested restriction edits when the source has changed", () => {
  const source = `/** @component tabs
 * @structure
 * .tabs {
 *   @member tab private {}
 * }
 */
.tabs {}`;
  const result = inspectLegacyStructureRestrictions(
    source.replace("private", "Private"),
    createIndex(source),
  );

  expect(result.edits).toEqual([]);
  expect(result.issues[0]?.reason).toContain("couldn't be mapped");
});

test("refuses to rewrite membership restrictions against stale source", () => {
  const source = "/** @component tabs\n * @member panel private\n */\n.tabs {}";
  const index = createIndex(source);
  const result = inspectLegacyNames(source.replace("private", "Private"), index);

  expect(result.edits).toEqual([]);
  expect(result.issues[0]?.reason).toContain("couldn't be mapped");
});

test("refuses a positional surface alias when the indexed source has changed", () => {
  const source = `/** @component card
 * @part .icon glyph - Icon.
 */
.card .icon {}`;
  const index = createIndex(source);
  const result = inspectLegacyNames(source.replace("glyph", "other"), index);

  expect(result.edits).toEqual([]);
  expect(result.issues[0]?.reason).toContain("positional alias or a descendant selector");
});
