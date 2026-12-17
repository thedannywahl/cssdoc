import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test } from "vite-plus/test";

import { CssDocLanguageService } from "../src/service.ts";
import { offsetAt, positionMapper, rangeOf } from "../src/service/position.ts";

test("position and offset conversion agree on mixed line endings", () => {
  const text = "one\rtwo\r\nthree\nfour";
  for (const offset of [0, 4, 9, 15, text.length]) {
    expect(offsetAt(text, rangeOf(text, offset, offset).start)).toBe(offset);
  }
});

test("reusable position mapping agrees at every mixed-line-ending offset", () => {
  const text = "one\rtwo\r\nthree\nfour\r\n";
  const position = positionMapper(text);
  for (let offset = 0; offset <= text.length; offset++) {
    expect(position(offset)).toEqual(rangeOf(text, offset, offset).start);
  }
});

test("semanticTokens: extracts doc comment tags as tokens", () => {
  const docCss = `
/**
 * @component button - A button component.
 * @deprecated Use btn-v2 instead.
 * @modifier -primary
 * @property --btn-color
 */
.button { }`;

  const svc = new CssDocLanguageService(createIndex(docCss));
  const tokens = svc.semanticTokens(docCss);

  // Should find tokens for @-tags in the doc comment
  expect(tokens.length).toBeGreaterThan(0);

  // Tokens should have required fields
  for (const token of tokens) {
    expect(token.line).toBeTypeOf("number");
    expect(token.startCharacter).toBeTypeOf("number");
    expect(token.length).toBeTypeOf("number");
    expect(token.tokenType).toBeTypeOf("number");
    expect(token.tokenModifiers).toBeTypeOf("number");
  }

  // Find a decorator token (for @-prefixed tags)
  const decoratorToken = tokens.find((t) => t.tokenType === 4); // 4 = decorator

  expect(decoratorToken).toBeDefined();
});

test("semantic tokens ignore comment-like text in CSS strings", () => {
  const text = '.a { content: "/** @component fake */"; }\n/** @component real */ .real {}';
  const lines = text.split("\n");
  const service = new CssDocLanguageService(createIndex(""));
  const tags = service
    .semanticTokens(text)
    .filter((token) => token.tokenType === 4)
    .map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    );

  expect(tags).toEqual(["@component"]);
});

test("semantic tokens for the same documented tags stay stable across files and edits", () => {
  const text = `/** @component segmented-control {@private} - Description.
 * @remarks a11y - Text.
 * @cssstate :disabled — Text.
 * @part .viewport — Clips. {@link foo}
 * @remarks - Mention @component inside prose.
 */ .segmented-control {}`;
  const service = new CssDocLanguageService(createIndex(""));
  const tokens = (fileName: string) => service.semanticTokens(text, fileName);
  const first = tokens("/first.css");

  service.semanticTokens("/** @component edited */ .edited {}", "/first.css");

  expect(tokens("/second.css")).toEqual(first);
  expect(tokens("/first.css")).toEqual(first);

  const lines = text.split("\n");
  const decorators = first
    .filter(({ tokenType }) => tokenType === 4)
    .map(({ line, startCharacter, length }) =>
      lines[line].slice(startCharacter, startCharacter + length),
    );

  expect(decorators.filter((tag) => tag === "@component")).toHaveLength(1);
});

test("semantic tokens highlight directives in embedded CSS but not strings or host markup", () => {
  const text = [
    "<p>/* cssdoc-disable outside */</p>",
    "<style>",
    '.x { content: "/* cssdoc-disable fake */"; }',
    "/* cssdoc-disable-line missing-summary - reason */",
    "</style>",
  ].join("\r\n");
  const lines = text.split("\r\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text, "/example.html");

  expect(
    tokens.map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    ),
  ).toEqual(["cssdoc-disable-line", "missing-summary"]);
});

test.each([
  [
    "vue",
    "<script>/** @component script */</script>\n<style>/** @component card */ .card {}</style>",
  ],
  ["typescript", "const styles = css`/** @component card */ .card {}`;\n/** @component script */"],
])("semantic tokens project untitled %s documents", (languageId, text) => {
  const svc = new CssDocLanguageService(createIndex(""));
  const lines = text.split("\n");
  const values = svc
    .semanticTokens(text, undefined, languageId)
    .map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    );

  expect(values).toContain("card");
  expect(values).not.toContain("script");
});

test.each([
  ["modifier", "body.-compact", 2],
  ["pseudo", "body::before", 0],
  ["cssstate", "body:disabled", 0],
])(
  "semantic tokens map qualified part %s subjects to embedded host offsets",
  (tag, subject, modifiers) => {
    const text = `const icon = "😀"; const styles = css\`/** @${tag} ${subject} - Description. */\`;`;
    const service = new CssDocLanguageService(createIndex(""));

    expect(service.semanticTokens(text, "/example.ts")).toContainEqual({
      line: 0,
      startCharacter: text.indexOf(subject),
      length: subject.length,
      tokenType: 1,
      tokenModifiers: modifiers,
    });
  },
);

