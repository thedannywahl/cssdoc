import type { CssProjection } from "@cssdoc/embedded";
import { expect, test } from "vite-plus/test";

import {
  javascriptRegionKeys,
  javascriptTemplateRegion,
  templateInterpolations,
} from "../src/interpolations.ts";

test("matches only positioned templates belonging to scanner regions", () => {
  const regions = new Set(["1:9"]);

  expect(javascriptTemplateRegion(null, regions)).toBeUndefined();
  expect(javascriptTemplateRegion({ type: "TemplateLiteral" }, regions)).toBeUndefined();
  expect(javascriptTemplateRegion({ type: "TemplateLiteral", range: [0, 10] }, regions)).toEqual({
    start: 1,
    end: 9,
  });
  expect(
    javascriptTemplateRegion({ type: "TemplateLiteral", range: [0, 11] }, regions),
  ).toBeUndefined();
});

test("associates only complete, scanner-owned interpolation expressions", () => {
  const projection: CssProjection = {
    css: " ".repeat(30),
    interpolations: [
      { start: 10, end: 14, kind: "dynamic" },
      { start: 20, end: 24, kind: "dynamic" },
    ],
    regions: [{ start: 1, end: 29, host: "js", dialect: "css" }],
  };
  const regions = javascriptRegionKeys(projection);
  const template = {
    type: "TemplateLiteral",
    start: 0,
    end: 30,
    expressions: [
      null,
      { type: "Identifier" },
      { type: "Identifier", start: 5, end: 6 },
      { type: "Identifier", start: 11, end: 15 },
      { type: "Identifier", start: 21, end: 23, name: "size" },
    ],
  };

  expect(templateInterpolations(template, projection, regions)).toMatchObject([
    { start: 20, end: 24, expression: { name: "size" } },
  ]);
  expect(templateInterpolations({ ...template, start: 1 }, projection, regions)).toEqual([]);
});
