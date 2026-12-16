import { parseCssDocs } from "@cssdoc/core";
import {
  CssDocConfiguration as ProviderConfiguration,
  CssDocTagDefinition as ProviderTagDefinition,
} from "@cssdoc/core/lite";
import { expect, test } from "vite-plus/test";

import { tokenizeComment } from "../../../syntaxes/cssdoc/codemirror/src/index.ts";
import { blockSourceRange, collectDocCommentBlocks } from "../../core/src/blocks.ts";
import { CssDocConfiguration, CssDocTagDefinition } from "../../core/src/configuration.ts";
import { parseDocComment as parseFullDocComment } from "../../core/src/full-grammar.ts";
import { parsePlainDocComment as parseLiteDocComment } from "../../core/src/grammar.ts";
import { highlightDocComment } from "../../providers/src/highlighting.ts";
import {
  detectEmbeddedHost,
  extractCssBlocks,
  lintCssDocsFromSource,
  parseCssDocsFromSource,
  projectCss,
  projectCssWithInterpolations,
  projectionDialect,
  recoverCssDocsFromSource,
  resolveModelInput,
  scanClassUsages,
} from "../src/index.ts";
import { phaseTwoEmbeddedSource } from "./phase-two-fixture.ts";

test("shared model input preserves source joining, embedded dialects, and entry precedence", () => {
  const css = ["/** @component card */", ".card { color: red; }"];
  const entries = resolveModelInput({ css });

  expect(entries.map((entry) => entry.name)).toEqual(["card"]);
  expect(resolveModelInput({ entries, css: "invalid css", dialect: "less" })).toBe(entries);
  expect(resolveModelInput({ entries: [], css })).toEqual([]);

  const embedded = resolveModelInput({
    css: `<style lang="scss">/** @component card */ .card { $color: red; color: $color; }</style>`,
    lang: "html",
    dialect: "scss",
  });

  expect(embedded.map((entry) => entry.name)).toEqual(["card"]);
  expect(
    resolveModelInput({ css: css.join("\n"), sourceKey: "src/card.css" })[0].source?.file,
  ).toBe("src/card.css");
  expect(() => resolveModelInput({ css, sourceKey: "src/card.css" })).toThrow(/one CSS source/u);
  expect(() => resolveModelInput({ css: "", sourceKey: "../card.css" })).toThrow(/portable/u);
});

test("projection dialect prefers scss over less regardless of region order", () => {
  const less = "<style lang='less'>.less {}</style>";
  const scss = "<style lang='scss'>.scss {}</style>";
  const sass = "<style lang='sass'>.sass {}</style>";

  expect(projectionDialect(`${less}${scss}`, { host: "html" })).toBe("scss");
  expect(projectionDialect(`${scss}${less}`, { host: "html" })).toBe("scss");
  expect(projectionDialect(`${less}${sass}`, { host: "html" })).toBe("scss");
  expect(projectionDialect(less, { host: "html" })).toBe("less");
  expect(projectionDialect("<style>.plain {}</style>", { host: "html" })).toBe("css");
});

test("parses mixed SCSS and Less blocks with their own dialects and source positions", () => {
  const source = `<style lang="scss">
/** @component scss - SCSS. */
.scss { $color: red; color: $color; }
</style>
<style lang="less">
/** @component less - Less. */
.less { .mixin(); }
</style>`;
  const records = parseCssDocsFromSource(source, { host: "html" });

  expect(records.map((record) => record.name)).toEqual(["scss", "less"]);
  expect(records.map((record) => record.source?.line)).toEqual([2, 6]);
  expect(() => lintCssDocsFromSource(source, { host: "html" })).not.toThrow();
});

test("keeps mixed dialect records in source order and preserves UTF-16 offsets", () => {
  const source = `😀
<style lang="less">/** @component first */ .first { .mixin(); }</style>
<style lang="scss">/** @component second */ .second { $x: 1; }</style>
<style lang="less">/** @component third */ .third { .mixin(); }</style>`;
  const records = parseCssDocsFromSource(source, { host: "html" });

  expect(records.map((record) => record.name)).toEqual(["first", "second", "third"]);
  expect(records.map((record) => record.source?.line)).toEqual([2, 3, 4]);
});

test("surfaces syntax errors in the region's own dialect", () => {
  const source = `<style lang="scss">.scss { $color: red; }</style>
<style lang="less">.less { color: red;</style>`;

  expect(() => parseCssDocsFromSource(source, { host: "html" })).toThrow(/unclosed block/iu);
});

test("does not close an embedded comment in a later region", () => {
  for (const [first, second] of [
    ["css", "css"],
    ["scss", "scss"],
    ["less", "scss"],
    ["scss", "less"],
  ]) {
    const source = `😀\r\n<style lang="${first}">/** @component broken</style>\r\n<style lang="${second}">/** @component valid */ .valid {}</style>`;
    for (const parse of [parseCssDocsFromSource, lintCssDocsFromSource]) {
      let caught: unknown;
      try {
        parse(source, { host: "html" });
      } catch (error) {
        caught = error;
      }

      expect(caught).toMatchObject({
        name: "CssSyntaxError",
        line: 2,
        column: source.split("\r\n")[1].indexOf("/**") + 1,
      });
      expect(String(caught)).toContain("Unclosed comment");
    }
  }
});

test("handles comment-like text in strings and dialect line comments across regions", () => {
  const source = `<style lang="scss">.first { content: "/*"; } // /* not a block comment
</style><style lang="scss">/** @component second */ .second {}</style>`;

  expect(parseCssDocsFromSource(source, { host: "html" }).map((entry) => entry.name)).toEqual([
    "second",
  ]);
});

test("reports a later unfinished template comment with its UTF-16 position", () => {
  const source =
    "const a = css`/** @component a */ .a {}`;\r\n😀 const b = css`/** unfinished`;\r\nconst c = css`/** @component c */ .c {}`;";

  expect(() => parseCssDocsFromSource(source, { host: "js" })).toThrow(/2:18: Unclosed comment/u);
});

test("recovers records around unfinished embedded comments with explicit source diagnostics", () => {
  const source = [
    "😀 const a = css`/** @component first */ .first {} /** unfinished`;",
    "const b = css`/** @component second */ .second {}`;",
  ].join("\r\n");
  const result = recoverCssDocsFromSource(source, { host: "js" });

  expect(result.entries.map((entry) => [entry.name, entry.source?.line])).toEqual([
    ["first", 1],
    ["second", 2],
  ]);
  expect(result.diagnostics).toMatchObject([
    { reason: "Unclosed comment", line: 1, column: source.indexOf("/** unfinished") + 1 },
  ]);
  expect(result.diagnostics[0].offset).toBe(source.indexOf("/** unfinished"));
  expect(result.projection).toHaveLength(source.length);
  expect(
    parseCssDocs(result.projection, { parse: result.parse }).map((entry) => entry.name),
  ).toEqual(["first", "second"]);
  expect(() => parseCssDocsFromSource(source, { host: "js" })).toThrow(/Unclosed comment/u);
});