test("semantic tokens separate directive rules and scoped tags across lines", () => {
  const text = "/* cssdoc-disable undocumented-surface(@modifier,\n part) - generated */";
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text);

  expect(
    tokens.map((token) => ({
      text: lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
      type: token.tokenType,
    })),
  ).toEqual([
    { text: "cssdoc-disable", type: 0 },
    { text: "undocumented-surface", type: 1 },
    { text: "@modifier", type: 4 },
    { text: "part", type: 4 },
  ]);
});

test("semantic tokens never cross lines for malformed directive scopes", () => {
  const text = "/* cssdoc-disable empty-prose(summary\nremarks) */";
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  for (const token of svc.semanticTokens(text)) {
    expect(token.startCharacter + token.length).toBeLessThanOrEqual(lines[token.line].length);
  }
});

test("semantic tokens include structure selectors and nested CSS at-rules", () => {
  const text = "/** @structure\n * @scope (.card) {\n * .card { .label {} }\n * }\n */";
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text);
  const values = tokens.map((token) =>
    lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
  );

  expect(values).toContain("@scope");
  expect(values).toContain(".label");
  expect(values).toContain("{");
});

test("semantic tokens distinguish multiline structure at-rules from later undivided doc tags", () => {
  const text = [
    "/**",
    " * @structure",
    " * @media (",
    " *   min-width: 20rem",
    " * )",
    " * {",
    " *   .card { .label {} }",
    " * }",
    " * @media (min-width: 20rem)",
    " * @component actual",
    " */",
  ].join("\n");
  const lines = text.split("\n");
  const service = new CssDocLanguageService(createIndex(""));
  const values = service.semanticTokens(text).map((token) => ({
    line: token.line,
    text: lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    type: token.tokenType,
  }));

  expect(values).toEqual(
    expect.arrayContaining([
      { line: 2, text: "@media", type: 4 },
      { line: 5, text: "{", type: 0 },
      { line: 6, text: ".label", type: 1 },
      { line: 8, text: "@media", type: 4 },
      { line: 9, text: "@component", type: 4 },
    ]),
  );
});

test("semantic tokens use line-relative UTF-16 positions in multiline and inline comments", () => {
  const text = `/**\n * @component button - Click me\n */\n.💫 {} /** @deprecated Old */`;
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokenText = svc.semanticTokens(text).map((token) => ({
    line: token.line,
    text: lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
  }));

  expect(tokenText.map((token) => ({ line: token.line, text: token.text.trim() }))).toEqual(
    expect.arrayContaining([
      { line: 1, text: "@component" },
      { line: 1, text: "button" },
      { line: 3, text: "@deprecated" },
    ]),
  );
  expect(tokenText.map((token) => token.text)).not.toContain("Click me");
  expect(tokenText.map((token) => token.text)).toContain("Old");
});

test("semantic tokens follow configured block ownership in embedded CSS and incomplete fences", () => {
  const config = new CssDocConfiguration();
  config.addTagDefinition(new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }));
  config.setSupportForTag(config.tryGetTagDefinition("deprecated")!, false);
  const idx = createIndex("");
  const svc = new CssDocLanguageService(idx);
  svc.setScopes([
    {
      dir: "/app",
      index: idx,
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
      configuration: config,
    },
  ]);
  const text = [
    "<p>/** @component outside */</p>",
    "<style>😀 /**",
    " * @custom - Text",
    " * @deprecated - Disabled",
    " * @mystery - Unknown",
    " * @example -",
    " * ```css",
    " * @component hidden",
    " */",
    "</style>",
  ].join("\r\n");
  const lines = text.split("\r\n");
  const tags = svc
    .semanticTokens(text, "/app/example.html")
    .filter((token) => token.tokenType === 4)
    .map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    );

  expect(tags).toEqual(["@custom", "@example"]);

  const incomplete = "/** @component button\n * @example -\n * ```\n * @remarks hidden";

  expect(svc.semanticTokens(incomplete).filter((token) => token.tokenType === 4)).toHaveLength(2);
});

test("semantic tokens highlight inline tags without overlaps or Markdown code", () => {
  const text = [
    "/**",
    " * @remarks - 😀 {@link button | Action} `{@link hidden}` \\{@link escaped}",
    " *",
    " *     {@link indented}",
    " */",
  ].join("\r\n");
  const lines = text.split("\r\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc
    .semanticTokens(text)
    .toSorted((a, b) => a.line - b.line || a.startCharacter - b.startCharacter);

  expect(
    tokens
      .filter((token) => token.tokenType === 4)
      .map((token) =>
        lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
      ),
  ).toEqual(["@remarks", "@link"]);
  expect(
    tokens.map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    ),
  ).toContain("button | Action");
  expect(
    tokens.every(
      (token, i) =>
        i === 0 ||
        tokens[i - 1].line !== token.line ||
        tokens[i - 1].startCharacter + tokens[i - 1].length <= token.startCharacter,
    ),
  ).toBe(true);
});

