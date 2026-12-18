import { atRule, decl, parse, rule } from "postcss";
import { expect, test } from "vite-plus/test";

import {
  hasDynamicAtRulePrelude,
  hasDynamicDeclarationName,
  hasDynamicDeclarationValue,
  hasDynamicRuleSelector,
} from "../src/interpolation.ts";
import type { CssInterpolationRange } from "../src/model.ts";

test("dynamic interpolation requires parser source offsets, but statement masks do not", () => {
  const dynamic: CssInterpolationRange[] = [{ start: 0, end: 1, kind: "dynamic" }];
  const statement: CssInterpolationRange[] = [{ start: 0, end: 1, kind: "statement" }];
  const checks = [
    (ranges: CssInterpolationRange[]) =>
      hasDynamicDeclarationName(decl({ prop: "color", value: "red" }), ranges),
    (ranges: CssInterpolationRange[]) =>
      hasDynamicDeclarationValue(decl({ prop: "color", value: "red" }), ranges),
    (ranges: CssInterpolationRange[]) =>
      hasDynamicAtRulePrelude(atRule({ name: "media", params: "screen" }), ranges),
    (ranges: CssInterpolationRange[]) =>
      hasDynamicRuleSelector(rule({ selector: ".card" }), ranges),
  ];

  for (const check of checks) {
    expect(check(statement)).toBe(false);
    expect(() => check(dynamic)).toThrow("The CSS parser must provide node offsets");
  }
});

test("dynamic declaration values require preserved separators", () => {
  const root = parse(".card { color: red }");
  const { first } = root;
  if (!first || first.type !== "rule") throw new Error("Missing rule");
  const declaration = first.first;
  if (!declaration || declaration.type !== "decl") throw new Error("Missing declaration");
  delete declaration.raws.between;

  expect(() =>
    hasDynamicDeclarationValue(declaration, [{ start: 15, end: 18, kind: "dynamic" }]),
  ).toThrow("The CSS parser must preserve declaration separators");
});