test("drops an unfinished region rather than attaching its outer comment to another region", () => {
  const source = [
    "/** @component broken */",
    "const a = css`.broken { /** unfinished`;",
    "/** @component valid */",
    "const b = css`.valid {}`;",
  ].join("\n");
  const result = recoverCssDocsFromSource(source, { host: "js" });

  expect(result.entries.map((entry) => entry.name)).toEqual(["valid"]);
  expect(result.diagnostics.map(({ reason }) => reason)).toEqual([
    "Unclosed block",
    "Unclosed comment",
  ]);

  const withoutSecondComment = source.replace("/** @component valid */\n", "");

  expect(recoverCssDocsFromSource(withoutSecondComment, { host: "js" }).entries).toEqual([]);
});

test("recovers multiple unfinished comments in mixed-dialect regions", () => {
  const source = [
    '<style lang="scss">/** unfinished</style>',
    '<style lang="less">/** @component good */ .good { .mixin(); }</style>',
    '<style lang="less">/** another unfinished</style>',
  ].join("\r\n");
  const result = recoverCssDocsFromSource(source, { host: "html" });

  expect(result.entries.map((entry) => entry.name)).toEqual(["good"]);
  expect(result.diagnostics.map(({ line, reason }) => [line, reason])).toEqual([
    [1, "Unclosed comment"],
    [3, "Unclosed comment"],
  ]);
});

test("recovery propagates other syntax errors and unexpected custom parser failures", () => {
  expect(() => recoverCssDocsFromSource("<style>.broken {</style>", { host: "html" })).toThrow(
    /Unclosed block/u,
  );
  expect(() =>
    recoverCssDocsFromSource("<style>.valid {}</style>", {
      host: "html",
      parse: () => {
        throw new Error("custom parser failed");
      },
    }),
  ).toThrow("custom parser failed");
});

test("reports unsupported indented Sass in embedded and mixed-dialect sources", () => {
  for (const prefix of ["", '<style lang="less">.box { .mixin(); }</style>\n']) {
    const source = `${prefix}<style lang="sass">\n.card\n  color: red\n</style>`;

    expect(() => parseCssDocsFromSource(source, { host: "html" })).toThrow(
      "Indented Sass syntax isn't supported; use SCSS instead.",
    );
  }
});

test("keeps an outer JavaScript doc comment and CRLF positions across mixed regions", () => {
  const source = [
    "/** @component button - Button. */",
    "const button = css`color: red;`;",
    '<style lang="less">',
    "/** @component less - Less. */",
    ".less { .mixin(); }",
    "</style>",
  ].join("\r\n");
  const records = parseCssDocsFromSource(source, { host: "auto" });

  expect(records.map((record) => [record.name, record.source?.line])).toEqual([
    ["button", 1],
    ["less", 4],
  ]);
});

test("honors a custom parser for mixed embedded regions", () => {
  const source = '<style lang="scss">.scss {}</style><style lang="less">.less {}</style>';

  expect(() =>
    parseCssDocsFromSource(source, {
      host: "html",
      parse: () => {
        throw new Error("custom parser called");
      },
    }),
  ).toThrow("custom parser called");
});

test("auto detection ignores a nested style tag inside a CSS template string", () => {
  const source = `const styles = css\`
/** @component card */
.card { content: "<style lang='less'>.mixin();</style>"; }
\`;`;

  expect(parseCssDocsFromSource(source, { host: "auto" }).map((entry) => entry.name)).toEqual([
    "card",
  ]);

  const withCommentText = `const styles = css\`
/** @component card */
.card { content: "<style>/** not a comment</style>"; }
\`;`;

  expect(
    parseCssDocsFromSource(withCommentText, { host: "auto" }).map((entry) => entry.name),
  ).toEqual(["card"]);
});

test("host detection and style language matching retain their case and offset behavior", () => {
  expect(detectEmbeddedHost("component.VUE")).toBe("html");
  expect(detectEmbeddedHost("component.vue1")).toBeUndefined();

  const [block] = extractCssBlocks("\n\n<STYLE LANG='SCSS'>.card {}</STYLE>", { host: "html" });

  expect(block.dialect).toBe("scss");
  expect(block.start.line).toBe(3);
});

test("explicit auto host detects the filename or combines scanners without a hint", () => {
  const source = "<style>.html {}</style>\nconst styles = css`.js {}`;\n```css\n.md {}\n```";

  expect(
    extractCssBlocks(source, { host: "auto", filename: "example.html" }).map((block) => block.css),
  ).toEqual([".html {}"]);
  expect(extractCssBlocks(source, { host: "auto" }).map((block) => block.css.trim())).toEqual([
    ".js {}",
    ".html {}",
    ".md {}",
  ]);
});

test("HTML style blocks close case-insensitively without including following markup", () => {
  const source = "İ<STYLE>.one {}</STYLE><style>.two {}</StYlE><div>outside</div>";
  const blocks = extractCssBlocks(source, { host: "html" });

  expect(blocks.map((block) => block.css)).toEqual([".one {}", ".two {}"]);
  expect(blocks.map((block) => block.start.offset)).toEqual([
    source.indexOf(".one {}"),
    source.indexOf(".two {}"),
  ]);

  const projection = projectCss(source, { host: "html" });

  expect(projection).toHaveLength(source.length);
  expect(projection).not.toContain("outside");
});

const JS = `import styled from "styled-components";

/**
 * @component button - The primary action.
 * @modifier button--primary — High-emphasis.
 */
const Button = styled.button\`
  color: \${(p) => p.color};
  &.primary { font-weight: 600; }
\`;

// a decoy: css inside a comment and a string must not be extracted
const s = "css\`.nope {}\`";
`;

const VUE = `<template><button class="btn" /></template>
<script setup>const x = 1;</script>
<style scoped>
/**
 * @component btn - A button.
 */
.btn { color: red; }
</style>
`;

const MD = `# Title

Some prose.

\`\`\`css
/**
 * @component card - A surface.
 */
.card { color: red; }
\`\`\`
`;

test("the projection preserves length and newlines exactly", () => {
  const p = projectCss(JS, { host: "js" });

  expect(p).toHaveLength(JS.length);
  expect(p.split("\n")).toHaveLength(JS.split("\n").length);
});

test("standalone interpolations do not join the following CSS rule", () => {
  const source =
    "/** @component card */\r\nconst style = css`\r\n" +
    "${shared}\r\n.card {}\r\n${other};\r\n.card--wide {}\r\n" +
    '.card { ${mixin}\r\n color: ${color}; content: "${text}"; }\r\n`;';
  const projection = projectCss(source, { host: "js" });
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(projection).toHaveLength(source.length);
  expect(projection.split("\r\n")).toHaveLength(source.split("\r\n").length);
  expect(projection.slice(source.indexOf("${shared}"), source.indexOf("${shared}") + 9)).toBe(
    " ".repeat(9),
  );
  expect(projection.slice(source.indexOf("${color}"), source.indexOf("${color}") + 8)).toBe(
    "a".repeat(8),
  );
  expect(projection.slice(source.indexOf("${text}"), source.indexOf("${text}") + 7)).toBe(
    "a".repeat(7),
  );
  expect(card.modifiers.map((modifier) => modifier.name)).toEqual(["card--wide"]);
});

