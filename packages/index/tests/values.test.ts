import { decl, parse, root } from "postcss";
import { expect, test } from "vite-plus/test";

import { recordFromBuild } from "../src/build.ts";
import { createIndex, cssValueSites } from "../src/index.ts";

test("records without a source build retain their entry and empty source metadata", () => {
  const entry = createIndex("/** @component card */ .card {}").entries[0];
  const info = recordFromBuild(entry, undefined, false);

  expect(info.entry).toBe(entry);
  expect(info.span).toBeUndefined();
  expect(info.selectorText).toBe("");
  expect(info.memberSpans.size).toBe(0);
  expect(info.authoredParts.size).toBe(0);
  expect(info.propertyValues.size).toBe(0);
  expect(info.resetValueUsages).toEqual([]);
  expect(info.scopeOccurrences).toBeUndefined();
});

test("custom parsers can return declarations without source locations", () => {
  const parsed = root({
    nodes: [decl({ prop: "--color", value: "var(--theme, red)" })],
  });
  const sites = cssValueSites("", { parse: () => parsed });

  expect(sites.assignments).toEqual([{ name: "--color", value: "var(--theme, red)" }]);
  expect(sites.usages).toEqual([{ name: "--theme", fallback: "red" }]);
});

test("a custom parser's incomplete source span ends at its start", () => {
  const parsed = parse(".card { --gap: 1rem; }");
  parsed.walkDecls((node) => {
    if (node.source) delete node.source.end;
  });
  const [assignment] = cssValueSites("", { parse: () => parsed }).assignments;

  expect(assignment.loc?.end).toEqual(assignment.loc?.start);
  expect(assignment.loc?.start).toEqual({ line: 1, column: 9 });
});
