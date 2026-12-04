import { expect, test } from "vite-plus/test";

import { parseStructureRecordRef, toMermaid, toMermaidVariants } from "../src/mermaid.ts";

test("parses typed and shorthand record references and rejects invalid selectors", () => {
  expect(parseStructureRecordRef("@name card:compact")).toMatchObject({
    kind: "component",
    name: "card",
    profile: "compact",
  });
  expect(parseStructureRecordRef("@component card restricted")).toMatchObject({
    name: "card",
    private: true,
  });
  expect(parseStructureRecordRef("@component card private")).toBeUndefined();
  expect(parseStructureRecordRef("@card")).toMatchObject({ name: "card" });
  expect(parseStructureRecordRef(".card")).toBeUndefined();
  expect(parseStructureRecordRef("@")).toBeUndefined();
  expect(parseStructureRecordRef("@component")).toBeUndefined();
  expect(parseStructureRecordRef("@!")).toBeUndefined();
});

test("renders roots, linked references, colocated nodes, slots, and unresolved parts", () => {
  const diagram = toMermaid(
    [
      {
        selector: ".card",
        colocated: "#shell",
        cardinality: "optional",
        children: [
          { selector: "@component badge:compact", children: [] },
          { selector: "@part title", children: [] },
          { selector: ".icon, .label", children: [] },
          { selector: ".empty", colocated: ".missing", children: [] },
          { selector: 'slot[name="actions"]', children: [] },
        ],
      },
    ],
    {
      direction: "LR",
      self: "card",
      resolveComponent: (name) =>
        ({
          shell: { name: "Shell" },
          badge: { name: "Badge", href: "/badge" },
          icon: { name: "Icon", href: "/icon" },
          label: { name: "Label", href: "/label" },
        })[name],
    },
  );

  expect(diagram).toContain("flowchart LR");
  expect(diagram).toContain('.card + Shell (0..1)"]:::cssdoc-root');
  expect(diagram).toContain('(["Badge:compact"]):::cssdoc-component');
  expect(diagram).toContain('click n1 "/badge"');
  expect(diagram).toContain('("@part title"):::cssdoc-part');
  expect(diagram).toContain('(["Icon | Label"]):::cssdoc-component');
  expect(diagram).not.toContain('"/icon"');
  expect(diagram).toContain('([".empty + .missing"]):::cssdoc-component');
  expect(diagram).toContain('[/"‹content: actions›"/]:::cssdoc-slot');
});

test("renders empty and nested variant groups with escaped labels", () => {
  expect(toMermaid([])).toBe("");
  expect(toMermaidVariants([{ name: "empty", nodes: [] }])).toBe("");

  const diagram = toMermaid([
    {
      selector: ".parent",
      children: [
        {
          selector: "",
          children: [],
          variants: [
            { nodes: [{ selector: '.first"choice', children: [] }] },
            { name: 'Other "choice"', nodes: [{ selector: ".second", children: [] }] },
          ],
        },
      ],
    },
  ]);

  expect(diagram).toContain('["Variant 1"]');
  expect(diagram).toContain('["Other &quot;choice&quot;"]');
  expect(diagram).toContain(".first&quot;choice");
});
