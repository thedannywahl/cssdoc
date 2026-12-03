import { expect, test } from "vite-plus/test";

import { DEFAULT_RULE_SEVERITIES } from "../../../packages/providers/src/index.ts";
import loader from "../../.vitepress/data/lint-rule-reference.data.js";

test("the lint reference lists each rule once with its configured default", () => {
  const groups = loader.load();
  const rules = groups.flatMap((group) => group.rules);
  expect(new Set(rules.map((rule) => rule.name)).size).toBe(rules.length);
  expect(rules.map((rule) => rule.name).sort()).toEqual(
    Object.keys(DEFAULT_RULE_SEVERITIES).sort(),
  );
  for (const rule of rules) {
    expect(rule.severity).toBe(DEFAULT_RULE_SEVERITIES[rule.name]);
    expect(rule.descriptionHtml).not.toBe("");
  }
  expect(rules.find((rule) => rule.name === "missing-summary")?.descriptionHtml).toContain(
    "summary in its header",
  );
  expect(rules.map((rule) => rule.name)).not.toContain("record-summary-conflict");
});
