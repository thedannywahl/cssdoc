import { PROPERTY_SYNTAX_COMPONENT_NAMES } from "@cssdoc/spec";
import { expect, test } from "vite-plus/test";

import { generateWebref, type WebrefInput } from "../../../scripts/sync-webref.mts";

test("generates a deterministic reachable closure and resolves scoped definitions", () => {
  const input: WebrefInput = {
    cssVersion: "fixture-css",
    elementsVersion: "fixture-elements",
    css: {
      types: [
        ...PROPERTY_SYNTAX_COMPONENT_NAMES.map((name) => ({
          name,
          href: `https://example.test/${name}`,
          ...(name === "angle" ? { syntax: "<scoped> | <parent>" } : {}),
        })),
        { name: "scoped", href: "https://example.test/scoped", for: ["<parent>"], syntax: "ok" },
        { name: "parent", href: "https://example.test/parent", syntax: "<scoped>" },
        { name: "unused", href: "https://example.test/unused", syntax: "unused" },
      ],
      functions: [],
    },
    elements: [{ name: "button" }, { name: "old", obsolete: true }, { name: "button" }],
  };
  const files = generateWebref(input);
  expect(files).toEqual(generateWebref(input));
  const syntax = files["packages/providers/src/generated/css-syntax.ts"];
  expect(syntax).toContain('"scoped": "ok"');
  expect(syntax).not.toContain('"unused"');
  expect(files["packages/spec/src/generated/html-elements.ts"]).toContain('"old"');
  expect(syntax).toContain("@webref/css fixture-css");
});

test("rejects a missing registered-property syntax component", () => {
  expect(() =>
    generateWebref({
      css: { types: [], functions: [] },
      elements: [],
      cssVersion: "1",
      elementsVersion: "1",
    }),
  ).toThrow("Missing webref property syntax component");
});
