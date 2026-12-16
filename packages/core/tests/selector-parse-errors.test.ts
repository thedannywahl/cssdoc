import { parse as parseCssTree } from "css-tree";
import type { CssNode, CssNodePlain, ParseOptions } from "css-tree";
import { parse as parseCss, root, rule } from "postcss";
import { expect, test, vi } from "vite-plus/test";

import { parsePlainDocComment } from "../src/grammar.ts";
import { standaloneSelectorInterpolations } from "../src/interpolation-selector-context.ts";
import { isStandalonePartUnion, selectorPartClassNames } from "../src/part-identity.ts";
import { selectorClassNames } from "../src/selector-classes.ts";
import { resolveSelectorHeader } from "../src/selector-header.ts";

vi.mock(import("css-tree/selector-parser"), () => {
  function parseSelector(selector: string, options: ParseOptions & { list: false }): CssNodePlain;
  function parseSelector(selector: string, options?: ParseOptions): CssNode;
  function parseSelector(selector: string, options?: ParseOptions): CssNode | CssNodePlain {
    if (selector === ".unexpected-root") return { type: "Raw", value: selector };
    if (selector === ".without-locations" || selector === "without-locations") {
      const context = options?.context === "selectorList" ? "selectorList" : "selector";
      return options?.list === false
        ? parseCssTree(selector, { context, list: false })
        : parseCssTree(selector, { context });
    }
    if (selector === ".internal-error") throw new TypeError("Parser malfunction");
    const syntaxError = Object.assign(new SyntaxError("Invalid selector"), {
      source: ".broken",
      offset: 0,
      line: 1,
      column: 1,
      formattedMessage: "Invalid selector",
      sourceFragment: () => ".broken",
    });

    options?.onParseError?.(syntaxError, { type: "Raw", value: ".broken" });
    throw new Error("The selector parser error callback did not throw");
  }
  return { default: parseSelector };
});

test("selector consumers reject parser fallback errors instead of accepting raw nodes", () => {
  const doc = parsePlainDocComment("/** @component card */");
  doc.fullSelector = ".broken";

  resolveSelectorHeader(doc);

  expect(doc.className).toBeUndefined();
  expect(selectorPartClassNames(".broken")).toEqual([]);
  expect(selectorClassNames(".broken")).toEqual([]);
  expect(selectorClassNames(".unexpected-root")).toEqual([]);
  expect(isStandalonePartUnion(".broken")).toBe(false);
});

test("selector consumers propagate non-syntax parser failures", () => {
  const doc = parsePlainDocComment("/** @component card */");
  doc.fullSelector = ".internal-error";

  expect(() => resolveSelectorHeader(doc)).toThrow("Parser malfunction");
  expect(() => selectorPartClassNames(".internal-error")).toThrow("Parser malfunction");
  expect(() => selectorClassNames(".internal-error")).toThrow("Parser malfunction");
  expect(() => isStandalonePartUnion(".internal-error")).toThrow("Parser malfunction");
});

test("selector headers retain their prior value if the parser omits locations", () => {
  const doc = parsePlainDocComment("/** @component card */");
  doc.fullSelector = ".without-locations";

  resolveSelectorHeader(doc);

  expect(doc.className).toBeUndefined();
  expect(doc.selectorHasCombinator).toBeUndefined();
});

test("selector interpolation lookup rejects parsers without source offsets", () => {
  const interpolations = [{ start: 0, end: 1 }];
  const synthetic = root().append(rule({ selector: ".without-locations" }));
  const parsed = parseCss("without-locations {}");

  expect(() => standaloneSelectorInterpolations(synthetic, interpolations)).toThrow(
    "The CSS parser must provide node offsets",
  );
  expect(() => standaloneSelectorInterpolations(parsed, interpolations)).toThrow(
    "The selector parser must provide node offsets",
  );
});