test("projection retains UTF-16 interpolation ranges and statement classifications", () => {
  const source =
    "😀\r\nconst one = css`${shared}\r\n.card--${size} { color: ${value}; }`;\r\n" +
    "const two = css`.other { content: '${text}'; }`;";
  const result = projectCssWithInterpolations(source, { host: "js" });
  const expressions = ["${shared}", "${size}", "${value}", "${text}"];

  expect(result.css).toBe(projectCss(source, { host: "js" }));
  expect(result.interpolations).toEqual(
    expressions.map((expression, index) => ({
      start: source.indexOf(expression),
      end: source.indexOf(expression) + expression.length,
      kind: index === 0 ? "statement" : "dynamic",
    })),
  );
  expect(result.interpolations.map(({ start, end }) => source.slice(start, end))).toEqual(
    expressions,
  );
});

test("projection reports no interpolations in non-JavaScript regions", () => {
  const source = "<style>.card { content: '${notJavaScript}'; }</style>";

  expect(projectCssWithInterpolations(source, { host: "html" }).interpolations).toEqual([]);
});

test("unfinished interpolation ranges end at the host source boundary", () => {
  const source = 'const style = css`.card { color: ${"unfinished\\';
  const { interpolations } = projectCssWithInterpolations(source, { host: "js" });

  expect(interpolations).toEqual([
    { start: source.indexOf("${"), end: source.length, kind: "dynamic" },
  ]);
});

test("dynamic declaration values do not produce fabricated consumed tokens", () => {
  const source =
    "😀\n/** @component card */\nconst style = css`" +
    ".card { color: var(--${token}); background: var(--real); }`;";
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.cssPropertiesConsumed.map(({ name }) => name)).toEqual(["--real"]);

  const recovered = recoverCssDocsFromSource(source, { host: "js" });

  expect(recovered.entries[0].cssPropertiesConsumed.map(({ name }) => name)).toEqual(["--real"]);
});

test("caller ranges cannot discard scanner-detected interpolations", () => {
  const source =
    "/** @component card */\nconst style = css`" +
    ".card { color: var(--${token}); background: var(--real); }`;";
  const options = { host: "js" as const, interpolations: [] };

  expect(
    parseCssDocsFromSource(source, options)[0].cssPropertiesConsumed.map(({ name }) => name),
  ).toEqual(["--real"]);
  expect(recoverCssDocsFromSource(source, options).entries[0].cssPropertiesConsumed).toEqual(
    parseCssDocsFromSource(source, options)[0].cssPropertiesConsumed,
  );

  const violations = lintCssDocsFromSource(source, {
    ...options,
    rules: { "unknown-custom-property": "warn" },
    ruleOptions: { propertyNamespaces: ["real"] },
  });

  expect(violations.some(({ message }) => message.includes("--aaaa"))).toBe(false);
});

test("caller ranges can extend scanned ranges but cannot partially overlap them", () => {
  const source =
    "/** @component card */\nconst style = css`" +
    ".card { color: var(--${token}); background: var(--real); }`;";
  const start = source.indexOf("real");
  const added = [{ start, end: start + 4, kind: "dynamic" as const }];
  const options = { host: "js" as const, interpolations: added };

  expect(parseCssDocsFromSource(source, options)[0].cssPropertiesConsumed).toEqual([]);
  expect(recoverCssDocsFromSource(source, options).entries[0].cssPropertiesConsumed).toEqual([]);

  const mask = projectCssWithInterpolations(source, options).interpolations[0];
  const sameMask = [{ ...mask, kind: "statement" as const }];

  expect(
    parseCssDocsFromSource(source, {
      host: "js",
      interpolations: sameMask,
    })[0].cssPropertiesConsumed.map(({ name }) => name),
  ).toEqual(["--real"]);

  const overlap = [{ start: mask.start + 1, end: mask.end, kind: "dynamic" as const }];
  for (const parse of [parseCssDocsFromSource, recoverCssDocsFromSource, lintCssDocsFromSource]) {
    expect(() => parse(source, { host: "js", interpolations: overlap })).toThrow(
      /partially overlap/u,
    );
  }
});

test("lint ignores dynamic values while continuing to check static property references", () => {
  const source =
    "/** @component card */\nconst style = css`" +
    ".card { color: var(--acme-${token}); background: var(--acme-real); }`;";
  const violations = lintCssDocsFromSource(source, {
    host: "js",
    rules: { "unknown-custom-property": "warn" },
    ruleOptions: { propertyNamespaces: ["acme"] },
  }).filter((violation) => violation.rule === "unknown-custom-property");

  expect(violations.map(({ message }) => message)).toEqual([
    "`--acme-real` is not a documented custom property.",
  ]);
});

test("dynamic custom-property values do not become defaults or value diagnostics", () => {
  const source =
    '/** @component card */\nconst style = css`@property --size { syntax: "<length>"; ' +
    "inherits: false; initial-value: ${initial}px; } " +
    ".card { --size: ${size}px; --size: red; }`;";
  const [card] = parseCssDocsFromSource(source, { host: "js" });
  const values = lintCssDocsFromSource(source, { host: "js" }).filter((violation) =>
    ["invalid-default-value", "invalid-property-value"].includes(violation.rule),
  );

  expect(card.cssPropertiesDeclared.find(({ name }) => name === "--size")).toMatchObject({
    syntax: "<length>",
    inherits: false,
    initialValue: undefined,
  });
  expect(values.map(({ rule }) => rule)).toEqual(["invalid-property-value"]);
  expect(values[0].message).toContain("red");
});

test("dynamic property registration names do not become fabricated properties", () => {
  const source =
    '/** @component card */\nconst style = css`@property --${name} { syntax: "<length>"; ' +
    'initial-value: 1px; } @property --good { syntax: "<length>"; initial-value: 2px; } .card {}`;';
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.cssPropertiesDeclared.map(({ name }) => name)).toEqual(["--good"]);
  expect(recoverCssDocsFromSource(source, { host: "js" }).entries[0].cssPropertiesDeclared).toEqual(
    card.cssPropertiesDeclared,
  );
});

test("dynamic at-rule preludes and function results do not become invented facts", () => {
  const source = [
    "/** @component card */",
    "const style = css`",
    ".card {}",
    "@media ${query} { .card {} }",
    "@container ${container} (width > 1px) { .card {} }",
    "@layer ${layer} { .card {} }",
    "@keyframes ${animation} { from { opacity: 0 } }",
    "@function --${name}() { result: 1px; }",
    "@function --size() { result: ${value}; }",
    "@media (width > 2px) { .card {} }",
    "`;",
  ].join("\n");
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.conditions).toEqual([{ type: "media", query: "(width > 2px)" }]);
  expect(card.layers).toEqual([]);
  expect(card.animations).toEqual([]);
  expect(card.functions).toEqual([{ name: "--size", parameters: [], result: undefined }]);
});

test("dynamic selector names are not used to infer a record's base class", () => {
  const source =
    "/** @component card */\nconst style = css`" +
    ".card--${size} { color: red; } .other { color: ${color}; }`;";

  expect(parseCssDocsFromSource(source, { host: "js" })[0].className).toBe(".other");

  const noStaticBase = "/** @component card */\nconst style = css`.card--${size} {}`;";

  expect(parseCssDocsFromSource(noStaticBase, { host: "js" })[0].className).toBe(".card");

  const staticBase = "/** @component card */\nconst style = css`.card { color: ${color}; }`;";

  expect(parseCssDocsFromSource(staticBase, { host: "js" })[0].className).toBe(".card");
});

