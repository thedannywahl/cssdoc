import { expect, test } from "vite-plus/test";

import { DEFAULT_RULE_SEVERITIES } from "../../../packages/providers/src/index.ts";
import loader from "../../.vitepress/data/lint-rule-reference.data.js";

test("the lint reference lists each rule once with its configured default", async () => {
  const groups = await loader.load();
  const rules = groups.flatMap((group) => group.rules);
  expect(new Set(rules.map((rule) => rule.name)).size).toBe(rules.length);
  expect(rules.map((rule) => rule.name).sort()).toEqual(
    Object.keys(DEFAULT_RULE_SEVERITIES).sort(),
  );
  for (const rule of rules) {
    expect(rule.severity).toBe(DEFAULT_RULE_SEVERITIES[rule.name]);
    expect(rule.descriptionHtml).not.toBe("");
    expect(rule.examplesHtml).toContain("<strong>Passes</strong>");
  }
  expect(rules.find((rule) => rule.name === "missing-summary")?.descriptionHtml).toContain(
    "summary in its header",
  );
  expect(rules.map((rule) => rule.name)).not.toContain("record-summary-conflict");
});

test("examples render highlighted CSS and leave runner-only options out of the config", async () => {
  const rules = (await loader.load()).flatMap((group) => group.rules);
  const prefixed = rules.find((rule) => rule.name === "unknown-custom-property");
  expect(prefixed?.examplesHtml).toContain("<strong>Fails:");
  expect(prefixed?.examplesHtml).toContain("language-css");
  expect(prefixed?.examplesHtml).not.toContain("propertyPrefix");
});
