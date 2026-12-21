import { decl, parse, root } from "postcss";
import { expect, test } from "vite-plus/test";

import { recordFromBuild } from "../src/build.ts";
import { createIndex, cssValueSites } from "../src/index.ts";
import { resolveValue } from "../src/values.ts";

test("resolves declared values and nested fallbacks without losing cycle state", () => {
  const values = new Map([
    ["--color", "blue"],
    ["--cycle", "var(--cycle, red)"],
  ]);

  expect(resolveValue("var(--missing, var(--color))", values, new Set())).toBe("blue");
  expect(resolveValue("var(--cycle)", values, new Set())).toBe("red");
  expect(resolveValue("var(--missing)", values, new Set())).toBe("var(--missing)");
  expect(resolveValue("var(--missing, )", values, new Set())).toBe("");
  expect(resolveValue("var(invalid, var(--color))", values, new Set())).toBe(
    "var(invalid, var(--color))",
  );
});

test("records empty fallbacks and nested usages without treating invalid names as properties", () => {
  const parsed = root({
    nodes: [
      decl({ prop: "color", value: "var(--missing, )" }),
      decl({ prop: "border", value: "var(invalid, var(--color, blue))" }),
    ],
  });

  expect(cssValueSites("", { parse: () => parsed }).usages).toEqual([
    { name: "--missing", fallback: undefined },
    { name: "--color", fallback: "blue" },
  ]);
});

test("records without a source build retain their entry and empty source metadata", () => {
  const entry = createIndex("/** @component card */ .card {}").entries[0];
  const info = recordFromBuild(entry, undefined, false);

  expect(info.entry).toBe(entry);
  expect(info.span).toBeUndefined();
  expect(info.selectorText).toBe("");
  expect(info.memberSpans.size).toBe(0);
  expect(info.authoredParts.size).toBe(0);
  expect(info.authoredShadowParts.size).toBe(0);
  expect(info.authoredModifierLines.size).toBe(0);
  expect(info.authoredPartLines.size).toBe(0);
  expect(info.propertyValues.size).toBe(0);
  expect(info.resetValueUsages).toEqual([]);
  expect(info.scopeOccurrences).toBeUndefined();

  info.authoredModifiers.add("temporary");

  expect(recordFromBuild(entry, undefined, false).authoredModifiers.size).toBe(0);
});

test("custom parsers can return declarations without source locations", () => {
  const parsed = root({
    nodes: [decl({ prop: "--color", value: "var(--theme, red)" })],
  });
  const sites = cssValueSites("", { parse: () => parsed });

  expect(sites.assignments).toEqual([{ name: "--color", value: "var(--theme, red)" }]);
  expect(sites.usages).toEqual([{ name: "--theme", fallback: "red" }]);
});

test("dynamic ranges require source offsets from custom parsers", () => {
  const parsed = root({ nodes: [decl({ prop: "--color", value: "var(--theme)" })] });

  expect(() =>
    cssValueSites("x", {
      parse: () => parsed,
      interpolations: [{ start: 0, end: 1, kind: "dynamic" }],
    }),
  ).toThrow(/node offsets/u);
});

test("dynamic values require declaration separators from custom parsers", () => {
  const css = ".card { color: aaaa; }";
  const start = css.indexOf("aaaa");

  expect(() =>
    cssValueSites(css, {
      parse: (source) => {
        const parsed = parse(source);
        parsed.walkDecls((declaration) => {
          delete declaration.raws.between;
        });
        return parsed;
      },
      interpolations: [{ start, end: start + 4, kind: "dynamic" }],
    }),
  ).toThrow(/declaration separators/u);
});

test("dynamic declaration names and values are excluded from value sites", () => {
  const css = ".card { --aaaa: 1px; --good: 2px; color: var(--aaaa); }";
  const name = css.indexOf("aaaa");
  const value = css.lastIndexOf("aaaa");
  const sites = cssValueSites(css, {
    interpolations: [
      { start: name, end: name + 4, kind: "dynamic" },
      { start: value, end: value + 4, kind: "dynamic" },
    ],
  });

  expect(sites.assignments.map(({ name: property }) => property)).toEqual(["--good"]);
  expect(sites.usages).toEqual([]);
});

test("tracks unresolved custom-property values without reporting masked names or values", () => {
  const css = ".card { --gap: aaaa; --bbbb: 1px; --color: red; color: cccc; }";
  const interpolations = ["aaaa", "bbbb", "cccc"].map((value) => {
    const start = css.indexOf(value);
    return { start, end: start + value.length, kind: "dynamic" as const };
  });
  const sites = cssValueSites(css, { interpolations });

  expect(sites.assignments.map(({ name }) => name)).toEqual(["--color"]);
  expect(sites.dynamicAssignments).toMatchObject([{ name: "--gap", loc: { start: { line: 1 } } }]);
  expect(sites.dynamicAssignments?.[0]).not.toHaveProperty("value");
  expect(sites.dynamicDeclarations?.map(({ name }) => name)).toEqual(["--gap", "color"]);
  expect(sites.dynamicDeclarations?.every((site) => !("value" in site))).toBe(true);
  expect(sites.usages).toEqual([]);
});