test("dynamic selector nodes do not invent concrete facts beside static selectors", () => {
  const source = [
    "/** @component card */",
    "const style = css`",
    ".card {}",
    ".card--${size}, .card--large {}",
    ".card__${part}, .card__panel {}",
    ".card[data-state=${state}]:disabled {}",
    "${Parent} .card--small {}",
    "`;",
  ].join("\n");
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.modifiers.map(({ name }) => name).sort()).toEqual([
    "card--*",
    "card--large",
    "card--small",
  ]);
  expect(card.modifiers.find(({ name }) => name === "card--*")?.pattern).toBe(true);
  expect(card.parts).toMatchObject([{ name: "card__*", pattern: true }, { name: "card__panel" }]);
  expect(card.states.map(({ name }) => name)).toEqual(["disabled"]);
});

test("dynamic chained modifiers keep only proven class prefixes", () => {
  const source = [
    "/** @component card */",
    "const style = css`",
    ".card {}",
    ".card.-size-${size} {}",
    ".other.-foreign-${value} {}",
    ".card.${unknown} {}",
    "`;",
  ].join("\n");
  const [card] = parseCssDocsFromSource(source, { host: "js", modifierConvention: "rscss" });

  expect(card.modifiers).toMatchObject([{ name: "-size-*", prop: "size", pattern: true }]);
});

test("dynamic part families use stable prefixes and exclude element modifiers", () => {
  const source = [
    "/** @component card */",
    "const style = css`",
    ".card {}",
    ".card__${part} {}",
    ".card__panel--${variant} {}",
    ".card__panel--${variant}:hover {}",
    ".card__\\31${unstable} {}",
    "@scope (.card) { .item-${item}, .static {} }",
    "`;",
  ].join("\n");
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.parts.map(({ name, pattern }) => ({ name, pattern }))).toEqual([
    { name: "card__*", pattern: true },
    { name: "card__panel", pattern: undefined },
    { name: "item-*", pattern: true },
    { name: "static", pattern: undefined },
  ]);
  expect(card.parts.find(({ name }) => name === "card__panel")?.modifiers).toEqual([
    { name: "card__panel--*", prop: "*", pattern: true },
  ]);
});

test("authored part family prose describes a dynamic part class", () => {
  const source = [
    "/**",
    " * @component card",
    " * @part .card__item-* - Dynamic items.",
    " */",
    "const style = css`.card {} .card__item-${name} {} .card__item-small {}`;",
  ].join("\n");
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.parts).toContainEqual(
    expect.objectContaining({ name: "card__item-*", pattern: true, description: "Dynamic items." }),
  );
  expect(
    lintCssDocsFromSource(source, { host: "js" }).filter(
      ({ tag, rule }) =>
        tag === "part" &&
        ["invalid-surface-subject", "surface-not-found", "undocumented-surface"].includes(rule),
    ),
  ).toEqual([]);
});

test("dynamic standalone utility modifiers retain comma-separated branches", () => {
  const source = [
    "/** @utility layout",
    " * @global",
    " */",
    "const style = css`.-gap-${size}, .-static {}`;",
  ].join("\n");
  const [layout] = parseCssDocsFromSource(source, { host: "js", modifierConvention: "rscss" });

  expect(layout.modifiers.map(({ name }) => name).sort()).toEqual(["-gap-*", "-static"]);
});

test("dynamic modifier families only use stable escaped prefixes", () => {
  const source = [
    "/** @component card */",
    "const style = css`",
    ".card {}",
    ".card--\\31${unstable} {}",
    ".card--\\000032${stable} {}",
    ".card--wide-${size}-trailing {}",
    "`;",
  ].join("\n");
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.modifiers.map(({ name }) => name).sort()).toEqual(["card--2*", "card--wide-*"]);
});

test("authored modifier families describe interpolated members", () => {
  const source = [
    "/**",
    " * @component card",
    " * @modifier card--* - Size variants.",
    " */",
    "const style = css`.card {} .card--${size} {}`;",
  ].join("\n");
  const [card] = parseCssDocsFromSource(source, { host: "js" });

  expect(card.modifiers).toMatchObject([
    { name: "card--*", pattern: true, description: "Size variants." },
  ]);
  expect(
    lintCssDocsFromSource(source, { host: "js" }).filter(
      ({ rule }) => rule === "surface-not-found" || rule === "undocumented-surface",
    ),
  ).toEqual([]);
});

test.each([
  { convention: "bem", family: "card--size-*", selector: ".card--size-${value}" },
  { convention: "rscss", family: "-size-*", selector: ".card.-size-${value}" },
  { convention: "bare", family: "size-*", selector: ".card.size-${value}" },
] as const)(
  "authored wildcard modifiers work with the $convention convention",
  ({ convention, family, selector }) => {
    const source = [
      "/**",
      " * @component card",
      ` * @modifier ${family} {@interaction} - Size variants.`,
      " */",
      `const style = css\`.card {} ${selector} {}\`;`,
    ].join("\n");
    const options = { host: "js" as const, modifierConvention: convention };
    const [card] = parseCssDocsFromSource(source, options);

    expect(card.modifiers).toMatchObject([
      { name: family, pattern: true, description: "Size variants.", interaction: true },
    ]);
    expect(
      lintCssDocsFromSource(source, options).filter(
        ({ tag, rule }) =>
          tag === "modifier" && ["invalid-surface-subject", "surface-not-found"].includes(rule),
      ),
    ).toEqual([]);
  },
);

test("interpolations inside CSS functions and strings stay masked as values", () => {
  const source = 'const style = css`.card { color: fn(; ${value}); content: ";${text}"; }`;';
  const projection = projectCss(source, { host: "js" });

  for (const expression of ["${value}", "${text}"]) {
    const start = source.indexOf(expression);

    expect(projection.slice(start, start + expression.length)).toBe("a".repeat(expression.length));
  }
});

test("standalone interpolation detection handles comments and consecutive statements", () => {
  const source =
    "const style = css`/* lead */ ${first}\n${second} /* note */ ;\n" +
    ".card { color: red; /* note */ ${third} /* continued\n comment */\n" +
    "background: blue; }`;";
  const projection = projectCss(source, { host: "js" });

  for (const expression of ["${first}", "${second}", "${third}"]) {
    const start = source.indexOf(expression);

    expect(projection.slice(start, start + expression.length)).toBe(" ".repeat(expression.length));
  }
});

test("an escaped selector token before an interpolation isn't a statement boundary", () => {
  const source = "const style = css`\\;${value}\n { color: red; }`;";
  const start = source.indexOf("${value}");
  const projection = projectCss(source, { host: "js" });

  expect(projection.slice(start, start + "${value}".length)).toBe("a".repeat("${value}".length));
});

