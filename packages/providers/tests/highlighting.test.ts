import { CssDocConfiguration, CssDocTagDefinition } from "@cssdoc/core/lite";
import { CSSDOC_TAGS } from "@cssdoc/spec";
import { expect, test } from "vite-plus/test";

import { highlightDocComment, highlightDocComments } from "../src/highlighting.ts";

test("classifies reported tag examples and leaves tag mentions in prose alone", () => {
  const source = `/**
 * @component segmented-control {@private} - Description.
 * @remarks a11y - Text.
 * @cssstate :disabled — Text.
 * @part .viewport — Clips.
 * @part .overflow-end {@deprecated} — Text. {@link foo}
 * @remarks - Mention @component inside prose.
 */`;

  expect(
    highlightDocComment(source).map(({ role, start, end }) => [role, source.slice(start, end)]),
  ).toEqual([
    ["blockTag", "@component"],
    ["argument", "segmented-control"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@private"],
    ["inlinePunctuation", "}"],
    ["divider", "-"],
    ["blockTag", "@remarks"],
    ["argument", "a11y"],
    ["divider", "-"],
    ["blockTag", "@cssstate"],
    ["argument", ":disabled"],
    ["divider", "—"],
    ["blockTag", "@part"],
    ["argument", ".viewport"],
    ["divider", "—"],
    ["blockTag", "@part"],
    ["argument", ".overflow-end"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@deprecated"],
    ["inlinePunctuation", "}"],
    ["divider", "—"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@link"],
    ["inlineContent", "foo"],
    ["inlinePunctuation", "}"],
    ["blockTag", "@remarks"],
    ["divider", "-"],
  ]);
});

test("highlights undivided subjects and header-only metadata without overlap", () => {
  const source = "/** @memberOf panel {@restricted} */";
  const spans = highlightDocComment(source);

  expect(spans.map(({ role, start, end }) => [role, source.slice(start, end)])).toEqual([
    ["blockTag", "@memberOf"],
    ["argument", "panel"],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@restricted"],
    ["inlinePunctuation", "}"],
  ]);
  expect(spans.every((span, i) => i === 0 || spans[i - 1].end <= span.start)).toBe(true);
});

test("does not highlight empty structure content or prose as selectors", () => {
  const source = "/** @remarks - .example { color: red }\n * @structure\n */";
  const spans = highlightDocComment(source);

  expect(spans.filter((span) => span.role === "structureSelector")).toEqual([]);
});

const HEADER_ARGUMENT_CASES: ReadonlyArray<{
  header: string;
  args: readonly string[];
  divider?: string;
}> = [
  { header: "@component card - Component.", args: ["card"], divider: "-" },
  { header: "@name card", args: ["card"] },
  { header: "@utility helper - Utility.", args: ["helper"], divider: "-" },
  { header: "@declaration --color - Color.", args: ["--color"], divider: "-" },
  { header: '@selector [data-theme="night"]', args: ['[data-theme="night"]'] },
  {
    header: String.raw`@selector .foo\:bar - Escaped selector.`,
    args: [String.raw`.foo\:bar`],
    divider: "-",
  },
  { header: "@stage beta", args: ["beta"] },
  { header: "@remarks a11y - Guidance.", args: ["a11y"], divider: "-" },
  { header: "@deprecated legacy", args: ["legacy"] },
  { header: "@example docs, demo - Example.", args: ["docs, demo"], divider: "-" },
  { header: "@since 1.1", args: ["1.1"] },
  { header: "@group Form Controls", args: ["Form Controls"] },
  { header: "@annotation keyboard - Keyboard guidance.", args: ["keyboard"], divider: "-" },
  { header: "@ref 1.", args: ["1."] },
  {
    header: "@ref badge.icon-1 - badge.icon-1 is prose too.",
    args: ["badge.icon-1"],
    divider: "-",
  },
  {
    header: "@modifier .button--busy {@interaction} — Busy.",
    args: [".button--busy"],
    divider: "—",
  },
  { header: "@modifier body.-compact - Compact.", args: ["body.-compact"], divider: "-" },
  {
    header: '@modifier body[data-size="extra large"] - Large.',
    args: ['body[data-size="extra large"]'],
    divider: "-",
  },
  {
    header: "@affects modifier(.button--busy) -> button - Affects the button.",
    args: ["modifier(.button--busy) -> button"],
    divider: "-",
  },
  {
    header: '@part [data-slot="action"] {@as action} - Action.',
    args: ['[data-slot="action"]'],
    divider: "-",
  },
  { header: "@csspart header", args: ["header"] },
  {
    header: '@property --color {@syntax "<color>"} - Color.',
    args: ["--color"],
    divider: "-",
  },
  { header: '@cssstate [aria-sort="ascending"]', args: ['[aria-sort="ascending"]'] },
  { header: "@cssstate body:disabled - Disabled.", args: ["body:disabled"], divider: "-" },
  { header: '@cssstate body[aria-expanded="true"]', args: ['body[aria-expanded="true"]'] },
  { header: "@cssstate body:state(active)", args: ["body:state(active)"] },
  { header: "@pseudo ::before", args: ["::before"] },
  { header: "@pseudo body::before {@as decoration} - Icon.", args: ["body::before"], divider: "-" },
  { header: '@pseudo [data-slot="body"]::after', args: ['[data-slot="body"]::after'] },
  { header: "@wrapper .button-wrapper", args: [".button-wrapper"] },
  { header: "@slot actions", args: ["actions"] },
  { header: "@token --color, --space", args: ["--color, --space"] },
  { header: "@function --theme", args: ["--theme"] },
  { header: "@keyframes fade", args: ["fade"] },
  { header: "@layer components, theme", args: ["components, theme"] },
  { header: "@scope (.card) to (.page)", args: ["(.card) to (.page)"] },
  { header: "@container (width > 1px)", args: ["(width > 1px)"] },
  { header: "@supports (display: grid)", args: ["(display: grid)"] },
  { header: "@media (width > 1px)", args: ["(width > 1px)"] },
  {
    header: "@element button, input {@profile phrasing} - Elements.",
    args: ["button, input"],
    divider: "-",
  },
  { header: "@related other", args: ["other"] },
  { header: "@extends base", args: ["base"] },
  { header: "@memberOf parent {@restricted}", args: ["parent"] },
  { header: "@member side-nav, toolbar {@restricted}", args: ["side-nav, toolbar"] },
];

const NO_ARGUMENT_TAGS = [
  "readonly",
  "global",
  "preventExtensions",
  "sealed",
  "frozen",
  "structure",
];

test("covers every standard non-inline tag in the provider header role matrix", () => {
  const tags = HEADER_ARGUMENT_CASES.map(({ header }) => header.split(" ")[0].slice(1));
  const expected = CSSDOC_TAGS.filter(({ kind }) => kind !== "inline").map(({ name }) => name);

  expect([...new Set([...tags, ...NO_ARGUMENT_TAGS])].toSorted()).toEqual(expected.toSorted());
});

test.each(HEADER_ARGUMENT_CASES)(
  "highlights the complete header argument for $header",
  ({ header, args, divider }) => {
    const source = `/** ${header} */`;
    const spans = highlightDocComment(source);
    const expectedArguments = args.map((argument) => {
      const start = source.indexOf(argument, source.indexOf(" ") + 1);
      return { start, end: start + argument.length };
    });
    const dividerStart =
      divider === undefined
        ? -1
        : source.indexOf(` ${divider} `, expectedArguments.at(-1)?.end ?? 0) + 1;

    expect(
      spans.filter((span) => span.role === "argument").map(({ start, end }) => ({ start, end })),
    ).toEqual(expectedArguments);
    expect(
      spans.filter((span) => span.role === "divider").map(({ start, end }) => ({ start, end })),
    ).toEqual(
      divider === undefined ? [] : [{ start: dividerStart, end: dividerStart + divider.length }],
    );
    expect(spans.every((span, index) => index === 0 || spans[index - 1].end <= span.start)).toBe(
      true,
    );
  },
);

test.each(NO_ARGUMENT_TAGS)("does not invent a header argument for @%s", (tag) => {
  const source = `/** @${tag} */`;
  const spans = highlightDocComment(source);

  expect(spans.filter((span) => span.role === "argument")).toEqual([]);
});

test("does not invent a header argument for an incomplete @ref", () => {
  const spans = highlightDocComment("/** @ref */");

  expect(spans.filter((span) => span.role === "argument")).toEqual([]);
});

test("handles following tags after incomplete built-in headers", () => {
  for (const { name } of CSSDOC_TAGS.filter((tag) => tag.kind !== "inline")) {
    const header = name === "structure" ? "@structure\n * .card { [data-open" : `@${name} {@`;
    const source = ["/**", ` * ${header}`, " * @component sample", " */"].join("\n");
    const next = source.indexOf("@component sample");

    expect({
      name,
      recovered: highlightDocComment(source).some(
        ({ role, start, end }) =>
          role === "blockTag" && start === next && source.slice(start, end) === "@component",
      ),
    }).toEqual({ name, recovered: name !== "structure" });
  }
});

test("highlights explicitly typed header values but not body-placed values", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "enum", values: ["low", "high"] },
      },
    }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "payload",
      syntaxKind: "block",
      customBlock: {
        identity: "example/payload",
        revision: 1,
        placement: "body",
        value: { kind: "string" },
      },
    }),
  );
  const header = "/** @priority high */";
  const body = "/** @payload - high */";

  expect(
    highlightDocComment(header, configuration)
      .filter((span) => span.role === "argument")
      .map((span) => header.slice(span.start, span.end)),
  ).toEqual(["high"]);
  expect(
    highlightDocComment(body, configuration).filter((span) => span.role === "argument"),
  ).toEqual([]);
});

