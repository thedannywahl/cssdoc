import { parse as parseBabel } from "@babel/parser";
import {
  parseCssDocsFromSource,
  projectCssWithInterpolations,
  type JavaScriptCssScan,
} from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { createBabelJavaScriptScanner } from "../src/babel.ts";
import { createEstreeInterpolationResolver, createEstreeJavaScriptScanner } from "../src/index.ts";
import { createOxcJavaScriptScanner } from "../src/oxc.ts";

const parsers = [
  {
    name: "Babel",
    parse: (source: string) => {
      const { program, comments } = parseBabel(source, {
        sourceType: "module",
        plugins: ["estree", "typescript"],
      });
      return { program, comments: comments ?? [] };
    },
  },
  {
    name: "Oxc",
    parse: (source: string) => {
      const { program, comments, errors } = parseSync("fixture.ts", source, {
        sourceType: "module",
      });
      if (errors.length > 0) throw new Error(errors.map(({ message }) => message).join("\n"));
      return { program, comments };
    },
  },
];

const sharedScannerFixtures = [
  {
    name: "multiple templates and attached comments",
    source: [
      "/** @component card - Card. */",
      "const card = css`.card {} .card--${size} {}`;",
      "/** @component badge - Badge. */",
      "const badge = styled.span`.badge {} .badge__icon {}`;",
    ].join("\n"),
  },
  {
    name: "nested expressions, comments, and UTF-16 offsets",
    source: [
      'const label = "😀";',
      "/** @component card */",
      "const card = css`.card {} .card--${pick({ value: `wide${suffix}` /* } */ })} {}`;",
    ].join("\r\n"),
  },
  {
    name: "configured tag chains",
    source:
      "/** @component card */ const card = design.button.attrs({ role: 'button' })`.card {}`;",
    tags: ["design"],
  },
];

test("rejects malformed injected ESTree templates instead of inventing source ranges", () => {
  const source = "css`x`";
  const scan = (quasi: unknown) => {
    const program = {
      type: "Program" as const,
      body: [{ type: "TaggedTemplateExpression", tag: { type: "Identifier", name: "css" }, quasi }],
    };
    return createEstreeJavaScriptScanner(program, [])(source, ["css"]);
  };

  expect(() => scan(null)).toThrow("Template scanner requires a template node");
  expect(() => scan({ type: "TemplateLiteral", start: 3, end: 6 })).toThrow(
    "Template scanner requires quasis and expressions",
  );
  expect(() =>
    scan({ type: "TemplateLiteral", start: 3, end: 6, quasis: [], expressions: [] }),
  ).toThrow("Template scanner requires one more quasi than expressions");
  expect(() =>
    scan({ type: "TemplateLiteral", quasis: [{ type: "TemplateElement" }], expressions: [] }),
  ).toThrow("Template scanner requires UTF-16 source offsets");
  expect(() =>
    scan({
      type: "TemplateLiteral",
      start: 3,
      end: 6,
      quasis: [null, { type: "TemplateElement", start: 4, end: 5 }],
      expressions: [{ type: "Identifier", start: 4, end: 5 }],
    }),
  ).toThrow("Template scanner requires ESTree nodes");
});

test.each(parsers)("$name scans TypeScript tag instantiation and line comments", ({ parse }) => {
  const source = [
    "const card = css<{ color: string }>`",
    ".card { color: ${value // } is not the interpolation end",
    "}; }",
    "`;",
  ].join("\n");
  const { program, comments } = parse(source);
  const scan = createEstreeJavaScriptScanner(program, comments);
  const result = scan(source, ["css"]);

  expect(result.regions).toHaveLength(1);
  expect(result.masks.map(({ start, end }) => source.slice(start, end))).toEqual([
    "${value // } is not the interpolation end\n}",
  ]);
});