test("framed block text ranges map back through an embedded CSS projection", () => {
  const source = [
    "<p>😀</p>",
    "<style>",
    "/**",
    " * @remarks 😀 first",
    " *   second",
    " */",
    ".card {}",
    "</style>",
  ].join("\r\n");
  const projection = projectCss(source, { host: "html" });
  const commentStart = projection.indexOf("/**");
  const commentEnd = projection.indexOf("*/", commentStart) + 2;
  const comment = projection.slice(commentStart, commentEnd);
  const [block] = collectDocCommentBlocks(comment, new CssDocConfiguration());
  const start = block.text.indexOf("😀");
  const end = block.text.indexOf("second") + "second".length;
  const span = blockSourceRange(block, start, end);

  expect(source.slice(commentStart + span.start, commentStart + span.end)).toBe(
    "😀 first\r\n *   second",
  );
});

test.each(["plain", "markdown", "auto"] as const)(
  "embedded source keeps lite/full boundaries and highlighted offsets in %s mode",
  (mode) => {
    const source = phaseTwoEmbeddedSource;
    const configuration = new CssDocConfiguration();
    configuration.addTagDefinition(
      new CssDocTagDefinition({ tagName: "scope", syntaxKind: "block" }),
    );
    configuration.setProseSettings({ mode });
    const providerConfiguration = new ProviderConfiguration();
    providerConfiguration.addTagDefinition(
      new ProviderTagDefinition({ tagName: "scope", syntaxKind: "block" }),
    );
    providerConfiguration.setProseSettings({ mode });
    const projection = projectCss(source, { host: "html" });
    const start = projection.indexOf("/**");
    const end = projection.indexOf("*/", start) + 2;
    const comment = projection.slice(start, end);
    const full = parseFullDocComment(comment, configuration);
    const lite = parseLiteDocComment(comment, configuration);

    expect(full.blocks).toEqual(lite.blocks);
    expect(full.prose.map((body) => body.span)).toEqual(lite.prose.map((body) => body.span));
    expect(lite.prose.every((body) => body.mode === "plain")).toBe(true);
    expect(full.exampleSpans).toEqual(lite.exampleSpans);
    expect(full.exampleLabels).toEqual({ 0: ["docs", "demo"] });
    expect(lite.exampleLabels).toEqual(full.exampleLabels);
    expect(full.privateExamples).toEqual([0]);
    expect(lite.privateExamples).toEqual(full.privateExamples);
    expect(full.examples).toEqual(["```css\r\n@remarks - still example code\r\n{@link hidden}"]);
    expect(lite.examples).toEqual(full.examples);
    expect(
      full.blocks.map((block) => source.slice(start + block.start, start + block.end)),
    ).toEqual([
      "@component card",
      "@remarks usage - **Bold** [bad](javascript:alert) <img src=x> {{danger}}",
      "@part .label - See {@link hidden | <tag>{{secret}}}.",
      "@structure - Overview.\r\n * @scope (.card) {\r\n *   .card { .label {} }\r\n * }",
      "@scope (.card) - 😀 Documents scope.",
      "@example docs, demo {@private} -\r\n * ```css\r\n * @remarks - still example code\r\n * {@link hidden}",
    ]);

    const tags = highlightDocComment(comment, providerConfiguration).filter(
      (token) => token.role === "blockTag",
    );

    expect(tags.map((tag) => source.slice(start + tag.start, start + tag.end))).toEqual([
      "@component",
      "@remarks",
      "@part",
      "@structure",
      "@scope",
      "@example",
    ]);
    expect(
      highlightDocComment(comment, providerConfiguration)
        .filter((token) => token.role === "inlineTag")
        .map((token) => source.slice(start + token.start, start + token.end)),
    ).toEqual(["@link", "@private"]);

    expect(
      tokenizeComment(comment, providerConfiguration)
        .filter((token) => token.type === "tag")
        .map((token) => source.slice(start + token.from, start + token.to)),
    ).toEqual([
      "@component",
      "@remarks",
      "@part",
      "@link",
      "@structure",
      "@scope",
      "@scope",
      "@example",
      "@private",
    ]);
  },
);

test("embedded CRLF fixture retains unmatched inline backticks and later block ownership", () => {
  const source = [
    "<style>",
    "/**",
    " * @component card",
    " * @remarks - Use `unfinished literal",
    " * @remarks usage - Still outside code.",
    " * ```css",
    " * @component hidden",
    " */",
    ".card {}",
    "</style>",
  ].join("\r\n");
  const projection = projectCss(source, { host: "html" });
  const start = projection.indexOf("/**");
  const end = projection.indexOf("*/", start) + 2;
  const comment = projection.slice(start, end);
  const full = parseFullDocComment(comment, new CssDocConfiguration());
  const lite = parseLiteDocComment(comment, new CssDocConfiguration());

  expect(full.blocks.map((block) => block.text)).toEqual(lite.blocks.map((block) => block.text));
  expect(full.blocks).toHaveLength(3);
  expect(full.blocks[0].text).toContain("@component card");
  expect(full.blocks[1].text).toContain("@remarks - Use `unfinished literal");
  expect(full.blocks[2].text).toContain("@remarks usage - Still outside code.");
  expect(full.blocks[2].text).toContain("@component hidden");
  expect(full.prose.map((body) => body.span)).toEqual(lite.prose.map((body) => body.span));
  expect(parseCssDocsFromSource(source, { host: "html" })).toHaveLength(1);
  expect(
    highlightDocComment(comment, new ProviderConfiguration())
      .filter((token) => token.role === "blockTag")
      .map((token) => comment.slice(token.start, token.end)),
  ).toEqual(["@component", "@remarks", "@remarks"]);
});

test("CR-only host lines retain embedded comment offsets and region positions", () => {
  const source = [
    "<p>😀</p>",
    "<style>",
    "/**",
    " * @example -",
    " * ```css",
    " * @component hidden",
    " * ```",
    " * @component card",
    " */",
    ".card {}",
    "</style>",
  ].join("\r");
  const projection = projectCss(source, { host: "html" });

  expect(projection.split("\r").length - 1).toBe(10);

  const [region] = extractCssBlocks(source, { host: "html" });

  expect(region.start).toEqual({ line: 2, column: 7, offset: source.indexOf("<style>") + 7 });

  const commentStart = projection.indexOf("/**");
  const commentEnd = projection.indexOf("*/", commentStart) + 2;
  const comment = projection.slice(commentStart, commentEnd);
  const blocks = collectDocCommentBlocks(comment, new CssDocConfiguration());

  expect(blocks).toHaveLength(2);

  const code = blocks[0];
  const from = code.text.indexOf("@component hidden");
  const to = code.text.length;
  const span = blockSourceRange(code, from, to);

  expect(source.slice(commentStart + span.start, commentStart + span.end)).toBe(
    "@component hidden\r * ```",
  );
  expect(source.slice(commentStart + blocks[1].start, commentStart + blocks[1].end)).toBe(
    "@component card",
  );
});

test("CR-only line breaks survive masked JavaScript interpolations", () => {
  const source = "// styles\rconst styles = css`\r.card { color: ${\r  value\r}; }\r`;";
  const projection = projectCss(source, { host: "js" });

  expect(projection).toHaveLength(source.length);
  expect(projection.split("\r").length - 1).toBe(5);
  expect(extractCssBlocks(source, { host: "js" })[0].start).toEqual({
    line: 2,
    column: 19,
    offset: source.indexOf("`\r") + 1,
  });
});

