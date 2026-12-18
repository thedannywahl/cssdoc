import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core/lite";
import { expect, test } from "vite-plus/test";

import manifest from "../package.json" with { type: "json" };
import { tokenizeComment } from "../src/index.ts";

test("uses the consumer's CodeMirror 6 packages as peers", () => {
  expect(manifest).toMatchObject({
    peerDependencies: {
      "@codemirror/language": "^6.0.0",
      "@codemirror/state": "^6.0.0",
      "@codemirror/view": "^6.0.0",
    },
  });

  for (const name of ["@codemirror/language", "@codemirror/state", "@codemirror/view"]) {
    expect(Object.hasOwn(manifest.dependencies, name)).toBe(false);
  }
});

const label = (src: string) =>
  tokenizeComment(src).map((t) => ({ type: t.type, text: src.slice(t.from, t.to) }));

test.each(["disable", "enable", "disable-line", "disable-next-line", "expect-error"])(
  "highlights the cssdoc-%s directive and its rule names",
  (kind) => {
    const src = `/* cssdoc-${kind} missing-summary, undocumented-surface - reason @component */`;

    expect(label(src)).toEqual([
      { type: "keyword", text: `cssdoc-${kind}` },
      { type: "rule", text: "missing-summary" },
      { type: "rule", text: "undocumented-surface" },
    ]);
  },
);

test("handles multiline and unscoped directives without highlighting prose", () => {
  expect(label("/*\ncssdoc-enable\nmissing-summary, undocumented-surface\n- reason\n*/")).toEqual([
    { type: "keyword", text: "cssdoc-enable" },
    { type: "rule", text: "missing-summary" },
    { type: "rule", text: "undocumented-surface" },
  ]);
  expect(label("/* cssdoc-disable */")).toEqual([{ type: "keyword", text: "cssdoc-disable" }]);
  expect(label("/* prose cssdoc-disable missing-summary */")).toEqual([]);
  expect(label("/* cssdoc-enabled missing-summary */")).toEqual([]);
});

test("highlights scoped tag names separately from the rule and reason", () => {
  const text = "/* cssdoc-disable undocumented-surface(@modifier, part) - generated */";

  expect(label(text)).toEqual([
    { type: "keyword", text: "cssdoc-disable" },
    { type: "rule", text: "undocumented-surface" },
    { type: "tag", text: "@modifier" },
    { type: "tag", text: "part" },
  ]);
});

test("keeps doc-comment highlights when a separate directive is present", () => {
  const text = "/* cssdoc-disable missing-summary - generated */\n/** @component card - Card. */";

  expect(label(text)).toContainEqual({ type: "keyword", text: "cssdoc-disable" });
  expect(label(text)).toContainEqual({ type: "tag", text: "@component" });
  expect(label(text)).toContainEqual({ type: "record", text: "card" });
});

test("does not highlight directive reason prose as a doc-comment property", () => {
  const text = "/* cssdoc-disable missing-summary - mentions --internal-token */";

  expect(label(text)).not.toContainEqual({ type: "property", text: "--internal-token" });
});

test("does not highlight tags in ordinary CSS comments", () => {
  expect(label("/* @component card; see @media print and --color */")).toEqual([]);
  expect(label("/** @component card */")).toContainEqual({ type: "tag", text: "@component" });
});

test("categorizes cssdoc doc-comment tags", () => {
  const src =
    "@component tabs\n@part .list\n@slot label\n@property --tabs-gap\n@modifier -x\n@remarks a11y - ok";
  const toks = label(src);

  expect(toks).toContainEqual({ type: "tag", text: "@component" });
  expect(toks).toContainEqual({ type: "record", text: "tabs" });
  expect(toks).toContainEqual({ type: "tag", text: "@part" });
  expect(toks).toContainEqual({ type: "part", text: ".list" });
  expect(toks).toContainEqual({ type: "part", text: "label" });
  expect(toks).toContainEqual({ type: "tag", text: "@property" });
  expect(toks).toContainEqual({ type: "property", text: "--tabs-gap" });
  expect(toks).toContainEqual({ type: "modifier", text: "-x" });
  expect(toks).toContainEqual({ type: "tag", text: "@remarks" });
});

test("uses configured block boundaries and doesn't mark fenced tags as active", () => {
  const config = new CssDocConfiguration();
  config.addTagDefinition(new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }));
  config.setSupportForTag(config.tryGetTagDefinition("deprecated")!, false);
  const src = [
    "/**",
    " * @custom - Text",
    " * @deprecated - Disabled",
    " * @example -",
    " * ```css",
    " * @component hidden",
    " * {@link missing} --hidden-token",
    " * ```",
    " */",
  ].join("\r\n");
  const tags = tokenizeComment(src, config)
    .filter((token) => token.type === "tag")
    .map((token) => src.slice(token.from, token.to));

  expect(tags).toEqual(["@custom", "@example"]);
  expect(
    tokenizeComment(src, config).some((token) =>
      src.slice(token.from, token.to).includes("missing"),
    ),
  ).toBe(false);
  expect(
    tokenizeComment(src, config).some(
      (token) => src.slice(token.from, token.to) === "--hidden-token",
    ),
  ).toBe(false);
});

