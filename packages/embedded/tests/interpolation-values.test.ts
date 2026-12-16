import { expect, test } from "vite-plus/test";

import { createIndex, cssValueSites } from "../../index/src/index.ts";
import {
  lintCssDocsFromSource,
  parseCssDocsFromSource,
  projectCssWithInterpolations,
  projectionRecordEnds,
  recoverCssDocsFromSource,
  resolveModelInput,
} from "../src/index.ts";

test("records and indexed member spans stop at their embedded region", () => {
  const source = [
    "const first = css`/** @component card",
    " * @modifier .card--foreign - Not in this template.",
    " */ .card {} .card--local {}`;",
    "const second = css`.card--foreign { color: var(--foreign); }`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const index = createIndex(projection.css, {
    interpolations: projection.interpolations,
    recordEndOffsets: projectionRecordEnds(projection),
  });

  expect(entries[0].modifiers.map(({ name }) => name)).toEqual(["card--local"]);
  expect(entries[0].cssPropertiesConsumed).toEqual([]);
  expect([...index.records[0].memberSpans.keys()]).not.toContain("modifier:card--foreign");
  expect(lintCssDocsFromSource(source, { host: "js" })).toContainEqual(
    expect.objectContaining({ rule: "surface-not-found" }),
  );
});

test("property registrations stay within their embedded stylesheet region", () => {
  const source = [
    "const first = css`@property --tone { syntax: '<color>'; }",
    "/** @component card",
    " * @property --tone - Tone.",
    " * @property --other - Other.",
    " */ .card {}`;",
    "const second = css`/** @component badge",
    " * @property --tone - Badge tone.",
    " */ .badge {}",
    "@property --tone { syntax: '<number>'; }",
    "@property --other { inherits: false; }`;",
  ].join("\n");

  const [entry, badge] = parseCssDocsFromSource(source, { host: "js" });

  expect(entry.cssPropertiesDeclared).toContainEqual(
    expect.objectContaining({ name: "--tone", syntax: "<color>", syntaxSource: "css" }),
  );

  const other = entry.cssPropertiesDeclared.find(({ name }) => name === "--other");

  expect(other).toMatchObject({ name: "--other", description: "Other." });
  expect(other).not.toHaveProperty("inherits");
  expect(badge.cssPropertiesDeclared).toContainEqual(
    expect.objectContaining({ name: "--tone", syntax: "<number>", syntaxSource: "css" }),
  );
});

test.each([
  {
    host: "js",
    source: [
      "/** @component first */ const first = css`.first {}`;",
      "const second = css`/** @component second */ .second {}",
      "/** @component third */ .third {}`;",
      "const last = css`.third--foreign {}`;",
    ].join("\n"),
  },
  {
    host: "html",
    source: [
      "<style>/** @component first */ .first {}</style>",
      "<style>/** @component second */ .second {}",
      "/** @component third */ .third {}</style>",
      "<style>.third--foreign {}</style>",
    ].join("\n"),
  },
] as const)("keeps $host records in their containing regions", ({ host, source }) => {
  const entries = parseCssDocsFromSource(source, { host });

  expect(entries.map(({ name }) => name)).toEqual(["first", "second", "third"]);
  expect(entries[2].modifiers).toEqual([]);
});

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

test("shared model input validates and forwards an injected JavaScript scanner", () => {
  const css = "/** @component card */ const style = css`.card {}`;";
  const start = css.indexOf("`") + 1;
  const end = css.lastIndexOf("`");
  const scanJavaScript = () => ({
    regions: [{ start, end, host: "js" as const, dialect: "css" as const }],
    masks: [],
    comments: [{ start: 0, end: css.indexOf("*/") + 2 }],
  });

  expect(resolveModelInput({ css, lang: "js", scanJavaScript }).map(({ name }) => name)).toEqual([
    "card",
  ]);
  expect(() => resolveModelInput({ css, scanJavaScript })).toThrow(/JavaScript source/u);
  expect(() => resolveModelInput({ entries: [], lang: "js", scanJavaScript })).toThrow(
    /parsed entries/u,
  );
});