test("a tagged template is kept, the surrounding JS is blanked, and the doc comment above it survives", () => {
  const p = projectCss(JS, { host: "js" });

  expect(p).toContain("&.primary { font-weight: 600; }"); // block content kept
  expect(p).toContain("@component button"); // doc comment above `const Button = styled…` preserved
  expect(p).not.toContain("styled.button"); // the JS tag/expression is blanked
  expect(p).not.toContain("import styled");
});

test("a ${…} interpolation is masked so the block still parses", () => {
  const p = projectCss(JS, { host: "js" });

  expect(p).not.toContain("p.color"); // interpolation body masked
  expect(p).toContain("color: aaaaaaaaaaaaaa"); // masked to a same-length ident run
});

test("`css` inside a JS string or comment is not extracted", () => {
  const blocks = extractCssBlocks(JS, { host: "js" });

  expect(blocks).toHaveLength(1); // only the real styled.button template
  expect(blocks[0].css).toContain("&.primary");
});

test("custom template tags are matched literally, and an empty tag list matches nothing", () => {
  const source = "cssx`.wrong {}`; css`.right {}`; plain`.other {}`;";

  expect(extractCssBlocks(source, { host: "js", tags: ["css."] })).toEqual([]);
  expect(extractCssBlocks(source, { host: "js", tags: ["css"] }).map((block) => block.css)).toEqual(
    [".right {}"],
  );
  expect(extractCssBlocks(source, { host: "js", tags: [] })).toEqual([]);
});

test("CSS-in-JS tag scanning preserves member, call, and boundary behavior", () => {
  const source = [
    "const a = styled.button`.a {}`;",
    'const b = styled("div").attrs({ role: "button" })`.b {}`;',
    "const c = css`.c {}`;",
    "const d = keyframes`.d {}`;",
    "const e = theme.css`.ignored {}`;",
    "const f = mycss`.ignored {}`;",
    "const g = styled(foo(bar))`.ignored {}`;",
  ].join("\n");
  const blocks = extractCssBlocks(source, { host: "js" });

  expect(blocks.map((block) => block.css)).toEqual([".a {}", ".b {}", ".c {}", ".d {}"]);

  for (const block of blocks) {
    expect(source.slice(block.start.offset, block.start.offset + block.css.length)).toBe(block.css);
  }
});

test.each([
  "const matcher = /`/; const styles = css`.real {}`;",
  "const matcher = /[`]/; const styles = css`.real {}`;",
  "const matcher = /\\//; const styles = css`.real {}`;",
])("a JavaScript regular-expression literal does not hide a later CSS template: %s", (source) => {
  expect(extractCssBlocks(source, { host: "js" }).map((block) => block.css)).toEqual([".real {}"]);
});

test("division operators do not consume later CSS templates as regular expressions", () => {
  const source = "const quotient = left / right; const styles = css`.real {}`;";

  expect(extractCssBlocks(source, { host: "js" }).map((block) => block.css)).toEqual([".real {}"]);
});

test("keyword-named properties do not make a division slash look like a regular expression", () => {
  const source = "const quotient = object.return / css`.ignored {}` / right;";

  expect(extractCssBlocks(source, { host: "js" }).map((block) => block.css)).toEqual([
    ".ignored {}",
  ]);
});

test("CSS-in-JS interpolation masking preserves nested strings and template offsets", () => {
  const source = 'const x = css`a { color: ${fn({ v: "}" }, `nested ${x}`)}; }`;';
  const [block] = extractCssBlocks(source, { host: "js" });

  expect(block.css).toHaveLength(source.indexOf("`;", block.start.offset) - block.start.offset);
  expect(block.css).toMatch(/^a \{ color: a+; \}$/u);
  expect(projectCss(source, { host: "js" })).toHaveLength(source.length);
});

test("parseCssDocsFromSource reads a JS tagged template, a Vue <style scoped>, and a Markdown fence", () => {
  expect(parseCssDocsFromSource(JS, { host: "js" }).map((e) => e.name)).toEqual(["button"]);

  const vue = parseCssDocsFromSource(VUE, { host: "html" });

  expect(vue.map((e) => e.name)).toEqual(["btn"]);

  const md = parseCssDocsFromSource(MD, { host: "markdown" });

  expect(md.map((e) => e.name)).toEqual(["card"]);
});

test("embedded JavaScript projection decodes escaped template-literal fences", () => {
  const source = [
    "const styles = css`",
    "/**",
    " * @component alert - An alert.",
    " * @example -",
    " * \\`\\`\\`html",
    ' * <div class="alert"></div>',
    " * \\`\\`\\`",
    " * @remarks - Outside the example.",
    " */",
    ".alert {}",
    "`;",
  ].join("\n");
  const projected = projectCss(source, { host: "js" });
  const [alert] = parseCssDocsFromSource(source, { host: "js" });

  expect(projected).toHaveLength(source.length);
  expect(projected).not.toContain("\\`");
  expect(alert.examples[0]?.text).toContain("```   html");
  expect(alert.examples[0]?.text).toContain('<div class="alert"></div>');
  expect(alert.remarks).toBe("Outside the example.");
});

test.each([
  ["styled.button", "button.tsx"],
  ['styled("button")', "button.jsx"],
  ["css", "button.ts"],
  ["keyframes", "button.js"],
  ["createGlobalStyle", "global.tsx"],
  ["injectGlobal", "global.js"],
])("extracts documented CSS-in-JS tag %s from %s", (tag, filename) => {
  const source = `/**\n * @component button - A button.\n */\nconst result = ${tag}\`.button {}\`;`;

  expect(parseCssDocsFromSource(source, { filename }).map((entry) => entry.name)).toEqual([
    "button",
  ]);
});

test.each(["button.html", "button.vue", "button.svelte", "button.astro"])(
  "extracts an HTML-like style block from %s",
  (filename) => {
    const source =
      '<button class="button"></button><style scoped>/** @component button */\n.button {}</style>';

    expect(parseCssDocsFromSource(source, { filename }).map((entry) => entry.name)).toEqual([
      "button",
    ]);
  },
);

test.each(["button.md", "button.mdx"])("extracts a CSS fence from %s", (filename) => {
  const source = "# Example\n\n```css\n/** @component button */\n.button {}\n```\n";

  expect(parseCssDocsFromSource(source, { filename }).map((entry) => entry.name)).toEqual([
    "button",
  ]);
});

test.each([
  ["scss", "button.vue", "<style lang='scss'>", "</style>", "$color: red;"],
  ["less", "button.mdx", "```less\n", "\n```", "@color: red;"],
])("extracts a %s dialect region from %s", (dialect, filename, open, close, variable) => {
  const source = `${open}// preprocessor comment\n${variable}\n/** @component button */\n.button { color: red; }${close}`;

  expect(parseCssDocsFromSource(source, { filename }).map((entry) => entry.name)).toEqual([
    "button",
  ]);
  expect(extractCssBlocks(source, { filename })[0].dialect).toBe(dialect);
});

test("Markdown fence scanning preserves offsets and skips non-CSS blocks between CSS blocks", () => {
  const source = "intro\n```css\n.a {}\n```\n```js\nignore\n```\n```scss\n.b {}\n```\n";
  const blocks = extractCssBlocks(source, { host: "markdown" });

  expect(blocks.map(({ css, dialect, start }) => ({ css, dialect, start }))).toEqual([
    {
      css: ".a {}\n",
      dialect: "css",
      start: { offset: source.indexOf(".a {}"), line: 3, column: 0 },
    },
    {
      css: ".b {}\n",
      dialect: "scss",
      start: { offset: source.indexOf(".b {}"), line: 9, column: 0 },
    },
  ]);
});

