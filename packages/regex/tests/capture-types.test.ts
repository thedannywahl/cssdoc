import { expect, expectTypeOf, test } from "vite-plus/test";

import {
  CSSDOC_COMPONENT_REF,
  CSSDOC_PART_NAME,
  PATTERN_DEFINITIONS,
  TOKENIZER_REF_TAG,
} from "../src/index.ts";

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

test("the @ref tokenizer captures numeric and named reference subjects separately", () => {
  expectTypeOf(TOKENIZER_REF_TAG.exec("@ref badge.icon-1")?.groups.refid).toEqualTypeOf<
    string | undefined
  >();

  expect(TOKENIZER_REF_TAG.exec("@ref 3.")?.groups.refnum).toBe("3.");
  expect(TOKENIZER_REF_TAG.exec("@ref badge.icon-1")?.groups.refid).toBe("badge.icon-1");
  expect(TOKENIZER_REF_TAG.exec("@ref")?.groups.refid).toBeUndefined();
});
