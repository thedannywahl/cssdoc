import { expect, test } from "vite-plus/test";

import { cssValueSites } from "../../index/src/index.ts";
import {
  lintCssDocsFromSource,
  parseCssDocsFromSource,
  projectCssWithInterpolations,
  recoverCssDocsFromSource,
  resolveModelInput,
} from "../src/index.ts";

test("shared model input forwards interpolation resolution for embedded source", () => {
  const css = "/** @component card */ const style = css`.card {} .card--${size} {}`;";
  const resolveInterpolations = (
    _source: string,
    projection: ReturnType<typeof projectCssWithInterpolations>,
  ) =>
    projection.interpolations.map((range) => ({
      ...range,
      kind: "literal" as const,
      value: "big",
    }));

  const [entry] = resolveModelInput({ css, lang: "js", resolveInterpolations });

  expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--big"]);
  expect(() => resolveModelInput({ css, resolveInterpolations })).toThrow(
    /embedded source language/u,
  );
  expect(() => resolveModelInput({ entries: [entry], resolveInterpolations })).toThrow(
    /parsed entries/u,
  );
});

test("embedded projection exposes dynamic value sites without masked values", () => {
  const source = [
    "const styles = css`",
    ".card { --gap: ${spacing}px; --${name}: 1px; --color: red; color: ${tone}; }",
    "`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const sites = cssValueSites(projection.css, { interpolations: projection.interpolations });

  expect(sites.assignments.map(({ name }) => name)).toEqual(["--color"]);
  expect(sites.dynamicAssignments).toMatchObject([{ name: "--gap", loc: { start: { line: 2 } } }]);
  expect(sites.dynamicAssignments?.[0]).not.toHaveProperty("value");
  expect(sites.dynamicDeclarations?.map(({ name }) => name)).toEqual(["--gap", "color"]);
  expect(sites.dynamicDeclarations?.every((site) => !("value" in site))).toBe(true);
});

test("projection reports the original UTF-16 ranges of multiple embedded CSS regions", () => {
  const source = "😀\nconst a = css`.a { color: ${tone}; }`;\nconst b = css`.b {}`;";
  const projection = projectCssWithInterpolations(source, { host: "js" });

  expect(
    projection.regions?.map(({ start, end, host, dialect }) => ({
      text: source.slice(start, end),
      host,
      dialect,
    })),
  ).toEqual([
    { text: ".a { color: ${tone}; }", host: "js", dialect: "css" },
    { text: ".b {}", host: "js", dialect: "css" },
  ]);
});

test.each([
  {
    host: "html",
    source: "<style lang='scss'>.card { color: red; }</style>",
    dialect: "scss",
  },
  { host: "markdown", source: "```css\n.card { color: red; }\n```", dialect: "css" },
] as const)("projection reports $host region ranges", ({ host, source, dialect }) => {
  const { regions } = projectCssWithInterpolations(source, { host });

  expect(regions).toHaveLength(1);

  const region = regions?.[0];
  if (!region) throw new Error("Expected an embedded region");

  expect(region).toMatchObject({ host, dialect });
  expect(source.slice(region.start, region.end).trim()).toBe(".card { color: red; }");
});

test("uses a caller-supplied literal at the scanner's exact interpolation range", () => {
  const source = "/** @component card */ const style = css`.card {} .card--${size}-wide {}`;";
  const start = source.indexOf("${size}");
  const [card] = parseCssDocsFromSource(source, {
    host: "js",
    interpolations: [{ start, end: start + "${size}".length, kind: "literal", value: "large" }],
  });

  expect(card.modifiers.map(({ name }) => name)).toEqual(["card--large-wide"]);
});

test("passes source and projection to a resolver for parse, recovery, and lint", () => {
  const source = "/** @component card */ const style = css`.card {} .card--${size} {}`;";
  let calls = 0;
  const options = {
    host: "js" as const,
    resolveInterpolations: (
      input: string,
      projection: ReturnType<typeof projectCssWithInterpolations>,
    ) => {
      calls++;

      expect(input).toBe(source);
      expect(projection.regions?.[0].host).toBe("js");

      return projection.interpolations.map((range) => ({
        start: range.start,
        end: range.end,
        kind: "literal" as const,
        value: "large",
      }));
    },
  };

  expect(parseCssDocsFromSource(source, options)[0].modifiers[0].name).toBe("card--large");
  expect(recoverCssDocsFromSource(source, options).entries[0].modifiers[0].name).toBe(
    "card--large",
  );

  lintCssDocsFromSource(source, options);

  expect(calls).toBe(3);
});

test("rejects resolver ranges outside scanner masks and conflicting literal results", () => {
  const source = "/** @component card */ const style = css`.card {} .card--${size} {}`;";
  const start = source.indexOf("${size}");
  const range = { start, end: start + "${size}".length, kind: "literal" as const, value: "large" };

  expect(() =>
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: () => [{ ...range, end: range.end - 1 }],
    }),
  ).toThrow(/match scanner ranges/u);
  expect(() =>
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: () => [range],
      interpolations: [{ ...range, value: "small" }],
    }),
  ).toThrow(/Conflicting literal/u);
});
