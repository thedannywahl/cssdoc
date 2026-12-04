import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  singleLineTagRemovalEdit,
  sourceLineBounds,
  sourceOffsetFromTagText,
  sourceRangeForSpan,
} from "../../src/migration/source.ts";

test("maps authored tag text to CRLF source and refuses stale or invalid mappings", () => {
  const source = "/** @component card\r\n * @remarks - Details\r\n */\r\n.card {}";
  const tag = createIndex(source).records[0].authoredDocTags?.find(
    ({ name }) => name === "remarks",
  );
  if (!tag) throw new Error("Missing authored remarks tag");

  expect(sourceOffsetFromTagText(source, tag, 0)).toBe(source.indexOf("@remarks"));
  expect(sourceOffsetFromTagText(source.replace("@remarks", "@changed"), tag, 0)).toBeUndefined();
  expect(sourceOffsetFromTagText(source, tag, -1)).toBeUndefined();
  expect(sourceOffsetFromTagText(source, tag, tag.text.length + 1)).toBeUndefined();
  expect(sourceOffsetFromTagText(source, { ...tag, span: undefined }, 0)).toBeUndefined();
});

test("rejects out-of-range spans and removes only isolated tag lines", () => {
  const source = "/**\r\n * @remarks - Details\r\n */";

  expect(
    sourceRangeForSpan(source, { start: { line: 2, column: 4 }, end: { line: 2, column: 9 } }),
  ).toEqual({ start: source.indexOf("@remarks"), end: source.indexOf("@remarks") + 5 });
  expect(
    sourceRangeForSpan(source, { start: { line: 0, column: 1 }, end: { line: 1, column: 1 } }),
  ).toBeUndefined();
  expect(
    sourceRangeForSpan(source, { start: { line: 1, column: 1 }, end: { line: 9, column: 1 } }),
  ).toBeUndefined();

  const start = source.indexOf("@remarks");
  const end = source.indexOf("\r\n", start);

  expect(sourceLineBounds(source, start)).toEqual({ start: 5, end, after: end + 2 });
  expect(singleLineTagRemovalEdit(source, { start, end }).edit).toEqual({
    start: 5,
    end: end + 2,
    text: "",
  });
  expect(singleLineTagRemovalEdit(source, { start, end: end + 2 }).reason).toContain(
    "isn't an isolated single-line block",
  );
});
