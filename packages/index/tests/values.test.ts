import { decl, parse, root } from "postcss";
import { expect, test } from "vite-plus/test";

import { cssValueSites } from "../src/index.ts";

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