test("highlights configured custom blocks but skips disabled and unknown tags", () => {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }),
  );
  configuration.setSupportForTag(configuration.tryGetTagDefinition("deprecated")!, false);
  const source = [
    "/**",
    " * @custom - Custom prose.",
    " * @deprecated legacy - Disabled prose.",
    " * @remarks - Unknown @mystery remains prose.",
    " */",
  ].join("\n");
  const spans = highlightDocComment(source, configuration);

  expect(
    spans
      .filter((span) => span.role === "blockTag")
      .map((span) => source.slice(span.start, span.end)),
  ).toEqual(["@custom", "@remarks"]);
  expect(
    spans
      .filter((span) => span.role === "argument")
      .map((span) => source.slice(span.start, span.end)),
  ).not.toContain("legacy");
});

test("keeps header metadata payloads distinct from block arguments and links", () => {
  const source = '/** @part [data-slot="action"] {@as action} — Action. */';
  const tokens = highlightDocComment(source);

  expect(tokens.map(({ role, start, end }) => [role, source.slice(start, end)])).toEqual([
    ["blockTag", "@part"],
    ["argument", '[data-slot="action"]'],
    ["inlinePunctuation", "{"],
    ["inlineTag", "@as"],
    ["inlineContent", "action"],
    ["inlinePunctuation", "}"],
    ["divider", "—"],
  ]);
});