test("fences on an example header leave the block tag visible and hide incomplete code", () => {
  const src = "/** @example - ```css\n * {@link hidden}\n * @component hidden";

  expect(label(src).filter((token) => token.type === "tag")).toEqual([
    { type: "tag", text: "@example" },
  ]);
});

test("keeps structure highlighting inside nested CSS at-rules", () => {
  const src = [
    "/**",
    " * @structure",
    " * @scope (.card) {",
    " *   .card { .label {} }",
    " * }",
    " * @remarks - Card.",
    " */",
  ].join("\n");
  const tokens = label(src);

  expect(tokens).toContainEqual({ type: "part", text: ".label" });
  expect(tokens).toContainEqual({ type: "tag", text: "@remarks" });
});

test("highlights @selector but not the removed @class tag", () => {
  expect(label("@selector .chosen")).toContainEqual({ type: "tag", text: "@selector" });
  expect(label("@selector .chosen")).toContainEqual({ type: "part", text: ".chosen" });
  expect(label("@class .ignored")).toEqual([]);
});

test("does not highlight a removed record tag", () => {
  expect(label("@layout shell")).toEqual([]);
});

test("highlights a dotted @component name as one qualified record token", () => {
  const toks = label("@component menu.item\n@memberOf menu");

  expect(toks).toContainEqual({ type: "record", text: "menu.item" });
});

test.each(["memberOf", "member"])("highlights @%s names and restriction metadata", (tag) => {
  expect(label(`@${tag} side-nav-bar {@restricted}`)).toEqual([
    { type: "tag", text: `@${tag}` },
    { type: "record", text: "side-nav-bar" },
    { type: "punct", text: "{" },
    { type: "tag", text: "@restricted" },
    { type: "punct", text: "}" },
  ]);
  expect(label(`@${tag} panel`)).toEqual([
    { type: "tag", text: `@${tag}` },
    { type: "record", text: "panel" },
  ]);
});

test("does not highlight private in prose or the removed @members tag", () => {
  expect(label("private")).toEqual([]);
  expect(label("@members tab, panel")).toEqual([]);
});

test("splits an inline {@link …} into punctuation, tag, and link text", () => {
  const toks = label("see {@link -orientation-vertical}");

  expect(toks).toContainEqual({ type: "punct", text: "{" });
  expect(toks).toContainEqual({ type: "tag", text: "@link" });
  expect(toks).toContainEqual({ type: "link", text: "-orientation-vertical" });
  expect(toks).toContainEqual({ type: "punct", text: "}" });
});

test("uses prose-aware inline highlights instead of lexical matches inside Markdown code", () => {
  const src =
    "/** @remarks - 😀 {@link button} `{@link hidden}` \\{@link escaped}\n *\n *     {@link indented}\n */";
  const tokens = label(src);

  expect(tokens.filter((token) => token.type === "tag")).toEqual([
    { type: "tag", text: "@remarks" },
    { type: "tag", text: "@link" },
  ]);
  expect(tokens).toContainEqual({ type: "link", text: "button" });
});

test("adapts shared header and divider spans without overlapping tokens", () => {
  const src = '/** @part [data-slot="action"] {@private} - Action. */';
  const tokens = tokenizeComment(src);

  expect(tokens).toContainEqual(
    expect.objectContaining({ type: "punct", from: src.indexOf(" - ") + 1 }),
  );
  expect(tokens).toContainEqual(
    expect.objectContaining({ type: "tag", from: src.indexOf("@private") }),
  );

  const ordered = tokens.toSorted((a, b) => a.from - b.from);

  expect(ordered.every((token, i) => i === 0 || ordered[i - 1].to <= token.from)).toBe(true);
});

test("adapts undivided and list-valued header arguments with exact source spans", () => {
  const src = [
    "/**",
    " * @stage beta",
    " * @group Form Controls",
    " * @layer components, theme",
    " * @element button, input {@profile phrasing} — Elements.",
    " */",
  ].join("\n");

  expect(label(src)).toEqual([
    { type: "tag", text: "@stage" },
    { type: "keyword", text: "beta" },
    { type: "tag", text: "@group" },
    { type: "keyword", text: "Form Controls" },
    { type: "tag", text: "@layer" },
    { type: "keyword", text: "components, theme" },
    { type: "tag", text: "@element" },
    { type: "keyword", text: "button, input" },
    { type: "punct", text: "{" },
    { type: "tag", text: "@profile" },
    { type: "keyword", text: "phrasing" },
    { type: "punct", text: "}" },
    { type: "punct", text: "—" },
  ]);
});

