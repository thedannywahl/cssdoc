import { expect, expectTypeOf, test } from "vite-plus/test";

import { CSSDOC_COMPONENT_REF, CSSDOC_PART_NAME, PATTERN_DEFINITIONS } from "../src/index.ts";

test("asserted native literals expose checked captures and remain native regexes", () => {
  expectTypeOf(CSSDOC_COMPONENT_REF).toExtend<RegExp>();
  expectTypeOf(CSSDOC_PART_NAME).toExtend<RegExp>();
  expectTypeOf(CSSDOC_PART_NAME.exec("label")?.groups.name).toEqualTypeOf<string | undefined>();
  expectTypeOf(PATTERN_DEFINITIONS.CSSDOC_COMPONENT_REF.regex).toEqualTypeOf<RegExp | undefined>();

  const match = CSSDOC_COMPONENT_REF.exec("card");

  expect(match).not.toBeNull();

  if (!match) throw new Error("Expected a match");

  expectTypeOf(match[0]).toEqualTypeOf<string>();
  expectTypeOf(match.groups.max).toEqualTypeOf<string | undefined>();

  // @ts-expect-error Capture names reject unknown keys.
  expect(match.groups.missing).toBeUndefined();

  // @ts-expect-error An optional capture needs a participation check.
  const unchecked: string = match.groups.max;

  expect(unchecked).toBeUndefined();

  expect(match.groups.ref).toBe("card");
  expect(match.groups.max).toBeUndefined();
});
