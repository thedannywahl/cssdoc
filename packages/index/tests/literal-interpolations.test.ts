import { expect, test } from "vite-plus/test";

import { createIndex, cssValueSites } from "../src/index.ts";

test("resolves literal class interpolations without moving source spans", () => {
  const css = "/** @component card */ .card {} .card--aaaa-end {} .card__item-bbbb {}";
  const first = css.indexOf("aaaa");
  const second = css.indexOf("bbbb");
  const index = createIndex(css, {
    interpolations: [
      { start: first, end: first + 4, kind: "literal", value: "large" },
      { start: second, end: second + 4, kind: "literal", value: "icon" },
    ],
  });

  expect(index.entries[0].modifiers.map(({ name }) => name)).toEqual(["card--large-end"]);
  expect(index.entries[0].parts.map(({ name }) => name)).toEqual(["card__item-icon"]);
  expect(index.records[0].memberSpans.get("modifier:card--large-end")?.start.column).toBe(
    css.indexOf(".card--aaaa-end") + 1,
  );
});

test("does not turn unresolved or invalid literal class fragments into fake facts", () => {
  const css = "/** @component card */ .card {} .card--aaaa-bbbb {} .card--cccc {}";
  const values = ["aaaa", "bbbb", "cccc"].map((value) => css.indexOf(value));
  const index = createIndex(css, {
    interpolations: [
      { start: values[0], end: values[0] + 4, kind: "literal", value: "size" },
      { start: values[1], end: values[1] + 4, kind: "dynamic" },
      { start: values[2], end: values[2] + 4, kind: "literal", value: "bad selector" },
    ],
  });

  expect(index.entries[0].modifiers.map(({ name }) => name)).toEqual(["card--*"]);
});

test("combines literal segments and honors CSS escapes", () => {
  const css = "/** @component card */ .card {} .card--aaaa-bbbb {} .card--cccc {}";
  const [first, second, third] = ["aaaa", "bbbb", "cccc"].map((text) => css.indexOf(text));
  const index = createIndex(css, {
    interpolations: [
      { start: first, end: first + 4, kind: "literal", value: "extra" },
      { start: second, end: second + 4, kind: "literal", value: "large" },
      { start: third, end: third + 4, kind: "literal", value: String.raw`sm\61 ll` },
    ],
  });

  expect(index.entries[0].modifiers.map(({ name }) => name)).toEqual([
    "card--extra-large",
    "card--small",
  ]);
});

test.each(["foo.bar", "foo, .other", "foo:hover", "foo bar"])(
  "does not interpret selector syntax from literal value %s as a class",
  (value) => {
    const css = "/** @component card */ .card {} .card--aaaa {}";
    const start = css.indexOf("aaaa");
    const index = createIndex(css, {
      interpolations: [{ start, end: start + 4, kind: "literal", value }],
    });

    expect(index.entries[0].modifiers.map(({ name }) => name)).toEqual(["card--*"]);
    expect(index.entries[0].states).toEqual([]);
  },
);

test("keeps literal declaration names and values unresolved instead of exposing masks", () => {
  const css = ".card { --aaaa: red; --gap: bbbb; color: var(--cccc); }";
  const ranges = ["aaaa", "bbbb", "cccc"].map((text) => {
    const start = css.indexOf(text);
    return { start, end: start + 4, kind: "literal" as const, value: "known" };
  });
  const sites = cssValueSites(css, { interpolations: ranges });

  expect(sites.assignments).toEqual([]);
  expect(sites.dynamicAssignments?.map(({ name }) => name)).toEqual(["--gap"]);
  expect(sites.usages).toEqual([]);
});
