import { List, type CssNode } from "css-tree";
import { describe, expect, test } from "vite-plus/test";

import { onlyChild, pseudoSelectorList } from "../src/selector-children.ts";

describe("onlyChild", () => {
  const classNode: CssNode = { type: "ClassSelector", name: "button" };
  const typeNode: CssNode = { type: "TypeSelector", name: "*" };

  test("returns the sole child of the requested type", () => {
    const children = new List<CssNode>().fromArray([classNode]);

    expect(onlyChild(children, "ClassSelector")).toBe(classNode);
    expect(onlyChild(children, "TypeSelector")).toBeUndefined();
  });

  test("reads only selector-list pseudo-class arguments", () => {
    const list: CssNode = { type: "SelectorList", children: new List<CssNode>() };
    const pseudo: Extract<CssNode, { type: "PseudoClassSelector" }> = {
      type: "PseudoClassSelector",
      name: "is",
      children: new List<CssNode>().fromArray([list]),
    };

    expect(pseudoSelectorList(pseudo)).toBe(list);
    expect(pseudoSelectorList({ ...pseudo, children: null })).toBeUndefined();
    expect(
      pseudoSelectorList({
        ...pseudo,
        children: new List<CssNode>().fromArray([{ type: "Identifier", name: "other" }]),
      }),
    ).toBeUndefined();
  });

  test("rejects empty and multiple-child lists", () => {
    expect(onlyChild(new List<CssNode>(), "ClassSelector")).toBeUndefined();

    const children = new List<CssNode>().fromArray([classNode, typeNode]);

    expect(onlyChild(children, "ClassSelector")).toBeUndefined();
  });
});
