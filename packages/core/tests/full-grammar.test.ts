import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../src/configuration.ts";
import {
  escapedInlineOpenerRanges,
  markdownCodeRanges,
  markdownSyntaxRanges,
  parseDocComment,
  unescapeInlineOpeners,
} from "../src/full-grammar.ts";

test("maps Markdown syntax and code without interpreting inline-tag contents", () => {
  const text = "# Heading\n\n*emphasis* and [link](https://example.com)\n\n`code` {@link `target`}";
  const syntax = markdownSyntaxRanges(text);
  expect(syntax.map((range) => range.kind)).toEqual(["heading", "emphasis", "link"]);
  expect(text.slice(syntax[0].start, syntax[0].end)).toBe("# Heading");
  expect(markdownCodeRanges(text).map(({ start, end }) => text.slice(start, end))).toEqual([
    "`code`",
  ]);
});

test("matches multiline inline code within one prose body", () => {
  const parsed = parseDocComment(
    "/**\n * @component card\n * @remarks - Read `first\n * second` here.\n */",
  );
  const [body] = parsed.prose;
  expect(
    markdownCodeRanges(body.text).map(({ start, end }) => body.text.slice(start, end)),
  ).toEqual(["`first\nsecond`"]);
});

test("unescapes inline openers outside code in plain and Markdown modes", () => {
  const text = "\\{@link target} and `\\{@link code}`";
  expect(escapedInlineOpenerRanges(text, "markdown")).toEqual([{ start: 0, end: 1 }]);
  expect(unescapeInlineOpeners(text, "markdown")).toBe("&#123;@link target} and `\\{@link code}`");
  expect(unescapeInlineOpeners(String.raw`\{@link target}`, "plain")).toBe("{@link target}");
});

test("auto prose mode recognizes resolved Markdown references but not plain prose", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "auto" });
  const parsed = parseDocComment(
    "/** @summary - Plain text.\n * @remarks - [site][id]\n *\n * [id]: https://example.com\n */",
    configuration,
  );
  expect(parsed.prose.map(({ tag, mode }) => [tag, mode])).toEqual([
    ["summary", "plain"],
    ["remarks", "markdown"],
  ]);
});
