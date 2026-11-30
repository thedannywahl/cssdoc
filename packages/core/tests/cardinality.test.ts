import { expect, test } from "vite-plus/test";

import {
  cardinalityFromMatch,
  cardinalityIsDashed,
  cardinalityToken,
  splitTrailingCardinality,
} from "../src/cardinality.ts";

test.each([
  ["optional", "0..1", true],
  ["many", "0..n", false],
  ["one-or-more", "1..n", false],
  ["max-02", "0..02", false],
  ["one-or-more-max-3", "1..3", false],
] as const)("formats %s cardinality", (cardinality, token, dashed) => {
  expect(cardinalityToken(cardinality)).toBe(token);
  expect(cardinalityIsDashed(cardinality)).toBe(dashed);
});

test("splits only valid trailing cardinalities and preserves restriction markers", () => {
  expect(splitTrailingCardinality("  button:opt restricted  ")).toEqual({
    params: "button restricted",
    cardinality: "optional",
  });
  expect(splitTrailingCardinality("button:opt private")).toEqual({
    params: "button:opt private",
  });
  expect(splitTrailingCardinality("button:more:max-02")).toEqual({
    params: "button",
    cardinality: "one-or-more-max-02",
  });
  expect(splitTrailingCardinality(":optional")).toEqual({ params: ":optional" });
  expect(splitTrailingCardinality("button:max-x")).toEqual({ params: "button:max-x" });
  expect(
    cardinalityFromMatch({ kw: "unknown", max: undefined, oomMax: undefined }),
  ).toBeUndefined();
});
