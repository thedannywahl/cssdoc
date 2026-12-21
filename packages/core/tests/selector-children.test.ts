import { List, type CssNode } from "css-tree";
import { describe, expect, test } from "vite-plus/test";

import { onlyChild } from "../src/selector-children.ts";

describe("onlyChild", () => {
  const classNode: CssNode = { type: "ClassSelector", name: "button" };
  const typeNode: CssNode = { type: "TypeSelector", name: "*" };

  test("returns the sole child of the requested type", () => {
    const children = new List<CssNode>().fromArray([classNode]);

    expect(onlyChild(children, "ClassSelector")).toBe(classNode);
    expect(onlyChild(children, "TypeSelector")).toBeUndefined();
  });

  test("rejects empty and multiple-child lists", () => {
    expect(onlyChild(new List<CssNode>(), "ClassSelector")).toBeUndefined();

    const children = new List<CssNode>().fromArray([classNode, typeNode]);

    expect(onlyChild(children, "ClassSelector")).toBeUndefined();
  });
});