test("does not report interpolation in declaration framing as a dynamic value", () => {
  const css = ".card { color /* aaaa */: red; }";
  const start = css.indexOf("aaaa");
  const sites = cssValueSites(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(sites.dynamicDeclarations).toBeUndefined();
});

test("dynamic registration names do not create property facts or values", () => {
  const css = [
    '@property /* prelude */ --aaaa { syntax: "<length>"; initial-value: 1px; }',
    '/** @component card */ .card {} @property --good { syntax: "<length>"; initial-value: 2px; }',
    '@property --bbbb { syntax: "<length>"; initial-value: 3px; }',
  ].join("\n");
  const interpolations = ["aaaa", "bbbb"].map((name) => {
    const start = css.indexOf(name);
    return { start, end: start + name.length, kind: "dynamic" as const };
  });
  const index = createIndex(css, { interpolations });

  expect(index.entries[0].cssPropertiesDeclared.map(({ name }) => name)).toEqual(["--good"]);
  expect([...index.customPropertyValues]).toEqual([["--good", "2px"]]);
  expect([...index.records[0].stylesheetPropertyRegistrations!.keys()]).toEqual(["--good"]);
  expect(index.records[0].cssPropertyRegistrations?.has("--bbbb")).toBe(false);
});

test("dynamic at-rule preludes do not create condition or member locations", () => {
  const css = "/** @component card */ .card {} @media aaaa { .card {} } @media screen { .card {} }";
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });
  const record = index.records[0];

  expect(record.entry.conditions).toEqual([{ type: "media", query: "screen" }]);
  expect(record.mediaOccurrences?.map(({ prelude }) => prelude)).toEqual(["screen"]);
  expect([...record.memberSpans.keys()].some((key) => key.includes("aaaa"))).toBe(false);
});

test("a dynamic scope does not lend its base to nested selectors", () => {
  const css = "/** @component card */ .card {} @scope (.card) { &.-unknown {} }";
  const start = css.lastIndexOf("card");
  const index = createIndex(css, {
    modifierConvention: "rscss",
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].scopes).toEqual([]);
  expect(index.entries[0].modifiers).toEqual([]);
  expect(index.records[0].scopeOccurrences).toEqual([]);
  expect(index.records[0].memberSpans.has("modifier:-unknown")).toBe(false);
});

test("dynamic selector nodes do not produce indexed member spans", () => {
  const css = [
    "/** @component card */ .card {}",
    ".card--aaaa, .card--large {}",
    ".card__bbbb, .card__panel {}",
    ".card[data-state=cccc]:disabled {}",
  ].join("\n");
  const interpolations = ["aaaa", "bbbb", "cccc"].map((name) => {
    const start = css.indexOf(name);
    return { start, end: start + name.length, kind: "dynamic" as const };
  });
  const index = createIndex(css, { interpolations });
  const keys = [...index.records[0].memberSpans.keys()];

  expect(index.entries[0].modifiers.map(({ name }) => name)).toEqual(["card--*", "card--large"]);
  expect(index.entries[0].parts.map(({ name }) => name)).toEqual(["card__*", "card__panel"]);
  expect(index.entries[0].states.map(({ name }) => name)).toEqual(["disabled"]);
  expect(keys).toContain("modifier:card--large");
  expect(keys).toContain("modifier:card--*");
  expect(keys).toContain("part:card__panel");
  expect(keys).toContain("part:card__*");
  expect(keys.some((key) => ["aaaa", "bbbb", "cccc"].some((value) => key.includes(value)))).toBe(
    false,
  );
});

test("concrete modifiers match an interpolated family", () => {
  const css = "/** @component card */ .card {} .card--aaaa {} .card--small {}";
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.isModifier(".card", "card--small")).toBe(true);
  expect(index.modifierFor(".card", "card--small")?.name).toBe("card--small");
  expect(index.modifierFor(".card", "card--large")?.name).toBe("card--*");
  expect(index.isModifier(".card", "other--small")).toBe(false);
  expect(index.records[0].memberSpans.get("modifier:card--*")?.start.line).toBe(1);
});

test("indexes a static part and its interpolated modifier family", () => {
  const css = "/** @component card */ .card {} .card__panel--aaaa {}";
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].parts).toMatchObject([
    { name: "card__panel", modifiers: [{ name: "card__panel--*", pattern: true }] },
  ]);
  expect(index.records[0].memberSpans.has("part:card__panel")).toBe(true);
  expect(index.records[0].memberSpans.has("modifier:card__panel--*")).toBe(true);
});

test("unknown selector compounds do not invent configured pseudo-class states", () => {
  const css = "/** @component card */ .card {} .card--aaaa {} .card[data-state=bbbb] {}";
  const interpolations = ["aaaa", "bbbb"].map((name) => {
    const start = css.indexOf(name);
    return { start, end: start + name.length, kind: "dynamic" as const };
  });
  const index = createIndex(css, {
    interpolations,
    modifierConvention: { structure: "suffix", separator: "--", statePseudoClasses: ["where"] },
  });

  expect(index.entries[0].states).toEqual([]);
});

test("a custom parser's incomplete source span ends at its start", () => {
  const parsed = parse(".card { --gap: 1rem; }");
  parsed.walkDecls((node) => {
    if (node.source) delete node.source.end;
  });
  const [assignment] = cssValueSites("", { parse: () => parsed }).assignments;

  expect(assignment.loc?.end).toEqual(assignment.loc?.start);
  expect(assignment.loc?.start).toEqual({ line: 1, column: 9 });
});
