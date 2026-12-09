import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PROPERTY_SYNTAX_COMPONENT_NAMES } from "@cssdoc/spec";
import { expect, test, vi } from "vite-plus/test";

import {
  generateWebref,
  syncWebref,
  type WebrefInput,
} from "../../../scripts/generation/sync-webref.mts";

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

test("keeps css-tree's url, adds relative color forms, and lists placeholder functions", () => {
  const files = generateWebref({
    cssVersion: "1",
    elementsVersion: "1",
    elements: [],
    css: {
      types: PROPERTY_SYNTAX_COMPONENT_NAMES.map((name) => ({
        name,
        href: `https://example.test/${name}`,
        ...(name === "color" ? { syntax: "<oklch()> | <pick()>" } : {}),
        ...(name === "url" ? { syntax: "<url()>" } : {}),
      })),
      functions: [
        {
          name: "oklch()",
          href: "https://example.test/oklch",
          syntax: "oklch( [from <color>]? [<number> | none]{3} )",
        },
        { name: "url()", href: "https://example.test/url-fn", syntax: "url( <string> )" },
        { name: "pick()", href: "https://example.test/pick", syntax: "pick( <color> && tbd-fg )" },
      ],
    },
  });
  const syntax = files["packages/providers/src/generated/css-syntax.ts"];

  expect(syntax).not.toMatch(/"url\(?\)?": /u);

  const links = files["packages/providers/src/generated/css-spec-links.ts"];

  expect(links).toContain('"url": ');
  expect(links).toContain('"url()": ');
  expect(syntax).toContain(
    '"oklch()": "[ oklch( [from <color>]? [<number> | none]{3} ) | oklch( from <color> [<number> | none | l | c | h | alpha]{3} ) ]"',
  );
  expect(syntax).toMatch(/UNVERIFIED_FUNCTIONS[^\n]*= \[\n {2}"pick"\n\]/u);
});

test("asks for channel keywords when a new function takes relative color", () => {
  expect(() =>
    generateWebref({
      cssVersion: "1",
      elementsVersion: "1",
      elements: [],
      css: {
        types: PROPERTY_SYNTAX_COMPONENT_NAMES.map((name) => ({
          name,
          href: `https://example.test/${name}`,
          ...(name === "color" ? { syntax: "<newspace()>" } : {}),
        })),
        functions: [
          {
            name: "newspace()",
            href: "https://example.test/newspace",
            syntax: "newspace( [from <color>]? [<number> | none]{3} )",
          },
        ],
      },
    }),
  ).toThrow("Add relative color channel keywords for newspace");
});

test("writes pinned data and detects drift in the generated snapshot", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-webref-"));
  const error = vi.spyOn(console, "error").mockReturnValue(undefined);
  try {
    expect(syncWebref(false, root)).toBe(true);
    expect(syncWebref(true, root)).toBe(true);

    writeFileSync(join(root, "packages/spec/src/generated/html-elements.ts"), "stale");

    expect(syncWebref(true, root)).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("html-elements.ts is out of sync"));
  } finally {
    error.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});