test("Markdown fences honor markers, lengths, and non-CSS boundaries", () => {
  const source = [
    "~~~~js",
    "```css",
    ".hidden {}",
    "```",
    "~~~~",
    "````css",
    ".first {}",
    "```",
    ".still-first {}",
    "````",
    "~~~scss",
    ".second {}",
    "~~~~",
    "~~~css",
    ".unclosed {}",
    "",
  ].join("\n");
  const blocks = extractCssBlocks(source, { host: "markdown" });

  expect(blocks.map(({ css, dialect }) => ({ css, dialect }))).toEqual([
    { css: ".first {}\n```\n.still-first {}\n", dialect: "css" },
    { css: ".second {}\n", dialect: "scss" },
    { css: ".unclosed {}\n", dialect: "css" },
  ]);
  expect(blocks.map(({ start }) => start.offset)).toEqual([
    source.indexOf(".first"),
    source.indexOf(".second"),
    source.indexOf(".unclosed"),
  ]);
});

test("Markdown container prefixes are masked without moving CSS offsets", () => {
  const source =
    "> ~~~css\n> /** @component quoted */\n> .quoted {}\n> ~~~\n- ```css\n  .listed {}\n  ```\n";
  const projected = projectCss(source, { host: "markdown" });

  expect(projected).toHaveLength(source.length);
  expect(projected.slice(source.indexOf("/**"), source.indexOf("/**") + 3)).toBe("/**");
  expect(projected.slice(source.indexOf(".quoted"), source.indexOf(".quoted") + 7)).toBe(".quoted");
  expect(parseCssDocsFromSource(source, { host: "markdown" }).map(({ name }) => name)).toEqual([
    "quoted",
  ]);
  expect(extractCssBlocks(source, { host: "markdown" }).map(({ css }) => css)).toEqual([
    "  /** @component quoted */\n  .quoted {}\n",
    "  .listed {}\n",
  ]);
});

test("HTML projection ignores style markup inside scripts without skipping real styles", () => {
  const source = [
    '<script>const text = "<style>.fake { color: red }</style>";</script>',
    '<style>/** @component real - Real. */ .real { content: "<script>"; }</style>',
    '<script>const text = "<style>.other {}</style>";</script>',
  ].join("\n");
  const projection = projectCss(source, { host: "html" });

  expect(projection).not.toContain(".fake");
  expect(projection).not.toContain(".other");
  expect(parseCssDocsFromSource(source, { host: "html" }).map((entry) => entry.name)).toEqual([
    "real",
  ]);
});

test("script raw text containing HTML comment syntax does not hide later styles", () => {
  const source = `<script><!-- <style>.fake {}</style></script>
<style>/** @component real */ .real {}</style>`;

  expect(parseCssDocsFromSource(source, { host: "html" }).map((entry) => entry.name)).toEqual([
    "real",
  ]);
});

test("an unclosed container fence stops when its container ends", () => {
  const source = "> ```css\n> .inside {}\noutside\n```css\n.after {}\n```\n";

  expect(extractCssBlocks(source, { host: "markdown" }).map(({ css }) => css)).toEqual([
    "  .inside {}\n",
    ".after {}\n",
  ]);
});

test("Markdown prose and non-CSS fences containing comment-like globs stay masked", () => {
  const md = `# Tooling notes

- Test files (\`__tests__/**\`) are excluded.

\`\`\`typescript
export default {
  lint: { "**/*.md": "markdownlint" },
};
\`\`\`

Exports may use \`/** @public */\` annotations.
`;
  const projected = projectCss(md, { host: "markdown" });

  expect(projected).not.toContain("__tests__/**");
  expect(projected).not.toContain("**/*.md");
  expect(projected).not.toContain("@public");
  expect(() => parseCssDocsFromSource(md, { host: "markdown" })).not.toThrow();
});

test("an unfinished JS doc comment stays masked while it is being authored", () => {
  const source = "/**\n * @";
  const projected = projectCss(source, { host: "js" });

  expect(projected).toBe("   \n    ");

  const result = recoverCssDocsFromSource(source, { host: "js" });

  expect(result.entries).toEqual([]);
  expect(result.diagnostics).toMatchObject([
    { reason: "Unclosed JavaScript doc comment", line: 1, column: 1, offset: 0 },
  ]);
});

test("reports unfinished outer JS comments without losing earlier records", () => {
  const source = "const a = css`/** @component a */ .a {}`;\r\n😀 /** @component b";
  const result = recoverCssDocsFromSource(source, { host: "js" });

  expect(result.entries.map((entry) => entry.name)).toEqual(["a"]);
  expect(result.diagnostics).toMatchObject([
    {
      reason: "Unclosed JavaScript doc comment",
      line: 2,
      column: 4,
      offset: source.lastIndexOf("/**"),
    },
  ]);
  expect(
    recoverCssDocsFromSource(source.replace("\r\n", "\r"), { host: "js" }).diagnostics[0],
  ).toMatchObject({ line: 2, column: 4 });

  const withBoth = "const a = css`/** unfinished`;\n/** outer";

  expect(
    recoverCssDocsFromSource(withBoth, { host: "js" }).diagnostics.map(({ reason }) => reason),
  ).toEqual(["Unclosed comment", "Unclosed JavaScript doc comment"]);
});

test("does not mistake an unfinished embedded CSS comment for an outer JS comment", () => {
  const source = "<style>/** unfinished</style>";
  const result = recoverCssDocsFromSource(source, { host: "auto" });

  expect(result.diagnostics.map(({ reason }) => reason)).toEqual(["Unclosed comment"]);
  expect(() => parseCssDocsFromSource(source, { host: "js" })).not.toThrow();
});

test("host auto-detects from the filename", () => {
  expect(parseCssDocsFromSource(VUE, { filename: "Button.vue" }).map((e) => e.name)).toEqual([
    "btn",
  ]);
  expect(parseCssDocsFromSource(JS, { filename: "Button.tsx" }).map((e) => e.name)).toEqual([
    "button",
  ]);
});

test("lint violations carry absolute source lines", () => {
  // `btn` has no @modifier issues but its Vue block sits deep in the file; a missing summary would
  // report at the @component line. Here we assert the line maps into the <style> region, not line 1.
  const bare = `<style>
/**
 * @component gadget
 */
.gadget {}
</style>`;
  const v = lintCssDocsFromSource(bare, {
    host: "html",
    rules: { "missing-summary": "warn" },
  });
  const summary = v.find((d) => d.rule === "missing-summary");

  expect(summary?.record).toBe("gadget");
  expect(summary?.line).toBeGreaterThan(1); // absolute in the source, inside the <style> block
});

test("malformed projected CSS reports a parser error", () => {
  expect(() => parseCssDocsFromSource("<style>.a { color:", { host: "html" })).toThrow(
    "Unclosed block",
  );
});

