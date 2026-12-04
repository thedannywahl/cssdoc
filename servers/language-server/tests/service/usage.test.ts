import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import {
  classAttrAt,
  usageDiagnostics,
  usageSiteAt,
  usageTokenAt,
} from "../../src/service/usage.ts";

test("locates class attribute tokens and their source ranges", () => {
  const text = `<button title="Hello" className={'card card--large'}></button>`;
  const start = text.indexOf("card card--large");

  expect(classAttrAt(text, start + 5)).toEqual({
    tokens: ["card", "card--large"],
    members: [
      { token: "card", start, end: start + 4 },
      { token: "card--large", start: start + 5, end: start + 16 },
    ],
    valueStart: start,
    valueEnd: start + 16,
  });
  expect(classAttrAt(text, 0)).toBeUndefined();
});

test("locates a dynamic usage site with and without a documented component", () => {
  const text = `<button :class="['card', 'card--large']"></button>`;
  const start = text.indexOf("card--large");
  const index = createIndex("/** @component card */ .card {}");
  const scopes = [{ dir: "", index, severities: DEFAULT_RULE_SEVERITIES, naming: {} }];

  expect(usageSiteAt(text, start)).toEqual(["card", "card--large"]);
  expect(usageSiteAt(text, 0)).toBeUndefined();
  expect(usageTokenAt(text, start, scopes)).toEqual({ token: "card--large", base: "card" });
  expect(usageTokenAt(text, start, [])).toEqual({ token: "card--large", base: undefined });
  expect(usageTokenAt(text, 0, scopes)).toBeUndefined();
});

test("checks only convention attributes on documented components and deduplicates diagnostics", () => {
  const index = createIndex('/** @component card */ .card {} .card[data-variant="known"] {}', {
    modifierConvention: { structure: "attribute", separator: "data-" },
  });
  const scope = { dir: "", index, severities: DEFAULT_RULE_SEVERITIES, naming: {} };
  const text = `<div title="ignored" data-variant="bad"></div>
<div class="card" title="ignored" data-variant="bad"></div>`;
  const seen = new Set<string>();
  const diagnostics = usageDiagnostics(text, scope, seen, DEFAULT_RULE_SEVERITIES);

  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]).toMatchObject({
    code: "unknown-modifier",
    range: { start: { line: 1, character: 34 } },
  });
  expect(usageDiagnostics(text, scope, seen, DEFAULT_RULE_SEVERITIES)).toEqual([]);
});
