import { RULE_CATALOG, RULE_DEFAULT_SEVERITIES } from "@cssdoc/rules";
import { expect, test } from "vite-plus/test";

import loader from "../../.vitepress/data/lint-rule-reference.data.js";

test("the lint reference lists each rule once with its configured default", async () => {
  const groups = await loader.load();
  const rules = groups.flatMap((group) => group.rules);

  expect(new Set(rules.map((rule) => rule.name)).size).toBe(rules.length);
  expect(rules.map((rule) => rule.name).sort()).toEqual(
    Object.keys(RULE_DEFAULT_SEVERITIES).sort(),
  );

  for (const rule of rules) {
    expect(rule.severity).toBe(RULE_DEFAULT_SEVERITIES[rule.name]);
    expect(rule.applicability).toBe(RULE_CATALOG[rule.name].applicability);
    expect(rule.descriptionHtml).not.toBe("");
    expect(rule.examplesHtml).toContain("<strong>Passes</strong>");
  }

  expect(rules.find((rule) => rule.name === "missing-summary")?.descriptionHtml).toContain(
    "summary in its header",
  );
  expect(rules.map((rule) => rule.name)).not.toContain("record-summary-conflict");
});

test("examples render highlighted CSS and their cssdoc.json override", async () => {
  const rules = (await loader.load()).flatMap((group) => group.rules);
  const namespaced = rules.find((rule) => rule.name === "unknown-custom-property");

  expect(namespaced?.examplesHtml).toContain("<strong>Fails:");
  expect(namespaced?.examplesHtml).toContain("language-css");
  expect(namespaced?.examplesHtml).toContain("propertyNamespaces");
});
