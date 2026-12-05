import { expect, test } from "vite-plus/test";

import { CssDocConfiguration, CssDocTagDefinition } from "../src/configuration.ts";
import {
  escapedInlineOpenerRanges,
  markdownCodeRanges,
  markdownSyntaxRanges,
  parseDocComment,
  parseDocCommentProse,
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
    "/** @component card - Plain text.\n * @remarks - [site][id]\n *\n * [id]: https://example.com\n */",
    configuration,
  );

  expect(parsed.prose.map(({ tag, mode }) => [tag, mode])).toEqual([
    ["component", "plain"],
    ["remarks", "markdown"],
  ]);
});

test("record-header summaries use configured full-core prose modes", () => {
  const source = "/** @component card - **Bold** 😀\n */";
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "auto" });
  const full = parseDocComment(source, configuration);

  expect(full.summary).toBe("**Bold** 😀");
  expect(full.prose[0]).toMatchObject({ field: "summary", mode: "markdown" });
  expect(source.slice(full.prose[0].span.start, full.prose[0].span.end)).toBe(full.summary);
});

test("remark prose records whether its configured kind is enabled", () => {
  const configuration = new CssDocConfiguration();
  configuration.setRemarksSettings({
    kinds: {
      guide: { enabled: true },
      usage: { enabled: false },
    },
  });
  const parsed = parseDocComment(
    `/** @component card
 * @remarks troubleshooting - Unknown kind.
 * @remarks usage - Disabled kind.
 * @remarks guide - Enabled kind.
 */`,
    configuration,
  );

  expect(
    parsed.prose
      .filter((body) => body.tag === "remarks")
      .map(({ remarkKind, enabled }) => [remarkKind, enabled]),
  ).toEqual([
    ["troubleshooting", false],
    ["usage", false],
    ["guide", true],
  ]);
});

test.each(["plain", "markdown", "auto"] as const)(
  "prose-only parsing agrees with full parsing in %s mode",
  (mode) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode, remarkKinds: { usage: "markdown" } });
    configuration.addTagDefinition(
      new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }),
    );
    configuration.setSupportForTag(configuration.tryGetTagDefinition("deprecated")!, false);
    const source = `/** @component card
 * @deprecated - Disabled.
 * @custom - Custom.
 * @remarks usage - **Bold** 😀
 * @example docs {@private} -
 * \`\`\`css
 * @remarks - code
 */`;
    const full = parseDocComment(source, configuration);
    const prose = parseDocCommentProse(source, configuration);

    expect(prose.blocks).toEqual(full.blocks);
    expect(prose.prose).toEqual(full.prose.map(({ field: _field, ...body }) => body));
    expect(prose.prose.map((body) => body.tag)).toEqual(["custom", "remarks", "example"]);
    expect(prose.prose[1].mode).toBe("markdown");
    expect(prose.prose[2]).toMatchObject({ exampleIndex: 0, private: true });
  },
);
