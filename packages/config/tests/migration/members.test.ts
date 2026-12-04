import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectivesText } from "../../src/migrate.ts";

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