test("direct and shared parsing apply host metadata without changing record identity", () => {
  const css = "/** @component card */ const Card = css`.card {}`;";
  const applyTemplateMetadata = (
    _source: string,
    _projection: ReturnType<typeof projectCssWithInterpolations>,
    entries: ReadonlyArray<ReturnType<typeof parseCssDocsFromSource>[number]>,
  ) =>
    entries.map((entry) => ({
      ...entry,
      source: {
        ...entry.source,
        binding: { name: "Card", kind: "component" as const, exportedNames: [] },
      },
    }));

  expect(
    parseCssDocsFromSource(css, { host: "js", applyTemplateMetadata })[0].source?.binding,
  ).toMatchObject({ name: "Card" });
  expect(
    resolveModelInput({ css, lang: "js", applyTemplateMetadata })[0].source?.binding,
  ).toMatchObject({ name: "Card" });
  expect(
    recoverCssDocsFromSource(css, { host: "js", applyTemplateMetadata }).entries[0].source?.binding,
  ).toMatchObject({ name: "Card" });
  expect(() => resolveModelInput({ css, applyTemplateMetadata })).toThrow(/JavaScript source/u);
  expect(() => resolveModelInput({ entries: [], lang: "js", applyTemplateMetadata })).toThrow(
    /parsed entries/u,
  );
  expect(() =>
    parseCssDocsFromSource(css, {
      host: "js",
      applyTemplateMetadata: (_source, _projection, entries) => {
        entries[0].name = "changed";
        return [...entries];
      },
    }),
  ).toThrow(/preserve record identities/u);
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

test("uses finite literal alternatives without publishing wildcard modifiers", () => {
  const source = "/** @component card */ const style = css`.card {} .card--${size}-wide {}`;";
  const start = source.indexOf("${size}");
  const [card] = parseCssDocsFromSource(source, {
    host: "js",
    interpolations: [
      { start, end: start + "${size}".length, kind: "literals", values: ["small", "large"] },
    ],
  });

  expect(card.modifiers.map(({ name }) => name)).toEqual(["card--large-wide", "card--small-wide"]);
});

test("expands finite alternatives in part and modifier selectors", () => {
  const source =
    "/** @component card */ const style = css`.card {} .card__${part} {} .card--${size} {}`;";
  const part = source.indexOf("${part}");
  const size = source.indexOf("${size}");
  const [card] = parseCssDocsFromSource(source, {
    host: "js",
    interpolations: [
      { start: part, end: part + 7, kind: "literals", values: ["head", "body"] },
      { start: size, end: size + 7, kind: "literals", values: ["small", "large"] },
    ],
  });

  expect(card.parts.map(({ name }) => name)).toEqual(["card__body", "card__head"]);
  expect(card.modifiers.map(({ name }) => name)).toEqual(["card--large", "card--small"]);
});

test("keeps a family when multiple finite ranges could be correlated", () => {
  const source = "/** @component card */ const style = css`.card {} .card--${size}-${tone} {}`;";
  const size = source.indexOf("${size}");
  const tone = source.indexOf("${tone}");
  const [card] = parseCssDocsFromSource(source, {
    host: "js",
    interpolations: [
      { start: size, end: size + 7, kind: "literals", values: ["sm", "lg"] },
      { start: tone, end: tone + 7, kind: "literals", values: ["red", "blue"] },
    ],
  });

  expect(card.modifiers).toMatchObject([{ name: "card--*", pattern: true }]);
  expect(card.modifiers).toHaveLength(1);
});

test("keeps a family when any literal alternative is invalid or expansion is too large", () => {
  const source = "/** @component card */ const style = css`.card {} .card--${size} {}`;";
  const start = source.indexOf("${size}");
  const parse = (values: string[]) =>
    parseCssDocsFromSource(source, {
      host: "js",
      interpolations: [{ start, end: start + "${size}".length, kind: "literals", values }],
    })[0];

  expect(parse(["small", "bad selector"]).modifiers).toMatchObject([
    { name: "card--*", pattern: true },
  ]);
  expect(parse(Array.from({ length: 257 }, (_, index) => `size-${index}`)).modifiers).toMatchObject(
    [{ name: "card--*", pattern: true }],
  );
  expect(() => parse([])).toThrow(/Interpolation ranges/u);
});

test("bounds the combined expansion of multiple dynamic classes in a selector", () => {
  const source = "/** @component card */ const style = css`.card {} .card--${a}.card--${b} {}`;";
  const a = source.indexOf("${a}");
  const b = source.indexOf("${b}");
  const [card] = parseCssDocsFromSource(source, {
    host: "js",
    interpolations: [
      {
        start: a,
        end: a + 4,
        kind: "literals",
        values: Array.from({ length: 17 }, (_, index) => `a-${index}`),
      },
      {
        start: b,
        end: b + 4,
        kind: "literals",
        values: Array.from({ length: 16 }, (_, index) => `b-${index}`),
      },
    ],
  });

  expect(card.modifiers).toMatchObject([{ name: "card--*", pattern: true }]);
  expect(card.modifiers).toHaveLength(1);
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
  expect(() =>
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: () => [
        { start, end: range.end, kind: "literals", values: ["small", "medium"] },
      ],
      interpolations: [range],
    }),
  ).toThrow(/Conflicting literal/u);
  expect(
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: () => [
        { start, end: range.end, kind: "literals", values: ["small", "large"] },
      ],
      interpolations: [range],
    })[0].modifiers.map(({ name }) => name),
  ).toEqual(["card--large"]);

  const alternatives = { start, end: range.end, kind: "literals" as const };

  expect(
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: () => [{ ...alternatives, values: ["small", "large"] }],
      interpolations: [{ ...alternatives, values: ["large", "small"] }],
    })[0].modifiers.map(({ name }) => name),
  ).toEqual(["card--large", "card--small"]);
  expect(() =>
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: () => [{ ...alternatives, values: ["small", "large"] }],
      interpolations: [{ ...alternatives, values: ["small", "medium"] }],
    }),
  ).toThrow(/Conflicting literal/u);
});
