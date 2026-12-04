import { expect, test } from "vite-plus/test";

import {
  RULE_CATEGORIES,
  RULE_DESCRIPTIONS,
  RULE_DOCS_BASE_URL,
  ruleDocsUrl,
} from "../src/docs.ts";
import { isRuleId, RULE_CATALOG } from "../src/index.ts";

test("documents every rule once in a known category", () => {
  const categories = RULE_CATEGORIES.map(({ id }) => id);

  expect(new Set(categories).size).toBe(categories.length);
  expect(Object.keys(RULE_DESCRIPTIONS).sort()).toEqual(Object.keys(RULE_CATALOG).sort());

  const ids = Object.keys(RULE_CATALOG).filter((id) => isRuleId(id));

  expect(ids).toHaveLength(Object.keys(RULE_CATALOG).length);

  for (const id of ids) {
    expect(categories).toContain(RULE_CATALOG[id].category);
    expect(RULE_DESCRIPTIONS[id]).not.toBe("");
  }
});

test("descriptions are safe outside inline code spans", () => {
  for (const description of Object.values(RULE_DESCRIPTIONS)) {
    const prose = description
      .split("`")
      .filter((_, index) => index % 2 === 0)
      .join("");

    expect(prose).not.toContain("<");
    expect(prose).not.toContain("{{");
  }

  expect(ruleDocsUrl("missing-summary")).toBe(`${RULE_DOCS_BASE_URL}#missing-summary`);
});