test("adapts shared Markdown spans without coloring inline tags as Markdown", () => {
  const src = "/** @remarks - **bold {@link button}** */";
  const tokens = tokenizeComment(src);

  expect(tokens.some((token) => token.type === "markdown-strong")).toBe(true);
  expect(tokens.some((token) => src.slice(token.from, token.to) === "@link")).toBe(true);

  const ordered = tokens.toSorted((a, b) => a.from - b.from);

  expect(ordered.every((token, i) => i === 0 || ordered[i - 1].to <= token.from)).toBe(true);
});

test("classifies Markdown constructs and nested at-rules", () => {
  const src = [
    "/**",
    " * @remarks -",
    " * # Heading",
    " * *emphasis* and [link](https://example.com)",
    " *",
    " * @structure",
    " * @media (min-width: 20px) { .card {} }",
    " */",
  ].join("\n");
  const tokens = label(src);

  expect(tokens.some((token) => token.type === "markdown-heading")).toBe(true);
  expect(tokens.some((token) => token.type === "markdown-emphasis")).toBe(true);
  expect(tokens.some((token) => token.type === "markdown-link")).toBe(true);
  expect(tokens).toContainEqual({ type: "tag", text: "@media" });
});

test("classifies header arguments that are not simple lexical tokens", () => {
  const src = [
    "/**",
    " * @component menu.item - Menu item.",
    " * @modifier [aria-busy] - Busy.",
    " * @property --card-gap - Gap.",
    " * @example demo, docs - Example.",
    " */",
  ].join("\n");
  const tokens = label(src);

  expect(tokens).toContainEqual({ type: "record", text: "menu.item" });
  expect(
    tokens.some((token) => token.type === "modifier" && token.text.includes("[aria-busy]")),
  ).toBe(true);
  expect(tokens).toContainEqual({ type: "property", text: "--card-gap" });
  expect(tokens.some((token) => token.type === "keyword" && token.text.includes("demo"))).toBe(
    true,
  );
});

test("lightly highlights an @structure body — class selectors and braces, nothing else", () => {
  const toks = label("@structure Caption.\n.tabs {\n  .list:has(.tab) {}\n}\n@remarks a11y - ok");

  // The parts (class selectors) light up, including one inside :has().
  expect(toks).toContainEqual({ type: "part", text: ".tabs" });
  expect(toks).toContainEqual({ type: "part", text: ".list" });
  expect(toks).toContainEqual({ type: "part", text: ".tab" });
  // Braces read as punctuation.
  expect(toks.filter((t) => t.type === "punct" && t.text === "{")).toHaveLength(2);
  // The region stops at the next tag, which isn't swallowed.
  expect(toks).toContainEqual({ type: "tag", text: "@remarks" });
  // The pseudo-class itself stays plain (no CSS grammar): `:has` isn't tokenized.
  expect(toks.some((t) => t.text.includes("has"))).toBe(false);
});

test("highlights a bare custom property", () => {
  expect(label("uses --tabs-gap internally")).toContainEqual({
    type: "property",
    text: "--tabs-gap",
  });
});

test("highlights @annotation and @ref payload", () => {
  const src = "@annotation 1 - Focus ring\n@ref 1.";
  const toks = label(src);

  expect(toks).toContainEqual({ type: "tag", text: "@annotation" });
  expect(toks).toContainEqual({ type: "tag", text: "@ref" });
  expect(toks).toContainEqual({ type: "ref", text: "1." });
});

test("highlights named @ref subjects and their divider", () => {
  const src = "/** @ref badge.icon-1 - badge.icon-1 is prose too. */";
  const toks = label(src);

  expect(toks).toContainEqual({ type: "tag", text: "@ref" });
  expect(toks).toContainEqual({ type: "ref", text: "badge.icon-1" });
  expect(toks).toContainEqual({ type: "punct", text: "-" });
});

test("keeps following tags active after incomplete header metadata", () => {
  const src = [
    "/**",
    " * @modifier .button--busy {@interaction",
    " * @component sample",
    " */",
  ].join("\n");

  expect(label(src)).toContainEqual({ type: "tag", text: "@component" });
});

test.each([
  '@part [data-slot="body',
  "@pseudo body::",
  "@cssstate body:state(",
  '@cssstate body[aria-expanded="',
  '@modifier body[data-size="',
])("retains a following tag after incomplete %s", (header) => {
  const src = ["/**", ` * ${header}`, " * @component sample", " */"].join("\n");

  expect(label(src)).toContainEqual({ type: "tag", text: "@component" });
});
