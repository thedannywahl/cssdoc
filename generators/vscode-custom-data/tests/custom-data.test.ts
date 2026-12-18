import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createIndex, indexFromEntries } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { cssCustomData, htmlCustomData, writeVscodeCustomData } from "../src/index.ts";

const CSS = `
/**
 * @component button - The primary action control.
 * @modifier -color-secondary — A lower-emphasis action.
 */
.button { color: red; }
.button.-color-secondary { color: blue; }
@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }
`;

const index = createIndex(CSS);

test("cssCustomData lists declared custom properties", () => {
  const data = cssCustomData(index);

  expect(data.version).toBe(1.1);
  expect(data.properties).toContainEqual({
    name: "--button-radius",
    description: "syntax: `<length>`",
  });
});

test("htmlCustomData exposes component classes and modifiers as class values", () => {
  const data = htmlCustomData(index);
  const values = data.globalAttributes[0].values.map((v) => v.name);

  expect(data.globalAttributes[0].name).toBe("class");
  expect(values).toEqual(expect.arrayContaining(["button", "-color-secondary"]));
});

test("htmlCustomData preserves AST-derived BEM modifier class names", () => {
  const bem = createIndex(`/** @component card */
.card {}
.card--large {}`);
  const values = htmlCustomData(bem).globalAttributes[0].values.map(({ name }) => name);

  expect(values).toContain("card--large");
  expect(values).not.toContain("-card--large");
});

test("htmlCustomData identifies dynamic part families as patterns", () => {
  const css = `/** @component card
 * @part .card__item-* - Dynamic items.
 */
.card {}
.card__item-aaaa {}`;
  const start = css.indexOf("aaaa");
  const indexed = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });
  const { values } = htmlCustomData(indexed).globalAttributes[0];

  expect(values).toContainEqual({
    name: "card__item-*",
    description: "Dynamic items. Wildcard family; replace `*` with a concrete class suffix.",
  });
});

test("custom data omits internal records and private link identities", () => {
  const entry = index.entries[0];
  const privateIndex = indexFromEntries([
    {
      ...entry,
      summary: "See {@link secret | details}.",
      cssPropertiesDeclared: [{ name: "--public", description: "See {@link secret | details}." }],
    },
    {
      ...entry,
      name: "secret",
      className: ".secret",
      visibility: "internal",
      cssPropertiesDeclared: [{ name: "--secret" }],
    },
  ]);
  const output = JSON.stringify([cssCustomData(privateIndex), htmlCustomData(privateIndex)]);

  expect(output).not.toContain("secret");
  expect(output).toContain("See details.");
});

test("custom data renders structured links in class and property descriptions", () => {
  const indexed = createIndex(`/** @component card - See {@link component:button | Button}.
 * @modifier .card--large - See {@link component:button | Button}.
 * @property --card-size - See {@link component:button | Button}.
 */
.card {}
.card--large {}
@property --card-size { syntax: "<length>"; inherits: false; initial-value: 0px; }
/** @component button */ .button {}`);
  const { values } = htmlCustomData(indexed).globalAttributes[0];

  expect(values).toContainEqual({ name: "card", description: "See [Button](./button.md)." });
  expect(values).toContainEqual({ name: "card--large", description: "See [Button](./button.md)." });
  expect(cssCustomData(indexed).properties).toContainEqual({
    name: "--card-size",
    description: "syntax: `<length>` — See [Button](./button.md).",
  });
});

test("uses configured destinations in both custom-data outputs and writer", () => {
  const indexed = createIndex(`/** @component card - See {@link component:button | Button}.
 * @property --card-size - See {@link component:button | Button}.
 */
.card { --card-size: 1px; }
/** @component button */ .button {}`);
  const options = { baseHref: "/api", destinations: { "component:button": "forms/button" } };
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-custom-links-"));
  try {
    const expected = "See [Button](/api/forms/button.md).";

    expect(htmlCustomData(indexed, options).globalAttributes[0].values[0].description).toBe(
      expected,
    );
    expect(cssCustomData(indexed, options).properties[0].description).toBe(expected);

    const { cssPath, htmlPath } = writeVscodeCustomData({
      index: indexed,
      outDir: directory,
      ...options,
    });

    expect(JSON.parse(readFileSync(cssPath, "utf8"))).toEqual(cssCustomData(indexed, options));
    expect(JSON.parse(readFileSync(htmlPath, "utf8"))).toEqual(htmlCustomData(indexed, options));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("writeVscodeCustomData writes both files", () => {
  const outDir = mkdtempSync(join(tmpdir(), "cssdoc-vsc-"));
  const { cssPath, htmlPath } = writeVscodeCustomData({ index, outDir });

  expect(JSON.parse(readFileSync(cssPath, "utf8"))).toEqual(cssCustomData(index));
  expect(JSON.parse(readFileSync(htmlPath, "utf8"))).toEqual(htmlCustomData(index));
});

test("formats optional property details, deprecated modifiers, and duplicate class suggestions", () => {
  const entry = index.entries[0];
  const varied = indexFromEntries([
    {
      ...entry,
      className: "[data-button]",
      modifiers: [
        { name: "primary", prop: "primary" },
        { name: "-old", prop: "old", description: "Use primary", deprecated: {} },
        { name: "primary", prop: "primary", description: "Duplicate" },
      ],
      cssPropertiesDeclared: [
        { name: "--plain" },
        { name: "--described", description: "Size" },
        { name: "--typed", syntax: "<length>", description: "Length" },
      ],
    },
    { ...entry, name: "other", className: "[data-button]", modifiers: [] },
  ]);

  expect(cssCustomData(varied).properties).toEqual([
    { name: "--plain", description: undefined },
    { name: "--described", description: "Size" },
    { name: "--typed", description: "syntax: `<length>` — Length" },
    { name: "--button-radius", description: "syntax: `<length>`" },
  ]);
  expect(htmlCustomData(varied).globalAttributes[0].values).toEqual([
    { name: "[data-button]", description: "The primary action control." },
    { name: "primary", description: undefined },
    { name: "-old", description: "Use primary (deprecated)" },
  ]);
});