interface HeaderMetadataCase {
  header: string;
  tag: string;
  value?: string;
}

const HEADER_METADATA_CASES: readonly HeaderMetadataCase[] = [
  { header: "@modifier .button--busy {@interaction}", tag: "interaction" },
  { header: "@modifier .button--global {@global}", tag: "global" },
  { header: "@modifier .button--old {@deprecated}", tag: "deprecated" },
  {
    header: "@modifier .button--old {@replacement .button--new}",
    tag: "replacement",
    value: ".button--new",
  },
  {
    header: "@modifier .button--alias {@alias .button--new}",
    tag: "alias",
    value: ".button--new",
  },
  { header: "@part .icon {@as glyph}", tag: "as", value: "glyph" },
  { header: '@property --color {@syntax "<color>"}', tag: "syntax", value: '"<color>"' },
  { header: "@property --color {@initial 1px}", tag: "initial", value: "1px" },
  { header: "@property --color {@inherits false}", tag: "inherits", value: "false" },
  { header: "@element button {@profile phrasing}", tag: "profile", value: "phrasing" },
  {
    header: "@remarks {@for modifier(.button--busy)} - Guidance.",
    tag: "for",
    value: "modifier(.button--busy)",
  },
  { header: "@remarks {@private} - Internal.", tag: "private" },
  { header: "@memberOf parent {@restricted}", tag: "restricted" },
];

