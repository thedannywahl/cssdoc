import { expect, test } from "vite-plus/test";

import { resolveNaming, resolveRuleOptions, resolveRuleSeverities } from "../src/types.ts";

test("merges severity overrides and omitted values", () => {
  const resolved = resolveRuleSeverities({
    "missing-summary": "off",
    "unknown-modifier": "off",
    "invalid-default-value": "error",
    "duplicate-record-id": undefined,
  });

  expect(resolved["missing-summary"]).toBe("off");
  expect(resolved["unknown-modifier"]).toBe("off");
  expect(resolved["invalid-default-value"]).toBe("error");
  expect(resolved["duplicate-record-id"]).toBe("error");
  expect(resolveRuleSeverities()["unknown-modifier"]).toBe("warn");
});

test("rejects boolean and unknown rule severities from untyped callers", () => {
  for (const value of [true, false, "warning"]) {
    expect(() => {
      Reflect.apply(resolveRuleSeverities, undefined, [{ "unknown-modifier": value }]);
    }).toThrow("Invalid severity for rule");
  }
});

test("merges rule options without replacing the other family's defaults", () => {
  expect(resolveRuleOptions({ values: { allowInherit: true } })).toEqual({
    values: { allowInherit: true },
    sealed: { mode: "strict" },
    tagOrder: [],
    propertyNameForm: "either",
    propertyNamespaces: [],
    sinceFormat: "any",
    membership: { conflicts: "unresolved", reciprocity: "infer" },
  });
  expect(resolveRuleOptions({ sealed: { mode: "compat" } })).toEqual({
    values: { allowInherit: false },
    sealed: { mode: "compat" },
    tagOrder: [],
    propertyNameForm: "either",
    propertyNamespaces: [],
    sinceFormat: "any",
    membership: { conflicts: "unresolved", reciprocity: "infer" },
  });
  expect(
    resolveRuleOptions({
      tagOrder: ["remarks.usage"],
      propertyNameForm: "bare",
      propertyNamespaces: ["acme"],
      sinceFormat: { pattern: "^v[0-9]+$" },
      membership: { conflicts: "unresolved", reciprocity: "require" },
    }),
  ).toEqual({
    values: { allowInherit: false },
    sealed: { mode: "strict" },
    tagOrder: ["remarks.usage"],
    propertyNameForm: "bare",
    propertyNamespaces: ["acme"],
    sinceFormat: { pattern: "^v[0-9]+$" },
    membership: { conflicts: "unresolved", reciprocity: "require" },
  });
});

test("accepts naming presets and custom patterns and rejects malformed patterns", () => {
  const naming = resolveNaming({ component: "pascalCase", part: "^x-[a-z]+$" });

  expect(naming.component?.test("Button")).toBe(true);
  expect(naming.component?.test("button")).toBe(false);
  expect(naming.part?.test("x-label")).toBe(true);
  expect(naming.part?.test("label")).toBe(false);
  expect(resolveNaming({ component: "" }).component).toBeUndefined();
  expect(() => resolveNaming({ part: "[" })).toThrow(SyntaxError);
  expect(resolveNaming({ component: "toString" }).component?.test("toString")).toBe(true);
});
