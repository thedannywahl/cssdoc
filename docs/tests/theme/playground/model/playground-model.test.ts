import { cssValueSites } from "@cssdoc/index";
import { cssValueSites as cssValueSites018 } from "@cssdoc/index-018";
import { cssValueSites as cssValueSites020 } from "@cssdoc/index-020";
import { expect, test } from "vite-plus/test";

import {
  assignedValues,
  safeModel,
} from "../../../../.vitepress/theme/playground/model/playground-model.ts";

test.each([cssValueSites, cssValueSites018, cssValueSites020])(
  "ignores a release parser's malformed CSS error",
  (parse) => {
    expect(assignedValues(() => parse(".tabs {").assignments)).toEqual({});
  },
);

test("propagates unexpected assignment errors", () => {
  const failure = new Error("unexpected index failure");
  expect(() =>
    assignedValues(() => {
      throw failure;
    }),
  ).toThrow(failure);
});

test("reports errors and non-Error throws in the model", () => {
  expect(
    safeModel(() => {
      // Exercise parsers that throw a non-Error value.
      // oxlint-disable eslint/no-throw-literal typescript/only-throw-error
      throw "broken parser";
      // oxlint-enable eslint/no-throw-literal typescript/only-throw-error
    }),
  ).toEqual({ entries: [], diagnostics: [], error: "broken parser" });
  expect(
    safeModel(() => {
      throw new Error("bad CSS");
    }),
  ).toEqual({ entries: [], diagnostics: [], error: "bad CSS" });
});