test("semantic tokens include shared header arguments and dividers without overlaps", () => {
  const text = "/** @component 😀button {@private} - Internal. */";
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text).toSorted((a, b) => a.startCharacter - b.startCharacter);

  expect(
    tokens.map((token) => text.slice(token.startCharacter, token.startCharacter + token.length)),
  ).toContain("😀button");
  expect(
    tokens.map((token) => text.slice(token.startCharacter, token.startCharacter + token.length)),
  ).toContain("-");
  expect(
    tokens.map((token) => text.slice(token.startCharacter, token.startCharacter + token.length)),
  ).toContain("@private");
  expect(
    tokens.every(
      (token, i) =>
        i === 0 || tokens[i - 1].startCharacter + tokens[i - 1].length <= token.startCharacter,
    ),
  ).toBe(true);
});

test("semantic tokens retain later block tags after incomplete header metadata", () => {
  const text = [
    "/**",
    " * @modifier .button--busy {@interaction",
    " * @component sample",
    " */",
  ].join("\n");
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tags = svc
    .semanticTokens(text)
    .filter((token) => token.tokenType === 4)
    .map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    );

  expect(tags).toContain("@component");
});

test.each([
  '@part [data-slot="body',
  "@pseudo body::",
  "@cssstate body:state(",
  '@cssstate body[aria-expanded="',
  '@modifier body[data-size="',
])("semantic tokens retain a following tag after incomplete %s", (header) => {
  const text = ["/**", ` * ${header}`, " * @component sample", " */"].join("\n");
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tags = svc
    .semanticTokens(text)
    .filter((token) => token.tokenType === 4)
    .map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    );

  expect(tags).toContain("@component");
});

test("semantic tokens retain named @ref subjects and their divider", () => {
  const text = "/** @ref badge.icon-1 - badge.icon-1 is prose too. */";
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text).toSorted((a, b) => a.startCharacter - b.startCharacter);

  expect(
    tokens.map((token) => ({
      text: text.slice(token.startCharacter, token.startCharacter + token.length),
      type: token.tokenType,
    })),
  ).toEqual([
    { text: "@ref", type: 4 },
    { text: "badge.icon-1", type: 1 },
    { text: "-", type: 0 },
  ]);
});

test("semantic tokens distinguish list arguments, header metadata, and dividers", () => {
  const text = "/** @element button, input {@profile phrasing} — Elements. */";
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text).toSorted((a, b) => a.startCharacter - b.startCharacter);

  expect(
    tokens.map((token) => ({
      text: text.slice(token.startCharacter, token.startCharacter + token.length),
      type: token.tokenType,
    })),
  ).toEqual([
    { text: "@element", type: 4 },
    { text: "button, input", type: 1 },
    { text: "{", type: 0 },
    { text: "@profile", type: 4 },
    { text: "phrasing", type: 1 },
    { text: "}", type: 0 },
    { text: "—", type: 0 },
  ]);
});

test("semantic tokens retain undivided and multi-value header argument spans", () => {
  const text = [
    "/**",
    " * @stage beta",
    " * @group Form Controls",
    " * @layer components, theme",
    " * @container (width > 1px) — Query.",
    " */",
  ].join("\n");
  const service = new CssDocLanguageService(createIndex(""));
  const lines = text.split("\n");
  const tokens = service
    .semanticTokens(text)
    .toSorted(
      (left, right) => left.line - right.line || left.startCharacter - right.startCharacter,
    );

  expect(
    tokens.map((token) => ({
      text: lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
      type: token.tokenType,
    })),
  ).toEqual([
    { text: "@stage", type: 4 },
    { text: "beta", type: 1 },
    { text: "@group", type: 4 },
    { text: "Form Controls", type: 1 },
    { text: "@layer", type: 4 },
    { text: "components, theme", type: 1 },
    { text: "@container", type: 4 },
    { text: "(width > 1px)", type: 1 },
    { text: "—", type: 0 },
  ]);
});

test("semantic tokens expose shared Markdown spans without overlapping inline tags", () => {
  const text = "/** @remarks - **bold {@link button}** */";
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text).toSorted((a, b) => a.startCharacter - b.startCharacter);

  expect(
    tokens.some(
      (token) =>
        token.tokenType === 3 &&
        text.slice(token.startCharacter, token.startCharacter + token.length).includes("bold"),
    ),
  ).toBe(true);
  expect(
    tokens.every(
      (token, i) =>
        i === 0 || tokens[i - 1].startCharacter + tokens[i - 1].length <= token.startCharacter,
    ),
  ).toBe(true);
});

test("semanticTokens: returns empty array for CSS without doc comments", () => {
  const simpleCss = `.button { color: red; }`;
  const svc = new CssDocLanguageService(createIndex(simpleCss));
  const tokens = svc.semanticTokens(simpleCss);

  // No doc comments = no semantic tokens
  expect(tokens).toEqual([]);
});
