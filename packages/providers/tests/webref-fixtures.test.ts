import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { RULE_DOCS } from "../../rules/src/docs.ts";
import { WEBREF_FIXTURES } from "../../rules/src/fixtures/webref.ts";
import { lintModel } from "../src/index.ts";

test("the rule reference includes webref fixtures", () => {
  for (const rule of ["unknown-element", "obsolete-element", "invalid-property-syntax"] as const) {
    expect(RULE_DOCS[rule].fixtures).toEqual(WEBREF_FIXTURES[rule]);
  }
});

test.each(Object.entries(WEBREF_FIXTURES))(
  "%s documentation fixtures match diagnostics",
  (rule, fixtures) => {
    for (const fixture of fixtures.passes) {
      expect(
        lintModel(createIndex(fixture.css)).filter((diagnostic) => diagnostic.rule === rule),
      ).toEqual([]);
    }
    for (const fixture of fixtures.fails) {
      const diagnostics = lintModel(createIndex(fixture.css)).filter(
        (diagnostic) => diagnostic.rule === rule,
      );

      expect(diagnostics).toHaveLength(fixture.expect?.count ?? 1);
      expect(
        diagnostics.every(({ tag }) => !fixture.expect?.tag || tag === fixture.expect.tag),
      ).toBe(true);
    }
  },
);