test.each(
  parsers.flatMap((parser) => sharedScannerFixtures.map((fixture) => ({ parser, fixture }))),
)("$parser.name matches the baseline scanner for $fixture.name", ({ parser, fixture }) => {
  const { program, comments } = parser.parse(fixture.source);
  const baselineOptions = { host: "js" as const, tags: fixture.tags };
  const parserOptions = {
    ...baselineOptions,
    scanJavaScript: createEstreeJavaScriptScanner(program, comments),
  };
  const baseline = projectCssWithInterpolations(fixture.source, baselineOptions);
  const parsed = projectCssWithInterpolations(fixture.source, parserOptions);

  expect(parsed).toEqual(baseline);
  expect(parseCssDocsFromSource(fixture.source, parserOptions)).toEqual(
    parseCssDocsFromSource(fixture.source, baselineOptions),
  );
});

test.each(parsers)("$name projects parser-backed templates and exact UTF-16 masks", ({ parse }) => {
  const source = [
    'const label = "😀"; const markup = "<style>.ghost {}</style>";',
    'const size: string = "big";',
    "/** @component card */",
    "export const Card = styled.div`",
    "  .card {} .card--${ size /* } */ } {}",
    "  ${css`.not-a-separate-template {}`}",
    "`;",
    "const empty = css``;",
  ].join("\r\n");
  const { program, comments } = parse(source);
  const scanJavaScript = createEstreeJavaScriptScanner(program, comments);
  const projection = projectCssWithInterpolations(source, { scanJavaScript });
  const entries = parseCssDocsFromSource(source, {
    scanJavaScript,
    resolveInterpolations: createEstreeInterpolationResolver(program),
  });
  const sizeStart = source.indexOf("${ size");
  const nestedStart = source.indexOf("${css");

  expect(projection.regions).toHaveLength(2);
  expect(projection.css).not.toContain(".ghost");
  expect(projection.css).not.toContain(".not-a-separate-template");
  expect(projection.interpolations.map(({ start, end }) => source.slice(start, end))).toEqual([
    "${ size /* } */ }",
    "${css`.not-a-separate-template {}`}",
  ]);
  expect(projection.interpolations.map(({ start }) => start)).toEqual([sizeStart, nestedStart]);
  expect(entries.map(({ name }) => name)).toEqual(["card"]);
  expect(entries[0].modifiers.map(({ name }) => name)).toEqual(["card--big"]);
});

test.each(parsers)(
  "$name honors configured tag names and rejects stale source offsets",
  ({ parse }) => {
    const source = "/** @component card */ const styles = design.css`.card {}`;";
    const { program, comments } = parse(source);
    const scanJavaScript = createEstreeJavaScriptScanner(program, comments);

    expect(projectCssWithInterpolations(source, { scanJavaScript }).regions).toEqual([]);
    expect(
      projectCssWithInterpolations(source, { scanJavaScript, tags: ["design"] }).regions,
    ).toHaveLength(1);
    expect(() =>
      projectCssWithInterpolations(`x${source}`, { scanJavaScript, tags: ["design"] }),
    ).toThrow(/offsets/u);
  },
);

test("rejects malformed or host-incompatible injected scans", () => {
  const source = "const styles = css`.card {}`;";
  const invalid: JavaScriptCssScan = {
    regions: [{ start: 0, end: source.length, host: "js", dialect: "css" }],
    masks: [],
    comments: [],
  };

  expect(() => projectCssWithInterpolations(source, { scanJavaScript: () => invalid })).toThrow(
    /invalid or overlapping/u,
  );
  expect(() =>
    projectCssWithInterpolations(source, { host: "html", scanJavaScript: () => invalid }),
  ).toThrow(/require a JS host/u);
});

test.each([
  ["Babel", createBabelJavaScriptScanner],
  ["Oxc", createOxcJavaScriptScanner],
])("%s scanner adapter parses new sources and reports syntax errors", (_name, createScanner) => {
  const scanJavaScript = createScanner("fixture.ts");
  const first = "/** @component first */ const a = css`.first {}`;";
  const second = "/** @component second */ const b = css`.second {}`;";

  expect(parseCssDocsFromSource(first, { scanJavaScript }).map(({ name }) => name)).toEqual([
    "first",
  ]);
  expect(parseCssDocsFromSource(second, { scanJavaScript }).map(({ name }) => name)).toEqual([
    "second",
  ]);
  expect(() => projectCssWithInterpolations("const = ;", { scanJavaScript })).toThrow(
    "Unexpected token",
  );
});