test("embedded parsing and linting surface parser failures", () => {
  const failure = new Error("parser failure");
  const parse = () => {
    throw failure;
  };
  const source = "<style>.card {}</style>";

  expect(() => parseCssDocsFromSource(source, { host: "html", parse })).toThrow(failure);
  expect(() => lintCssDocsFromSource(source, { host: "html", parse })).toThrow(failure);
});

test("scanClassUsages reads class tokens from HTML, JSX, Vue, and Svelte, per element", () => {
  const toks = (src: string) => scanClassUsages(src).flatMap((s) => s.tokens.map((t) => t.token));

  // HTML / static
  expect(toks(`<div class="btn btn--primary"></div>`)).toEqual(["btn", "btn--primary"]);
  // JSX className string + brace-with-literal
  expect(toks(`<button className="btn btn--lg" />`)).toEqual(["btn", "btn--lg"]);
  expect(toks(`<button className={clsx("btn", "btn--lg")} />`)).toEqual(["btn", "btn--lg"]);
  // Vue :class array of string literals
  expect(toks(`<button class="btn" :class="['btn--primary', x && 'btn--lg']" />`)).toEqual([
    "btn",
    "btn--primary",
    "btn--lg",
  ]);
  // Svelte class:name toggles a class, alongside the static class
  expect(toks(`<button class="btn" class:btn--active={on} />`)).toEqual(["btn", "btn--active"]);
});

test("scanClassUsages ignores commented-out markup (HTML and JS comments)", () => {
  const toks = (src: string) => scanClassUsages(src).flatMap((s) => s.tokens.map((t) => t.token));

  expect(toks(`<!-- <div class="tabs tabs--boxed"></div> -->`)).toEqual([]);
  expect(toks(`{/* <button className="btn btn--x" /> */}`)).toEqual([]);
  // A real element beside a commented one is still read; a URL with // isn't mistaken for a comment.
  expect(toks(`<a href="http://x" class="tabs" /> <!-- <b class="tabs--gone"/> -->`)).toEqual([
    "tabs",
  ]);
});

test("scanClassUsages masks `${…}` interpolations in a template literal to its static prefix", () => {
  const toks = (src: string) => scanClassUsages(src).flatMap((s) => s.tokens.map((t) => t.token));

  // Vue :class bound to a template literal — the dynamic suffix is masked, leaving the static prefix.
  expect(toks('<span :class="`-icon-${icon.name}`"></span>')).toEqual(["-icon-"]);
});

test("scanClassUsages reports accurate offsets", () => {
  const src = `<div class="btn btn--x"></div>`;
  const [site] = scanClassUsages(src);
  const mod = site.tokens.find((t) => t.token === "btn--x")!;

  expect(src.slice(mod.start, mod.end)).toBe("btn--x");
  expect(site.elementName).toBe("div");
});

test("scanClassUsages retains dotted host names, quote captures, and token offsets", () => {
  const src = `<Menu.Item className='btn btn--x' :class="'btn--y'" />`;
  const [site] = scanClassUsages(src);

  expect(site.elementName).toBe("menu.item");
  expect(site.tokens.map(({ token, start, end }) => [token, src.slice(start, end)])).toEqual([
    ["btn", "btn"],
    ["btn--x", "btn--x"],
    ["btn--y", "btn--y"],
  ]);
});

test("scanClassUsages handles single-quoted Vue bindings and ignores empty sites", () => {
  const source = `<div></div><div class=""></div><div title="other"></div>
<Button v-bind:class='["btn", "btn--active"]' />`;
  const sites = scanClassUsages(source);

  expect(sites).toHaveLength(1);
  expect(sites[0].elementName).toBe("button");
  expect(sites[0].tokens.map(({ token, start, end }) => [token, source.slice(start, end)])).toEqual(
    [
      ["btn", "btn"],
      ["btn--active", "btn--active"],
    ],
  );
});

test("HTML style scanning requires a tag-name boundary and ignores comments", () => {
  const src = `<!-- <style>.ignored {}</style> --><style-guide>.ignored {}</style-guide><STYLES>.ignored {}</STYLES><STYLE lang='scss'>.kept {}</STYLE>`;
  const [block] = extractCssBlocks(src, { host: "html" });

  expect(extractCssBlocks(src, { host: "html" })).toHaveLength(1);
  expect(block.css).toBe(".kept {}");
  expect(block.dialect).toBe("scss");
  expect(block.start.offset).toBe(src.indexOf(".kept {}"));
});

test("HTML style scanning doesn't close on a longer tag name", () => {
  const source = "<style>.first {} /* </style-guide> */ .second {}</style><p>outside</p>";
  const [block] = extractCssBlocks(source, { host: "html" });

  expect(block.css).toBe(".first {} /* </style-guide> */ .second {}");
});

test('a <style lang="scss"> block parses through the SCSS dialect', () => {
  const vue = `<style lang="scss">
$brand: #06c;
/**
 * @component card - A surface.
 */
.card {
  // a scss line comment
  color: $brand;
  &.card--featured { box-shadow: 0 1px 4px; }
}
</style>`;
  const records = parseCssDocsFromSource(vue, { host: "html" });

  expect(records.map((e) => e.name)).toEqual(["card"]);
});

test("a <style> written inside an HTML comment is ignored, not opened as a region", () => {
  // Regression: a lone commented `<style>` used to pair with the next real `</style>` (or run to end
  // of file), projecting the surrounding markup as CSS and silently breaking every check in the file.
  const commented = `<!-- move this into a <style> block --><div class="note">x</div>`;

  // The trailing markup must NOT be projected as CSS…
  expect(projectCss(commented, { host: "html" })).not.toContain("note");
  // …while class-usage scanning still reads the real `class="note"` usage.
  expect(scanClassUsages(commented).flatMap((s) => s.tokens.map((t) => t.token))).toContain("note");

  // A real <style> that follows such a comment still projects and parses.
  const withReal = `<!-- see the <style> below -->
<style>
/**
 * @component note - A note.
 */
.note {}
</style>`;

  expect(parseCssDocsFromSource(withReal, { host: "html" }).map((e) => e.name)).toEqual(["note"]);
});

test("a TSDoc comment whose prose mentions @component does not produce a false record when there are no CSS templates", () => {
  // Regression: all doc comments were kept verbatim; TSDoc prose like `@component menu` tripped the
  // parser into thinking a module was being declared.
  const src = `
/** A record definition's input. */
export interface DefineInput {
  /**
   * Build the record for prefix p: a leading /** … *\\/ cssdoc doc comment followed by the CSS
   * body — for example a doc comment tagged @component menu ahead of a rule like .p-menu {}.
   */
  css: (p: string) => string;
}
`;

  expect(parseCssDocsFromSource(src, { host: "js" })).toEqual([]);
  expect(projectCss(src, { host: "js" })).not.toContain("@component");
});

test("a TSDoc comment with @component in prose between two CSS templates is not kept", () => {
  const src = `
/** @component button - A button.\n */
const Button = styled.button\`
  .button {}
\`;

/** This is just a TS doc. For example: @component fake — this is prose, not a declaration. */
export interface Options {}

/** @component card - A card.\n */
const Card = styled.div\`
  .card {}
\`;
`;
  const records = parseCssDocsFromSource(src, { host: "js" });

  expect(records.map((e) => e.name)).toEqual(["button", "card"]);
});
