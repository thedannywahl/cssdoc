import { type } from "arktype";
import { expect, test } from "vite-plus/test";

import { modelJsonSchemaFallback } from "../src/model-json-schema.ts";

test("represents undefined as an impossible JSON value", () => {
  expect(type("undefined").toJsonSchema({ fallback: modelJsonSchemaFallback })).toMatchObject({
    not: {},
  });
});

test("rejects model values and predicates without a known JSON representation", () => {
  expect(() => type("1n").toJsonSchema({ fallback: modelJsonSchemaFallback })).toThrow(
    "Cannot export a non-JSON model value",
  );
  expect(() =>
    type.string
      .narrow((value) => value.startsWith("x"))
      .toJsonSchema({
        fallback: modelJsonSchemaFallback,
      }),
  ).toThrow("Cannot export an unrecognized model predicate to JSON Schema");
});
