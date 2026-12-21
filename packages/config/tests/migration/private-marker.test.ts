import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { privateMarkerEdit } from "../../src/migration/private-marker.ts";

const source = "/** @component card - Card.\n * @visibility private\n */ .card {}";
const tag = createIndex(source).records[0]?.authoredDocTags?.find(
  (item) => item.name === "component",
);
if (!tag) throw new Error("Expected an indexed component tag");

test("inserts a privacy marker after the record name", () => {
  const end = source.indexOf("card") + "card".length;

  expect(privateMarkerEdit(source, tag)).toEqual({
    edit: { start: end, end, text: " {@private}" },
  });
});

test("does not duplicate an existing privacy marker", () => {
  const marked = "/** @component card {@private}\n */ .card {}";
  const markedTag = createIndex(marked).records[0]?.authoredDocTags?.find(
    (item) => item.name === "component",
  );
  if (!markedTag) throw new Error("Expected an indexed component tag");

  expect(privateMarkerEdit(marked, markedTag)).toEqual({});
});

test("refuses stale or unmappable source positions", () => {
  expect(privateMarkerEdit(source, { ...tag, span: undefined }).reason).toContain(
    "no source range",
  );
  expect(
    privateMarkerEdit(source, {
      ...tag,
      span: { start: { line: 99, column: 1 }, end: { line: 99, column: 2 } },
    }).reason,
  ).toContain("no source range");
  expect(privateMarkerEdit(source, { ...tag, headerText: "@component changed" }).reason).toContain(
    "could not be mapped to its source",
  );
  expect(privateMarkerEdit(source, { ...tag, argument: "other" }).reason).toContain(
    "could not be mapped safely",
  );
  expect(privateMarkerEdit(source, { ...tag, argument: "car" }).reason).toContain(
    "could not be mapped safely",
  );
});
