import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createIndex, indexFromEntries } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { toCem, writeCem } from "../src/index.ts";

const CSS = `
/**
 * @component button - The primary action control.
 * @part .icon — A leading glyph (class-based sub-element).
 * @csspart label — The exposed label part.
 * @cssstate loading — Awaiting a response.
 */
.button { color: red; }
@scope (.button) { :scope > .icon { width: 1em; } }
.button:state(loading) { opacity: 0.5; }
.button:disabled { opacity: 0.4; }
.button::part(label) { font-weight: 600; }
@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }
`;

test("toCem maps each record to a declaration with cssProperties, cssParts, and cssStates", () => {
  const cem = toCem(createIndex(CSS), { path: "components.css" });

  expect(cem.schemaVersion).toBe("2.1.0");

  const decl = cem.modules[0].declarations.find((d) => d.name === "button")!;

  expect(decl.tagName).toBe("button");
  expect(decl.customElement).toBe(true);
  expect(decl.cssProperties).toContainEqual({
    name: "--button-radius",
    syntax: "<length>",
    default: "4px",
    description: undefined,
  });
  // CEM `cssParts` are shadow `::part()` only — the class-based `.icon` sub-element is excluded.
  expect(decl.cssParts.map((p) => p.name)).toEqual(["label"]);
  // CEM `cssStates` are custom `:state()` only — the `:disabled` pseudo-class is excluded.
  expect(decl.cssStates.map((s) => s.name)).toEqual(["loading"]);
});

test("doesn't present dynamic class-part families as shadow parts", () => {
  const css = "/** @component card */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].parts[0]).toMatchObject({ name: "card__item-*", pattern: true });
  expect(toCem(index).modules[0].declarations[0].cssParts).toEqual([]);
});

test("keeps part-owned pseudo-elements and custom states out of component CEM surfaces", () => {
  const index = createIndex(`/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before - Decoration.
 * @cssstate body:state(active) - Active body.
 * @cssstate loading - Root loading.
 * @csspart label - Shadow label.
 */ .card {}
.card:state(loading) {}
.card::part(label) {}
.card__body::before {}
.card__body:state(active) {}`);
  const entry = index.entries[0];
  const declaration = toCem(index).modules[0].declarations[0];

  expect(entry.parts[0].pseudoElements?.map(({ name }) => name)).toEqual(["before"]);
  expect(entry.parts[0].states?.map(({ name }) => name)).toEqual(["active"]);
  expect(declaration.cssParts.map(({ name }) => name)).toEqual(["label"]);
  expect(declaration.cssStates.map(({ name }) => name)).toEqual(["loading"]);
});

test("uses the source path or fallback, while preserving non-class selectors", () => {
  const index = createIndex(CSS);

  expect(toCem(index).modules[0].path).toBe("styles.css");
  expect(toCem(createIndex(CSS, { file: "source.css" })).modules[0].path).toBe("source.css");

  const entry = index.entries[0];
  const attributeIndex = indexFromEntries([{ ...entry, className: "[data-button]" }]);

  expect(toCem(attributeIndex).modules[0].declarations[0].tagName).toBe("[data-button]");
});

test("omits internal records and removes private target identities from descriptions", () => {
  const entry = createIndex(CSS).entries[0];
  const index = indexFromEntries([
    { ...entry, summary: "See {@link secret | internal details}." },
    { ...entry, name: "secret", className: ".secret", visibility: "internal" },
  ]);
  const output = JSON.stringify(toCem(index));

  expect(output).not.toContain("secret");
  expect(output).toContain("See internal details.");
});

test("renders structured links in manifest descriptions", () => {
  const index = createIndex(`/** @component card - See {@link component:button | Button}.
 * @deprecated - Use {@link component:button | Button}.
 * @csspart label - See {@link component:button | Button}.
 */
.card::part(label) {}
/** @component button */ .button {}`);
  const card = toCem(index).modules[0].declarations.find(({ name }) => name === "card");

  expect(card?.description).toBe("See [Button](./button.md).");
  expect(card?.deprecated).toBe("Use [Button](./button.md).");
  expect(card?.cssParts[0].description).toBe("See [Button](./button.md).");
});

test("uses configured record destinations in generated and written manifests", () => {
  const index = createIndex(`/** @component card - See {@link component:button | Button}.
 */
.card {}
/** @component button */ .button {}`);
  const options = { baseHref: "/api", destinations: { "component:button": "forms/button" } };
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-cem-links-"));
  try {
    const expected = "See [Button](/api/forms/button.md).";

    expect(toCem(index, options).modules[0].declarations[0].description).toBe(expected);

    const { outFile } = writeCem({ index, outFile: join(directory, "manifest.json"), ...options });

    expect(JSON.parse(readFileSync(outFile, "utf8"))).toEqual(toCem(index, options));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("writes a manifest with the requested module path and creates its parent directory", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-cem-"));
  try {
    const index = createIndex(CSS);
    const outFile = join(directory, "nested", "manifest.json");

    expect(writeCem({ index, outFile, path: "button.css" })).toEqual({ outFile });
    expect(JSON.parse(readFileSync(outFile, "utf8"))).toEqual(toCem(index, { path: "button.css" }));
    expect(readFileSync(outFile, "utf8").endsWith("\n")).toBe(true);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
