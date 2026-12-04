import { expect, test } from "vite-plus/test";

import { migrateCssDocDirectivesText } from "../../src/migrate.ts";

test.each([
  ["duplicate summaries", "@summary First.\n * @summary Second.", "Multiple"],
  ["unsupported visibility", "@visibility protected", "isn't supported"],
  ["conflicting visibility", "@visibility public\n * @visibility internal", "Multiple"],
])("preserves %s for manual review", (_label, tags, reason) => {
  const source = `/** @component card\n * ${tags}\n */\n.card {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]?.status).toBe("needs-review");
  expect(result.report.files[0]?.issues.some((issue) => issue.reason.includes(reason))).toBe(true);
});

test("removes redundant legacy internal visibility without duplicating private metadata", () => {
  const source = `/** @component card {@private}
 * @visibility internal
 */
.card {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toContain("@component card {@private}");
  expect(result.content).not.toContain("@visibility");
  expect(result.report.files[0]?.status).toBe("migrated");
});

test("moves a legacy summary with an explicit divider into its record header", () => {
  const source = `/** @component card
 * @summary - A card.
 */
.card {}`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toContain("@component card - A card.");
  expect(result.content).not.toContain("@summary");
});

test("reports prose without the required divider instead of rewriting it", () => {
  const source = `/** @component card
 * @property --card-color Card color.
 */
.card { color: var(--card-color); }`;
  const result = migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
  });

  expect(result.content).toBe(source);
  expect(
    result.report.files[0]?.issues.some((issue) => issue.reason.includes("prose divider")),
  ).toBe(true);
});
