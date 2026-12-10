import { parse as parsePostcss } from "postcss";
import { expect, test } from "vite-plus/test";

import {
  parseStructure,
  parseStructureVariants,
  splitStructureBody,
} from "../../src/grammar/structure.ts";

test("parses scoped and nested structure references and skips invalid references", () => {
  const nodes = parseStructure(
    `.card {
      @scope (.card) { .content {} }
      @component panel:compact { @member title:optional {} }
      @badge:compact {}
      @member missing {}
      @component {}
    }`,
    parsePostcss,
  );

  expect(nodes[0].children).toMatchObject([
    { scope: "(.card)", children: [{ selector: ".content" }] },
    {
      selector: "@component panel:compact",
      children: [{ selector: "@component panel.title", cardinality: "optional" }],
    },
    { selector: "@badge:compact" },
  ]);
  expect(nodes[0].children).toHaveLength(3);
});

test("structure references handle typed profiles, bare references, and invalid members", () => {
  const nodes = parseStructure(
    `.card {
      @badge {}
      @badge : compact {}
      @component panel:wide {}
      @utility helpers {}
      @component invalid extra {}
      @member title {}
      @scope (.card) { .body {} }
    }`,
    parsePostcss,
    "card",
  );

  expect(nodes[0].children).toMatchObject([
    { selector: "@badge" },
    { selector: "@badge:compact" },
    { selector: "@component panel:wide" },
    { selector: "@utility helpers" },
    { selector: "@component card.title" },
    { scope: "(.card)" },
  ]);
});

test("keeps a structure body intact when the leading lines contain only whitespace", () => {
  const body = "  \n.card {}";

  expect(splitStructureBody(body)).toEqual({ css: body });
});

test("resolves restricted members and ignores malformed references", () => {
  const nodes = parseStructure(
    `.card {
      @member title:compact restricted {}
      @member title invalid {}
      @badge:compact unexpected {}
    }`,
    parsePostcss,
    "card",
  );

  expect(nodes[0].children).toMatchObject([
    { selector: "@component card.title:compact restricted" },
  ]);
  expect(nodes[0].children).toHaveLength(1);
});

test("preserves bare runs around top-level variants and empty nested variants", () => {
  const variants = parseStructureVariants(
    `.before {}
    @variant compact { .card { @variant; @variant expanded { .body {} } } }
    .after {}`,
    parsePostcss,
  );

  expect(variants).toMatchObject([
    { nodes: [{ selector: ".before" }] },
    {
      name: "compact",
      nodes: [
        {
          selector: ".card",
          children: [
            {
              variants: [
                { name: undefined, nodes: [] },
                { name: "expanded", nodes: [{ selector: ".body" }] },
              ],
            },
          ],
        },
      ],
    },
    { nodes: [{ selector: ".after" }] },
  ]);
});