test.each(HEADER_METADATA_CASES)(
  "highlights the exact header metadata span for @$tag",
  ({ header, tag, value }) => {
    const source = `/** ${header} */`;
    const inline = highlightDocComment(source)
      .filter(({ role }) => role.startsWith("inline"))
      .map(({ role, start, end }) => [role, source.slice(start, end)]);

    expect(inline).toEqual([
      ["inlinePunctuation", "{"],
      ["inlineTag", `@${tag}`],
      ...(value === undefined ? [] : [["inlineContent", value]]),
      ["inlinePunctuation", "}"],
    ]);
  },
);

test("highlights prose custom properties outside inline code", () => {
  const source =
    "/** @remarks - Uses --card-gap, button--secondary, é--variant, and `--hidden-token`. */";
  const spans = highlightDocComment(source).filter(({ role }) => role === "property");

  expect(spans.map(({ start, end }) => source.slice(start, end))).toEqual(["--card-gap"]);
});

test("keeps fenced examples and source strings out of document highlights", () => {
  const source = [
    '.x { content: "/** @component fake */"; }',
    "/* cssdoc-disable missing-summary - mentions --internal */",
    "/** @example -",
    " * ```css",
    " * --hidden: red;",
    " * ```",
    " * @remarks - 😀 Uses --visible.",
    " */",
  ].join("\r\n");
  const spans = highlightDocComments(source);

  expect(
    spans
      .filter(({ role }) => role === "blockTag")
      .map(({ start, end }) => source.slice(start, end)),
  ).toEqual(["@example", "@remarks"]);
  expect(
    spans
      .filter(({ role }) => role === "property")
      .map(({ start, end }) => source.slice(start, end)),
  ).toEqual(["--visible"]);
  expect(spans.every((span, i) => i === 0 || spans[i - 1].end <= span.start)).toBe(true);
});

test.each(["plain", "markdown"] as const)(
  "highlights unscoped inline links while excluding fenced code in %s mode",
  (mode) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const source = "prose {@link card}\r\n```css\r\n{@link hidden}\r\n```\r\n{@link final}";
    const spans = highlightDocComment(source, configuration);
    const links = spans
      .filter((span) => span.role === "inlineContent")
      .map((span) => source.slice(span.start, span.end));

    expect(links).toEqual(["card", "final"]);
    expect(spans.some((span) => span.role === "code")).toBe(true);
    expect(spans.every((span) => !source.slice(span.start, span.end).includes("\r"))).toBe(true);
  },
);

test("highlights IDs and incomplete attributes in structure selectors", () => {
  const source = "/** @structure\n * #card { [data-open\n */";
  const spans = highlightDocComment(source);
  const selectors = spans
    .filter((span) => span.role === "structureSelector")
    .map((span) => source.slice(span.start, span.end));

  expect(selectors).toContain("#card");
  expect(selectors).toContain("[data-open");
});
